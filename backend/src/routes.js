import { Router } from "express";
import { query } from "./db.js";
import { config } from "./config.js";
import {
  checkCredentials, clearSessionCookie, currentAdmin, hashPassword, requireAdmin, setSessionCookie, verifyPassword,
} from "./auth.js";

export const api = Router();

const ANNOUNCEMENT_SELECT = `
  SELECT a.id, a.title, a.body, a.department_id, a.created_at, a.updated_at, d.name AS department
  FROM announcements a LEFT JOIN departments d ON d.id = a.department_id`;

const toId = (v) => {
  const n = Number.parseInt(v, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
};

function validateAnnouncement(body) {
  const title = String(body?.title ?? "").trim();
  const text = String(body?.body ?? "").trim();
  const dept = body?.department_id === "" || body?.department_id == null ? null : toId(body.department_id);
  if (!title || !text) return { error: "Title and text are required." };
  if (title.length > 200) return { error: "Title must be at most 200 characters." };
  if (body?.department_id && dept === null) return { error: "Invalid department." };
  return { title, text, dept };
}

// ---------- meta / health ----------
api.get("/meta", (_req, res) => {
  res.json({ deployEnv: config.deployEnv, hostname: config.hostname });
});

api.get("/stats", async (_req, res) => {
  const { rows } = await query(
    `SELECT (SELECT COUNT(*) FROM departments)::int AS departments,
            (SELECT COUNT(*) FROM announcements)::int AS announcements`
  );
  res.json(rows[0]);
});

// ---------- departments ----------
api.get("/departments", async (_req, res) => {
  const { rows } = await query(
    `SELECT d.*, COUNT(a.id)::int AS n_announcements
     FROM departments d LEFT JOIN announcements a ON a.department_id = d.id
     GROUP BY d.id ORDER BY d.name`
  );
  res.json(rows);
});

// ---------- announcements (public read) ----------
api.get("/announcements", async (req, res) => {
  const params = [];
  let sql = ANNOUNCEMENT_SELECT;
  const dept = toId(req.query.department);
  if (dept) {
    params.push(dept);
    sql += ` WHERE a.department_id = $${params.length}`;
  }
  sql += " ORDER BY a.created_at DESC";
  const limit = toId(req.query.limit);
  if (limit) {
    params.push(Math.min(limit, 100));
    sql += ` LIMIT $${params.length}`;
  }
  const { rows } = await query(sql, params);
  res.json(rows);
});

api.get("/announcements/:id", async (req, res) => {
  const id = toId(req.params.id);
  if (!id) return res.status(404).json({ error: "Not found." });
  const { rows } = await query(`${ANNOUNCEMENT_SELECT} WHERE a.id = $1`, [id]);
  if (!rows.length) return res.status(404).json({ error: "Not found." });
  res.json(rows[0]);
});

// ---------- authentication ----------
api.post("/auth/login", async (req, res) => {
  const { username = "", password = "" } = req.body ?? {};
  const admin = await checkCredentials(username, password);
  if (!admin) return res.status(401).json({ error: "Invalid username or password." });
  setSessionCookie(req, res, admin);
  res.json({ id: admin.id, username: admin.username, isAdmin: true });
});

api.post("/auth/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

api.get("/auth/me", async (req, res) => {
  const admin = await currentAdmin(req);
  res.json(admin ? { id: admin.id, username: admin.username, isAdmin: true } : { id: null, username: null, isAdmin: false });
});

// ---------- admin accounts (admin only) ----------
const USERNAME_RE = /^[A-Za-z0-9_.-]{3,60}$/;
const MIN_PASSWORD = 8;

api.get("/admins", requireAdmin, async (_req, res) => {
  const { rows } = await query("SELECT id, username, created_at, last_login_at FROM admins ORDER BY id");
  res.json(rows);
});

api.post("/admins", requireAdmin, async (req, res) => {
  const username = String(req.body?.username ?? "").trim();
  const password = String(req.body?.password ?? "");
  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({ error: "Username: 3-60 characters, letters, digits, _ . - only." });
  }
  if (password.length < MIN_PASSWORD) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD} characters.` });
  }
  const { rows } = await query(
    `INSERT INTO admins (username, password_hash) VALUES ($1, $2)
     ON CONFLICT (username) DO NOTHING RETURNING id`,
    [username, await hashPassword(password)]
  );
  if (!rows.length) return res.status(409).json({ error: "This username already exists." });
  res.status(201).json({ id: rows[0].id });
});

api.delete("/admins/:id", requireAdmin, async (req, res) => {
  const id = toId(req.params.id);
  if (id === req.admin.id) return res.status(400).json({ error: "You cannot delete your own account." });
  const { rowCount } = await query("DELETE FROM admins WHERE id = $1", [id]);
  if (!rowCount) return res.status(404).json({ error: "Not found." });
  res.status(204).end();
});

api.put("/auth/password", requireAdmin, async (req, res) => {
  const current = String(req.body?.currentPassword ?? "");
  const next = String(req.body?.newPassword ?? "");
  const { rows } = await query("SELECT password_hash FROM admins WHERE id = $1", [req.admin.id]);
  if (!(await verifyPassword(current, rows[0]?.password_hash))) {
    return res.status(400).json({ error: "Current password is incorrect." });
  }
  if (next.length < MIN_PASSWORD) {
    return res.status(400).json({ error: `New password must be at least ${MIN_PASSWORD} characters.` });
  }
  await query("UPDATE admins SET password_hash = $1 WHERE id = $2", [await hashPassword(next), req.admin.id]);
  res.json({ ok: true });
});

// ---------- announcements (admin write) ----------
api.post("/announcements", requireAdmin, async (req, res) => {
  const v = validateAnnouncement(req.body);
  if (v.error) return res.status(400).json({ error: v.error });
  const { rows } = await query(
    "INSERT INTO announcements (title, body, department_id) VALUES ($1, $2, $3) RETURNING id",
    [v.title, v.text, v.dept]
  );
  res.status(201).json({ id: rows[0].id });
});

api.put("/announcements/:id", requireAdmin, async (req, res) => {
  const id = toId(req.params.id);
  const v = validateAnnouncement(req.body);
  if (v.error) return res.status(400).json({ error: v.error });
  const { rowCount } = await query(
    `UPDATE announcements SET title = $1, body = $2, department_id = $3, updated_at = NOW()
     WHERE id = $4`,
    [v.title, v.text, v.dept, id]
  );
  if (!rowCount) return res.status(404).json({ error: "Not found." });
  res.json({ id });
});

api.delete("/announcements/:id", requireAdmin, async (req, res) => {
  const id = toId(req.params.id);
  const { rowCount } = await query("DELETE FROM announcements WHERE id = $1", [id]);
  if (!rowCount) return res.status(404).json({ error: "Not found." });
  res.status(204).end();
});
