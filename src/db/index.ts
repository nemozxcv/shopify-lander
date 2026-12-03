import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pgPool?: Pool;
  drizzleDb?: ReturnType<typeof drizzle<typeof schema>>;
};

function getDbInstance() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env.local or your deployment environment."
    );
  }

  if (!globalForDb.pgPool) {
    globalForDb.pgPool = new Pool({
      connectionString,
      max: 10,
    });
  }

  if (!globalForDb.drizzleDb) {
    globalForDb.drizzleDb = drizzle(globalForDb.pgPool, { schema });
  }

  return globalForDb.drizzleDb;
}

export const db = new Proxy({} as ReturnType<typeof drizzle<typeof schema>>, {
  get(_target, prop, receiver) {
    const instance = getDbInstance();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export * from "./schema";