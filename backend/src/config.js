import crypto from "node:crypto";
import os from "node:os";

const env = process.env;

const databaseUrl =
  env.DATABASE_URL ||
  `postgresql://${encodeURIComponent(env.POSTGRES_USER || "uniboard")}:${encodeURIComponent(
    env.POSTGRES_PASSWORD || "uniboard"
  )}@${env.POSTGRES_HOST || "localhost"}:${env.POSTGRES_PORT || "5432"}/${env.POSTGRES_DB || "uniboard"}`;

if (!env.SECRET_KEY) {
  console.warn("[uniboard] SECRET_KEY not set: using a random key (sessions reset on restart)");
}

export const config = {
  port: Number(env.PORT || 5000),
  databaseUrl,
  pgSsl: env.PGSSL === "true",
  secretKey: env.SECRET_KEY || crypto.randomBytes(32).toString("hex"),
  adminUsername: env.ADMIN_USERNAME || "admin",
  adminPassword: env.ADMIN_PASSWORD || "admin123",
  deployEnv: env.DEPLOY_ENV || "local",
  hostname: os.hostname(),
  isProduction: env.NODE_ENV === "production",
};
