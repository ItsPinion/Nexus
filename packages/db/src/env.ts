export type DatabaseEnv = { DATABASE_URL: string };

export function parseDatabaseEnv(
  env: Record<string, string | undefined>,
): DatabaseEnv {
  const value = env.DATABASE_URL;
  if (!value) {
    throw new Error(
      "Invalid database environment configuration: DATABASE_URL is required. Set it in the owning app/package environment file.",
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(
      "Invalid database environment configuration: DATABASE_URL must be a valid PostgreSQL URL.",
    );
  }

  if (!["postgres:", "postgresql:"].includes(parsed.protocol)) {
    throw new Error(
      "Invalid database environment configuration: DATABASE_URL must use the postgres or postgresql protocol.",
    );
  }

  return { DATABASE_URL: value };
}
