import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const { Client } = pg;
const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString || !/^postgres(?:ql)?:\/\//i.test(connectionString) || connectionString.includes("USER:PASSWORD@HOST") || connectionString.includes("YOUR_USER") || connectionString.includes("YOUR_HOST")) {
  console.error("Set a real PostgreSQL DATABASE_URL in .env.local before applying this migration.");
  process.exit(1);
}

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const migrationFiles = ["0002_storefront_templates.sql", "0003_blog_article_templates.sql", "0004_search_cart_templates.sql", "0005_customer_account_templates.sql"];
const client = new Client({ connectionString });
try {
  await client.connect();
  for (const filename of migrationFiles) {
    const migrationSql = await readFile(path.join(currentDirectory, "..", "drizzle", filename), "utf8");
    await client.query(migrationSql);
    console.log(`Applied ${filename}.`);
  }
  console.log("Product, Collection, Blog, Article, Search, Cart and Customer Account template migrations applied successfully.");
} catch (error) {
  console.error("Could not apply storefront template migrations.");
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
