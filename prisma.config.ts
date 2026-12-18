import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile();
} catch {
  // .env may not exist in CI/container environments where env vars are injected directly
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
