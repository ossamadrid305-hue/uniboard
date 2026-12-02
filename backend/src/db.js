import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { config } from "./config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, "..", "schema.sql");

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: config.pgSsl ? { rejectUnauthorized: false } : undefined,
  max: 10,
  connectionTimeoutMillis: 5000,
});

pool.on("error", (err) => console.error("[uniboard] idle PostgreSQL client error:", err.message));

export const query = (text, params) => pool.query(text, params);

/** Create tables and seed sample data if empty (idempotent, safe on every start). */
export async function initDb() {
  const sql = await fs.readFile(SCHEMA_PATH, "utf8");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Transaction-level advisory lock: several instances may start together;
    // only one creates the schema, the others wait until COMMIT.
    await client.query("SELECT pg_advisory_xact_lock(424242)");
    await client.query(sql);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
