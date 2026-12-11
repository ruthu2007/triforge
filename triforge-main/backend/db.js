import { readFile, writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "listings.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");

// Writes are chained through this promise so two near-simultaneous
// requests (e.g. two people claiming at once) can't race and clobber
// each other's changes. Separate queues per file so listing writes
// and user writes never block on each other.
let listingsWriteQueue = Promise.resolve();
let usersWriteQueue = Promise.resolve();

async function ensureStore(file, fallback) {
  if (!existsSync(DATA_DIR)) await mkdir(DATA_DIR, { recursive: true });
  if (!existsSync(file)) await writeFile(file, fallback, "utf-8");
}

async function readJson(file, fallback) {
  await ensureStore(file, fallback);
  const raw = await readFile(file, "utf-8");
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : JSON.parse(fallback);
  } catch {
    return JSON.parse(fallback);
  }
}

export async function readListings() {
  return readJson(DATA_FILE, "[]");
}

export function writeListings(listings) {
  listingsWriteQueue = listingsWriteQueue.then(() =>
    writeFile(DATA_FILE, JSON.stringify(listings, null, 2), "utf-8")
  );
  return listingsWriteQueue;
}

export async function readUsers() {
  return readJson(USERS_FILE, "[]");
}

export function writeUsers(users) {
  usersWriteQueue = usersWriteQueue.then(() =>
    writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf-8")
  );
  return usersWriteQueue;
}
