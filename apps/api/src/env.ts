import { z } from "zod";

function isPostgresUrl(value: string): boolean {
  try {
    return ["postgres:", "postgresql:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const apiEnvSchema = z.object({
  DATABASE_URL: z.string().url().refine(isPostgresUrl, {
    message: "must use the postgres or postgresql protocol",
  }),
  API_PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  WEB_ORIGIN: z.string().url().default("http://localhost:5173"),
  CLERK_SECRET_KEY: z.string().min(1).optional(),
  CLERK_PUBLISHABLE_KEY: z.string().min(1).optional(),
  DATABASE_URL_DIRECT: z
    .string()
    .url()
    .refine(isPostgresUrl, {
      message: "must use the postgres or postgresql protocol",
    })
    .optional(),
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;

export function parseApiEnv(
  env: NodeJS.ProcessEnv | Record<string, string | undefined>,
): ApiEnv {
  const result = apiEnvSchema.safeParse({
    DATABASE_URL: env.DATABASE_URL,
    API_PORT: env.API_PORT,
    WEB_ORIGIN: env.WEB_ORIGIN,
    DATABASE_URL_DIRECT: env.DATABASE_URL_DIRECT,
    CLERK_SECRET_KEY: env.CLERK_SECRET_KEY,
    CLERK_PUBLISHABLE_KEY: env.CLERK_PUBLISHABLE_KEY,
  });

  if (!result.success) {
    const issues = result.error.issues
      .map(
        (issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`,
      )
      .join("; ");
    throw new Error(
      `Invalid API environment configuration: ${issues}. Copy apps/api/.env.example to apps/api/.env and correct the listed variables.`,
    );
  }

  return result.data;
}

export const apiEnv = parseApiEnv(process.env);
