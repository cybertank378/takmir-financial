import { z } from "zod";

function trimEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : undefined;
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  BACKEND_API_URL: z.string().url().default("http://127.0.0.1:2000"),
  NEXT_PUBLIC_APP_URL: z.string().min(1).optional(),
  NEXT_PUBLIC_BASE_DOMAIN: z.string().min(1).default("ltmnukotatangerang.com"),
  NEXT_PUBLIC_DEV_TENANT_SLUG: z.string().min(1).optional(),
  NEXT_PUBLIC_R2_PUBLIC_URL: z.string().min(1).optional(),
  NEXT_PUBLIC_DEMO_MODE_ENABLED: z
    .enum(["true", "false"])
    .optional()
    .default("false"),
  TAKMIR_SESSION_COOKIE_NAME: z.string().min(1).default("takmir_session"),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1).optional(),
  STORAGE_DRIVER: z.enum(["local", "r2"]).optional(),
  STORAGE_ROOT: z.string().min(1).optional(),
  R2_ACCOUNT_ID: z.string().min(1).optional(),
  R2_ENDPOINT: z.string().min(1).optional(),
  R2_ACCESS_KEY_ID: z.string().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  R2_BUCKET_NAME: z.string().min(1).optional(),
  R2_PREFIX: z.string().min(1).optional(),
  R2_PUBLIC_URL: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const rawEnv = {
    NODE_ENV: process.env.NODE_ENV,
    BACKEND_API_URL: trimEnv(process.env.BACKEND_API_URL),
    NEXT_PUBLIC_APP_URL: trimEnv(process.env.NEXT_PUBLIC_APP_URL),
    NEXT_PUBLIC_BASE_DOMAIN: trimEnv(process.env.NEXT_PUBLIC_BASE_DOMAIN),
    NEXT_PUBLIC_DEV_TENANT_SLUG: trimEnv(
      process.env.NEXT_PUBLIC_DEV_TENANT_SLUG,
    ),
    NEXT_PUBLIC_R2_PUBLIC_URL: trimEnv(process.env.NEXT_PUBLIC_R2_PUBLIC_URL),
    NEXT_PUBLIC_DEMO_MODE_ENABLED: trimEnv(
      process.env.NEXT_PUBLIC_DEMO_MODE_ENABLED,
    ),
    TAKMIR_SESSION_COOKIE_NAME: trimEnv(process.env.TAKMIR_SESSION_COOKIE_NAME),
    DATABASE_URL:
      trimEnv(process.env.DATABASE_URL) ||
      (process.env.NODE_ENV === "test"
        ? "postgresql://postgres:postgres@localhost:5432/takmir_bff_test?schema=public"
        : undefined),
    DIRECT_URL: trimEnv(process.env.DIRECT_URL),
    STORAGE_DRIVER: trimEnv(process.env.STORAGE_DRIVER),
    STORAGE_ROOT: trimEnv(process.env.STORAGE_ROOT),
    R2_ACCOUNT_ID: trimEnv(process.env.R2_ACCOUNT_ID),
    R2_ENDPOINT: trimEnv(process.env.R2_ENDPOINT),
    R2_ACCESS_KEY_ID: trimEnv(process.env.R2_ACCESS_KEY_ID),
    R2_SECRET_ACCESS_KEY: trimEnv(process.env.R2_SECRET_ACCESS_KEY),
    R2_BUCKET_NAME: trimEnv(process.env.R2_BUCKET_NAME),
    R2_PREFIX: trimEnv(process.env.R2_PREFIX),
    R2_PUBLIC_URL: trimEnv(process.env.R2_PUBLIC_URL),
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
