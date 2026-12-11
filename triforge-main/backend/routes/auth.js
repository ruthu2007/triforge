import { Router } from "express";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";
import { readUsers, writeUsers } from "../db.js";
import { signToken, requireAuth } from "../auth.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email, kitchen: u.kitchen || "", createdAt: u.createdAt };
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  const { name, email, password, kitchen } = req.body || {};

  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ error: "Name, email, and password are required." });
  }
  if (!EMAIL_RE.test(email.trim())) {
    return res.status(400).json({ error: "That email address doesn't look right." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters." });
  }

  const users = await readUsers();
  const normalizedEmail = email.trim().toLowerCase();
  if (users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: "An account with that email already exists." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: uuid(),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    kitchen: (kitchen || "").trim(),
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  await writeUsers(users);

  const token = signToken(user);
  res.status(201).json({ token, user: publicUser(user) });
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email?.trim() || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const users = await readUsers();
  const user = users.find((u) => u.email === email.trim().toLowerCase());
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!ok) {
    return res.status(401).json({ error: "Incorrect email or password." });
  }

  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

// GET /api/auth/me — validate a stored token and refresh user info
router.get("/me", requireAuth, async (req, res) => {
  const users = await readUsers();
  const user = users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "Account not found." });
  res.json({ user: publicUser(user) });
});

// PATCH /api/auth/me — update display name / default kitchen name
router.patch("/me", requireAuth, async (req, res) => {
  const { name, kitchen } = req.body || {};
  const users = await readUsers();
  const idx = users.findIndex((u) => u.id === req.user.id);
  if (idx === -1) return res.status(404).json({ error: "Account not found." });

  if (name?.trim()) users[idx].name = name.trim();
  if (kitchen !== undefined) users[idx].kitchen = (kitchen || "").trim();

  await writeUsers(users);
  const token = signToken(users[idx]);
  res.json({ token, user: publicUser(users[idx]) });
});

export default router;
