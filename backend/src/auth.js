import crypto from "node:crypto";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { query } from "./db.js";

const COOKIE = "uniboard_session";
const MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 hours
const scrypt = promisify(crypto.scrypt);
const KEY_LEN = 64;

// ---------- password hashing (salted scrypt, stored as "scrypt$<salt>$<hash>") ----------
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = await scrypt(String(password), salt, KEY_LEN);
  return `scrypt$${salt}$${key.toString("hex")}`;
}

export async function verifyPassword(password, stored) {
  const [algo, salt, hex] = String(stored).split("$");
  if (algo !== "scrypt" || !salt || !hex) return false;
  const key = await scrypt(String(password), salt, KEY_LEN);
  const expected = Buffer.from(hex, "hex");
  return expected.length === key.length && crypto.timingSafeEqual(key, expected);
}

// A fixed hash used when the username does not exist, so the response time
// does not reveal which usernames are valid.
const DUMMY_HASH = hashPassword(crypto.randomBytes(16).toString("hex"));

/** Returns the admin row ({id, username}) if the credentials are valid, else null. */
export async function checkCredentials(username, password) {
  const { rows } = await query("SELECT id, username, password_hash FROM admins WHERE username = $1", [
    String(username).trim(),
  ]);
  const admin = rows[0];
  const ok = await verifyPassword(password, admin ? admin.password_hash : await DUMMY_HASH);
  if (!admin || !ok) return null;
  await query("UPDATE admins SET last_login_at = NOW() WHERE id = $1", [admin.id]);
  return { id: admin.id, username: admin.username };
}

/** Creates the first admin from ADMIN_USERNAME / ADMIN_PASSWORD when the admins table is empty. */
export async function seedFirstAdmin() {
  const hash = await hashPassword(config.adminPassword);
  const { rowCount } = await query(
    `INSERT INTO admins (username, password_hash)
     SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM admins)
     ON CONFLICT (username) DO NOTHING`,
    [config.adminUsername, hash]
  );
  if (rowCount) console.log(`[uniboard] created first admin "${config.adminUsername}" from environment`);
}

// ---------- session cookie ----------
export function setSessionCookie(req, res, admin) {
  const token = jwt.sign({ sub: admin.username, aid: admin.id, role: "admin" }, config.secretKey, {
    expiresIn: MAX_AGE_MS / 1000,
  });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.secure, // true behind HTTPS (Render), false on the VM over plain HTTP
    maxAge: MAX_AGE_MS,
    path: "/",
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE, { path: "/" });
}

function decodeToken(req) {
  const token = req.cookies?.[COOKIE];
  if (!token) return null;
  try {
    return jwt.verify(token, config.secretKey);
  } catch {
    return null;
  }
}

/** Returns {id, username} of the logged-in admin, checking the account still exists. */
export async function currentAdmin(req) {
  const payload = decodeToken(req);
  if (!payload || payload.role !== "admin" || !payload.aid) return null;
  const { rows } = await query("SELECT id, username FROM admins WHERE id = $1", [payload.aid]);
  return rows[0] || null;
}

export async function requireAdmin(req, res, next) {
  const admin = await currentAdmin(req);
  if (!admin) return res.status(401).json({ error: "Please log in as administrator." });
  req.admin = admin;
  next();
}
