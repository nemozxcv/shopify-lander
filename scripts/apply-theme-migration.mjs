import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const { Client } = pg;
const connectionString = process.env.DATABASE_URL?.trim();

if (
  !connectionString ||
  !/^postgres(?:ql)?:\/\//i.test(connectionString) ||
  connectionString.includes("USER:PASSWORD@HOST") ||
  connectionString.includes("YOUR_USER") ||
  connectionString.includes("YOUR_HOST")
) {
  console.error("Set a real PostgreSQL DATABASE_URL in .env.local before applying this migration.");
  process.exit(1);
}

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.join(currentDirectory, "..", "drizzle", "0001_theme_templates.sql");
const migrationSql = await readFile(migrationPath, "utf8");
const client = new Client({ connectionString });

try {
  await client.connect();
  await client.query(migrationSql);
  console.log("Theme Builder database migration applied successfully.");
} catch (error) {
  console.error("Could not apply Theme Builder database migration.");
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
