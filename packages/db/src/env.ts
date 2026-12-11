export type DatabaseEnv = {
  DATABASE_URL: string;
  MIGRATION_DATABASE_URL?: string;
};

function isPostgresUrl(value: string): boolean {
  try {
    return ["postgres:", "postgresql:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function parseDatabaseEnv(
  env: Record<string, string | undefined>,
): DatabaseEnv {
  const value = env.DATABASE_URL;
  if (!value) {
    throw new Error(
      "Invalid database environment configuration: DATABASE_URL is required. Set it in the owning app/package environment file.",
    );
  }

  if (!isPostgresUrl(value)) {
    throw new Error(
      "Invalid database environment configuration: DATABASE_URL must use the postgres or postgresql protocol and be a valid PostgreSQL URL.",
    );
  }

  const migrationUrl = env.MIGRATION_DATABASE_URL?.trim();
  if (migrationUrl && !isPostgresUrl(migrationUrl)) {
    throw new Error(
      "Invalid database environment configuration: MIGRATION_DATABASE_URL must use the postgres or postgresql protocol and be a valid PostgreSQL URL.",
    );
  }

  return {
    DATABASE_URL: value,
    ...(migrationUrl ? { MIGRATION_DATABASE_URL: migrationUrl } : {}),
  };
}
