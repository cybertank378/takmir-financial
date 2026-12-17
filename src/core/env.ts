import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  BACKEND_API_URL: z.string().url().default("http://127.0.0.1:2000"),
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  NEXT_PUBLIC_BASE_DOMAIN: z.string().min(1).default("ltmnukotatangerang.com"),
  NEXT_PUBLIC_DEV_TENANT_SLUG: z.string().min(1).optional(),
  NEXT_PUBLIC_R2_PUBLIC_URL: z.string().url().optional(),
  TAKMIR_SESSION_COOKIE_NAME: z.string().min(1).default("takmir_session"),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1).optional(),
  STORAGE_DRIVER: z.enum(["local", "r2"]).optional(),
  STORAGE_ROOT: z.string().min(1).optional(),
  R2_ACCOUNT_ID: z.string().min(1).optional(),
  R2_ENDPOINT: z.string().url().optional(),
  R2_ACCESS_KEY_ID: z.string().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  R2_BUCKET_NAME: z.string().min(1).optional(),
  R2_PREFIX: z.string().min(1).optional(),
  R2_PUBLIC_URL: z.string().url().optional(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const rawEnv = {
    NODE_ENV: process.env.NODE_ENV,
    BACKEND_API_URL: process.env.BACKEND_API_URL || undefined,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
    NEXT_PUBLIC_BASE_DOMAIN: process.env.NEXT_PUBLIC_BASE_DOMAIN || undefined,
    NEXT_PUBLIC_DEV_TENANT_SLUG:
      process.env.NEXT_PUBLIC_DEV_TENANT_SLUG || undefined,
    NEXT_PUBLIC_R2_PUBLIC_URL:
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL || undefined,
    TAKMIR_SESSION_COOKIE_NAME:
      process.env.TAKMIR_SESSION_COOKIE_NAME || undefined,
    DATABASE_URL:
      process.env.DATABASE_URL ||
      (process.env.NODE_ENV === "test"
        ? "postgresql://postgres:postgres@localhost:5432/takmir_bff_test?schema=public"
        : undefined),
    DIRECT_URL: process.env.DIRECT_URL || undefined,
    STORAGE_DRIVER: process.env.STORAGE_DRIVER || undefined,
    STORAGE_ROOT: process.env.STORAGE_ROOT || undefined,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID || undefined,
    R2_ENDPOINT: process.env.R2_ENDPOINT || undefined,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID || undefined,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY || undefined,
    R2_BUCKET_NAME: process.env.R2_BUCKET_NAME || undefined,
    R2_PREFIX: process.env.R2_PREFIX || undefined,
    R2_PUBLIC_URL: process.env.R2_PUBLIC_URL || undefined,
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
