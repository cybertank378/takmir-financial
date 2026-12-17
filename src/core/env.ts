import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  BACKEND_API_URL: z.string().url().default("http://127.0.0.1:2000"),
  NEXT_PUBLIC_BASE_DOMAIN: z.string().min(1).default("ltmnukotatangerang.com"),
  NEXT_PUBLIC_DEV_TENANT_SLUG: z.string().min(1).optional(),
  TAKMIR_SESSION_COOKIE_NAME: z.string().min(1).default("takmir_session"),
  DATABASE_URL: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const rawEnv = {
    NODE_ENV: process.env.NODE_ENV,
    BACKEND_API_URL: process.env.BACKEND_API_URL || undefined,
    NEXT_PUBLIC_BASE_DOMAIN: process.env.NEXT_PUBLIC_BASE_DOMAIN || undefined,
    NEXT_PUBLIC_DEV_TENANT_SLUG:
      process.env.NEXT_PUBLIC_DEV_TENANT_SLUG || undefined,
    TAKMIR_SESSION_COOKIE_NAME:
      process.env.TAKMIR_SESSION_COOKIE_NAME || undefined,
    DATABASE_URL:
      process.env.DATABASE_URL ||
      (process.env.NODE_ENV === "test"
        ? "postgresql://postgres:postgres@localhost:5432/takmir_bff_test?schema=public"
        : undefined),
  };

  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment variables: ${formatted}`);
  }

  return parsed.data;
}

export const env: Env = loadEnv();
