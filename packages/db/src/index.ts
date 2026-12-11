import postgres, { type Sql } from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema/index.js";
import { parseDatabaseEnv } from "./env.js";

export type NexusDatabase = PostgresJsDatabase<typeof schema>;

export function createDatabase(connectionString: string): {
  db: NexusDatabase;
  ping: () => Promise<void>;
  close: () => Promise<void>;
} {
  const client: Sql = postgres(connectionString, {
    // Neon pooled URLs use PgBouncer transaction pooling. Disable named
    // prepared statements to keep the client compatible with that mode.
    prepare: false,
    // Keep each API/worker process conservative on the Neon connection budget.
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
  });

  return {
    db: drizzle(client, { schema }),
    async ping() {
      try {
        await client`select 1 as ready`;
      } catch {
        throw new Error("Database connection check failed");
      }
    },
    async close() {
      await client.end({ timeout: 5 });
    },
  };
}

const { DATABASE_URL } = parseDatabaseEnv(process.env);
const database = createDatabase(DATABASE_URL);

export const db = database.db;
export const checkDatabaseConnection = database.ping;
export const closeDatabase = database.close;

export * from "./schema/index.js";
export * from "./env.js";
