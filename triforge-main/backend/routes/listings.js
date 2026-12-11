import { Router } from "express";
import { v4 as uuid } from "uuid";
import { readListings, writeListings } from "../db.js";
import { requireAuth, optionalAuth } from "../auth.js";

const router = Router();

const UNITS = new Set(["meals", "kg", "trays", "loaves", "portions"]);

function isExpired(listing) {
  return new Date(listing.expiresAt).getTime() <= Date.now();
}

function sortBoard(listings) {
  return [...listings].sort((a, b) => {
    if (a.claimed !== b.claimed) return a.claimed ? 1 : -1;
    return new Date(a.expiresAt) - new Date(b.expiresAt);
  });
}

function matchesSearch(listing, q) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [listing.kitchen, listing.item, listing.location, listing.notes]
    .filter(Boolean)
    .some((field) => field.toLowerCase().includes(needle));
}

// GET /api/listings — the full board, unclaimed + soonest-expiring first
// Supports ?q=search text and ?mine=1 (requires auth, restricts to caller's posts)
router.get("/", optionalAuth, async (req, res) => {
  let listings = await readListings();
  if (req.query.mine === "1") {
    if (!req.user) return res.status(401).json({ error: "Please log in to see your posts." });
    listings = listings.filter((l) => l.ownerId === req.user.id);
  }
  if (req.query.q) {
    listings = listings.filter((l) => matchesSearch(l, String(req.query.q)));
  }
  res.json(sortBoard(listings));
});

// GET /api/listings/stats — counts for the header
router.get("/stats", async (req, res) => {
  const listings = await readListings();
  const live = listings.filter((l) => !l.claimed && !isExpired(l));
  const claimed = listings.filter((l) => l.claimed);
  const portions = claimed
    .filter((l) => l.unit === "meals" || l.unit === "portions")
    .reduce((sum, l) => sum + Number(l.qty || 0), 0);
  res.json({ live: live.length, claimed: claimed.length, portions });
});

// GET /api/listings/leaderboard — top kitchens (by meals posted) and top
// rescuers (by pickups claimed), for a bit of friendly momentum.
router.get("/leaderboard", async (req, res) => {
  const listings = await readListings();

  const byKitchen = new Map();
  for (const l of listings) {
    const key = l.kitchen || "Unknown kitchen";
    byKitchen.set(key, (byKitchen.get(key) || 0) + Number(l.qty || 0));
  }

  const byRescuer = new Map();
  for (const l of listings.filter((l) => l.claimed)) {
    const key = l.claimedBy || "A volunteer";
    byRescuer.set(key, (byRescuer.get(key) || 0) + 1);
  }

  const topN = (map, n) =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([name, count]) => ({ name, count }));

  res.json({ kitchens: topN(byKitchen, 5), rescuers: topN(byRescuer, 5) });
});

// POST /api/listings — post surplus food (must be logged in)
router.post("/", requireAuth, async (req, res) => {
  const { kitchen, item, qty, unit, prep, hoursLeft, location, notes } = req.body || {};

  if (!kitchen?.trim() || !item?.trim() || !qty || !location?.trim()) {
    return res
      .status(400)
      .json({ error: "kitchen, item, qty, and location are required." });
  }

  const qtyNum = Number(qty);
  if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
    return res.status(400).json({ error: "qty must be a positive number." });
  }

  const hours = Number(hoursLeft);
  if (!Number.isFinite(hours) || hours <= 0 || hours > 48) {
    return res.status(400).json({ error: "hoursLeft must be between 1 and 48." });
  }

  const now = new Date();
  const entry = {
    id: uuid(),
    ownerId: req.user.id,
    ownerName: req.user.name,
    kitchen: kitchen.trim(),
    item: item.trim(),
    qty: qtyNum,
    unit: UNITS.has(unit) ? unit : "meals",
    prep: (prep || "").trim(),
    location: location.trim(),
    notes: (notes || "").trim(),
    postedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + hours * 3600000).toISOString(),
    claimed: false,
    claimedBy: "",
    claimedAt: null,
  };

  const listings = await readListings();
  listings.unshift(entry);
  await writeListings(listings);
  res.status(201).json(entry);
});

// PATCH /api/listings/:id — edit a listing (owner only). Lets a kitchen
// extend the safe-to-eat window or fix a typo without reposting.
router.patch("/:id", requireAuth, async (req, res) => {
  const listings = await readListings();
  const idx = listings.findIndex((l) => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Listing not found." });
  if (listings[idx].ownerId !== req.user.id) {
    return res.status(403).json({ error: "Only the kitchen that posted this can edit it." });
  }

  const { item, qty, unit, prep, location, notes, addHours } = req.body || {};
  const current = listings[idx];

  if (item?.trim()) current.item = item.trim();
  if (qty) {
    const qtyNum = Number(qty);
    if (Number.isFinite(qtyNum) && qtyNum > 0) current.qty = qtyNum;
  }
  if (UNITS.has(unit)) current.unit = unit;
  if (prep !== undefined) current.prep = (prep || "").trim();
  if (location?.trim()) current.location = location.trim();
  if (notes !== undefined) current.notes = (notes || "").trim();
  if (addHours) {
    const extra = Number(addHours);
    if (Number.isFinite(extra) && extra > 0 && extra <= 48) {
      const base = isExpired(current) ? Date.now() : new Date(current.expiresAt).getTime();
      current.expiresAt = new Date(base + extra * 3600000).toISOString();
    }
  }

  listings[idx] = current;
  await writeListings(listings);
  res.json(current);
});

// POST /api/listings/:id/claim — claim a listing
router.post("/:id/claim", optionalAuth, async (req, res) => {
  const { claimedBy } = req.body || {};
  const listings = await readListings();
  const idx = listings.findIndex((l) => l.id === req.params.id);

  if (idx === -1) return res.status(404).json({ error: "Listing not found." });
  if (listings[idx].claimed) return res.status(409).json({ error: "Already claimed." });
  if (isExpired(listings[idx])) return res.status(410).json({ error: "This listing has expired." });

  // Prefer the logged-in account's name; fall back to whatever was typed
  // (or "A volunteer") so claiming still works for guests.
  const name = (req.user?.name || claimedBy || "").trim() || "A volunteer";

  listings[idx] = {
    ...listings[idx],
    claimed: true,
    claimedBy: name,
    claimedById: req.user?.id || null,
    claimedAt: new Date().toISOString(),
  };

  await writeListings(listings);
  res.json(listings[idx]);
});

// POST /api/listings/:id/unclaim — undo a claim
router.post("/:id/unclaim", async (req, res) => {
  const listings = await readListings();
  const idx = listings.findIndex((l) => l.id === req.params.id);

  if (idx === -1) return res.status(404).json({ error: "Listing not found." });

  listings[idx] = {
    ...listings[idx],
    claimed: false,
    claimedBy: "",
    claimedById: null,
    claimedAt: null,
  };
  await writeListings(listings);
  res.json(listings[idx]);
});

// DELETE /api/listings/:id — remove a listing entirely (owner only)
router.delete("/:id", requireAuth, async (req, res) => {
  const listings = await readListings();
  const idx = listings.findIndex((l) => l.id === req.params.id);

  if (idx === -1) return res.status(404).json({ error: "Listing not found." });
  if (listings[idx].ownerId !== req.user.id) {
    return res.status(403).json({ error: "Only the kitchen that posted this can remove it." });
  }

  listings.splice(idx, 1);
  await writeListings(listings);
  res.status(204).end();
});

export default router;
