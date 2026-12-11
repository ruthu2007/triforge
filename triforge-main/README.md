# TriForge — surplus food rescue board

From the *Code for Communities* hackathon brief (team 098, Zero Hunger & Economic Growth):

> Ramesh, a restaurant manager in Coimbatore, often has 20–30 surplus meals left at the end
> of the day that are still safe to eat.

TriForge is a live board: a kitchen posts what's left before it's thrown out, and anyone
nearby claims it before it expires. It's a real client/server app — an Express REST API
backed by JSON files, and a React (Vite) frontend that talks to it over HTTP.

```
triforge/
├── backend/     Express API + JSON file store (listings + users)
└── frontend/    React (Vite) single-page app
```

## Requirements

- Node.js 18 or newer (uses native `fetch` and ES modules)
- npm

## Run it

Open two terminals.

**Terminal 1 — backend**
```bash
cd backend
npm install
npm start
```
Starts the API at `http://localhost:4000`. Listings are stored in `backend/data/listings.json`,
accounts in `backend/data/users.json`.

**Terminal 2 — frontend**
```bash
cd frontend
npm install
npm run dev
```
Starts the app at `http://localhost:5173`. In dev, Vite proxies any request to `/api/*`
through to the backend on port 4000, so the frontend never needs to know a port or deal
with CORS.

Open `http://localhost:5173` — sign up, post a surplus item on the left, watch it appear on
the board on the right, claim it, done.

### Production build

```bash
cd frontend
npm run build     # outputs static files to frontend/dist
```
Serve `frontend/dist` with any static host, and point it at a deployed copy of `backend`
(set `VITE_API_URL` or adjust the proxy/base URL in `src/api.js` if the API isn't on the
same origin). In production, set a real `JWT_SECRET` environment variable for the backend
(see Auth below) — the built-in fallback is for local development only.

## Features

- **Accounts** — email/password register & login (bcrypt-hashed passwords, JWT sessions),
  persists across reloads via a token in `localStorage`.
- **Posting requires login** — a listing is tied to the account that posted it (`ownerId`),
  and only that account can edit or remove it. Your account's kitchen name auto-fills the
  post form.
- **Claiming uses your account name** — no more typing your name into a prompt; if you're
  not logged in, claiming asks you to log in first.
- **Edit in place** — owners can extend a listing's safe-to-eat window by an hour (or PATCH
  other fields via the API) instead of reposting.
- **"My posts" view** — a dedicated filter tab to manage everything you've posted.
- **Search** — filter the board by kitchen, item, location, or notes.
- **Leaderboard** — top 5 kitchens by meals donated and top 5 rescuers by pickups claimed,
  computed live from listing history.

## API

### Auth — `/api/auth`

| Method | Path                  | Description |
|--------|-----------------------|--------------|
| POST   | `/api/auth/register`  | Create an account — body: `{ name, email, password, kitchen? }` → `{ token, user }` |
| POST   | `/api/auth/login`     | Log in — body: `{ email, password }` → `{ token, user }` |
| GET    | `/api/auth/me`        | Validate a token / fetch the current user (requires `Authorization: Bearer <token>`) |
| PATCH  | `/api/auth/me`        | Update display name / default kitchen name |

Passwords are hashed with bcrypt (10 rounds); sessions are stateless JWTs valid for 30 days.
Set `JWT_SECRET` in the environment for production — a dev fallback is used otherwise.

### Listings — `/api/listings`

| Method | Path                          | Description |
|--------|-------------------------------|--------------|
| GET    | `/api/listings`               | Board, unclaimed + soonest-expiring first. Supports `?q=search text` and `?mine=1` (requires auth) |
| GET    | `/api/listings/stats`         | `{ live, claimed, portions }` counts |
| GET    | `/api/listings/leaderboard`   | `{ kitchens: [...], rescuers: [...] }` — top 5 by meals donated / pickups claimed |
| POST   | `/api/listings`               | Create a listing — **requires login** |
| PATCH  | `/api/listings/:id`           | Edit a listing (item/qty/unit/prep/location/notes, or `addHours` to extend the window) — **owner only** |
| POST   | `/api/listings/:id/claim`     | Claim a listing — body: `{ claimedBy }` (used only as a fallback if not logged in) |
| POST   | `/api/listings/:id/unclaim`   | Undo a claim |
| DELETE | `/api/listings/:id`           | Remove a listing — **owner only** |

**POST /api/listings** body:
```json
{
  "kitchen": "Anand Bhavan, RS Puram",
  "item": "Vegetable biryani",
  "qty": 25,
  "unit": "meals",
  "prep": "7:30 PM today",
  "hoursLeft": 3,
  "location": "Back entrance, DB Road",
  "notes": "Bring your own container"
}
```
`kitchen`, `item`, `qty`, and `location` are required. `unit` must be one of
`meals`, `kg`, `trays`, `loaves`, `portions` (defaults to `meals` otherwise).
`hoursLeft` must be between 1 and 48. Listings are stamped with the poster's
`ownerId`/`ownerName` from their token.

**Auth header:** any request that needs to know who you are (posting, editing, deleting,
`?mine=1`, claiming while logged in) uses `Authorization: Bearer <token>`, where `<token>`
is what you got back from `/api/auth/register` or `/api/auth/login`.

## Design notes

- **Storage**: JSON files (`backend/data/listings.json`, `backend/data/users.json`) rather
  than a database — this is a small hackathon-scale board, and writes to each file are
  serialized through their own queue in `db.js` so concurrent requests (two people claiming
  at once, or registering at once) can't corrupt the data. Swapping in Postgres/SQLite later
  only means rewriting `db.js` and the route files — the frontend doesn't change.
- **Auth**: stateless JWTs rather than server-side sessions, so the API stays a plain REST
  service with no session store to manage. Tokens carry `sub`/`name`/`kitchen` and are
  verified on every protected request in `auth.js`.
- **Urgency**: expiry is computed client-side from `expiresAt` (fresh / going soon /
  claim now / expired), so the board re-colors itself in real time without extra API calls.
- **Polling, not sockets**: the frontend refetches every 15s. That's enough for a board
  where "new food posted" doesn't need sub-second latency — a websocket layer would be the
  natural next step if that changed.
