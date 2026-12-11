import jwt from "jsonwebtoken";

// In a real deployment, set JWT_SECRET in the environment. This fallback
// keeps the app runnable out of the box for a hackathon/demo, but tokens
// won't survive a secret rotation and shouldn't be trusted in production.
const JWT_SECRET = process.env.JWT_SECRET || "triforge-dev-secret-change-me";
const TOKEN_TTL = "30d";

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, name: user.name, kitchen: user.kitchen || "" },
    JWT_SECRET,
    { expiresIn: TOKEN_TTL }
  );
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

function extractToken(req) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" && token ? token : null;
}

// Attaches req.user if a valid token is present; never rejects the request.
export function optionalAuth(req, res, next) {
  const token = extractToken(req);
  const payload = token ? verifyToken(token) : null;
  req.user = payload ? { id: payload.sub, name: payload.name, kitchen: payload.kitchen } : null;
  next();
}

// Rejects the request with 401 if there's no valid token.
export function requireAuth(req, res, next) {
  const token = extractToken(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload) return res.status(401).json({ error: "Please log in to do that." });
  req.user = { id: payload.sub, name: payload.name, kitchen: payload.kitchen };
  next();
}
