/**
 * UniBoard - university information and announcement system.
 *
 * Express REST API + PostgreSQL. In production the same process also serves
 * the built React app (frontend/dist), so one container / one Render service
 * hosts the whole web tier, exactly like before.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cookieParser from "cookie-parser";
import { config } from "./config.js";
import { initDb, pool, query } from "./db.js";
import { api } from "./routes.js";
import { seedFirstAdmin } from "./auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC_DIR = process.env.STATIC_DIR || path.resolve(__dirname, "..", "..", "frontend", "dist");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // Render / reverse proxies terminate TLS
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Used by Render health checks and by the team to test DB connectivity.
async function health(_req, res) {
  try {
    await query("SELECT 1");
    res.json({ status: "ok", database: "reachable", env: config.deployEnv, host: config.hostname });
  } catch (err) {
    res.status(503).json({ status: "error", database: err.message });
  }
}
app.get("/health", health);
app.get("/api/health", health);

app.use("/api", api);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found." }));

// Serve the React build (single-page app: unknown paths return index.html).
if (fs.existsSync(path.join(STATIC_DIR, "index.html"))) {
  app.use(express.static(STATIC_DIR, { index: false, maxAge: "1h" }));
  app.get("/{*splat}", (_req, res) => res.sendFile(path.join(STATIC_DIR, "index.html")));
} else {
  console.warn(`[uniboard] no frontend build at ${STATIC_DIR} (API only; use the Vite dev server)`);
}

// Errors thrown in async handlers end up here (Express 5 forwards rejected promises).
app.use((err, _req, res, _next) => {
  console.error("[uniboard]", err);
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON." });
  res.status(500).json({ error: "Internal server error." });
});

async function start() {
  if (process.env.SKIP_DB_INIT !== "1") {
    await initDb();
    await seedFirstAdmin();
    console.log("[uniboard] database schema ready");
  }
  const server = app.listen(config.port, "0.0.0.0", () => {
    console.log(`[uniboard] listening on :${config.port} (env: ${config.deployEnv})`);
  });
  const shutdown = () => {
    server.close(() => pool.end().finally(() => process.exit(0)));
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

start().catch((err) => {
  console.error("[uniboard] start-up failed:", err.message);
  process.exit(1);
});
