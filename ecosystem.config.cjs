const fs = require("node:fs");
const path = require("node:path");

const standaloneServer = path.join(
  __dirname,
  ".next",
  "standalone",
  "server.js",
);
const useStandalone = fs.existsSync(standaloneServer);

/** @type {import('pm2').StartOptions} */
module.exports = {
  apps: [
    {
      name: "takmir-finance-app",
      cwd: __dirname,
      script: useStandalone
        ? standaloneServer
        : path.join(__dirname, "node_modules", "next", "dist", "bin", "next"),
      args: useStandalone ? undefined : "start -H 0.0.0.0 -p 2011",
      instances: Number(process.env.PM2_INSTANCES) || 2,
      exec_mode: "cluster",
      autorestart: true,
      watch: false,
      max_memory_restart: "768M",
      min_uptime: "10s",
      max_restarts: 10,
      kill_timeout: 5000,
      listen_timeout: 10000,
      time: true,
      merge_logs: true,
      out_file: path.join(__dirname, "logs", "pm2-out.log"),
      error_file: path.join(__dirname, "logs", "pm2-error.log"),
      env: {
        NODE_ENV: "production",
        PORT: Number(process.env.PORT) || 2011,
        HOSTNAME: "0.0.0.0",
        BACKEND_API_URL: process.env.BACKEND_API_URL || "http://127.0.0.1:2000",
        NEXT_PUBLIC_BASE_DOMAIN:
          process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com",
        NEXT_PUBLIC_APP_URL:
          process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:2011",
        NEXT_PUBLIC_DEMO_MODE_ENABLED: "false",
        TAKMIR_SESSION_COOKIE_NAME:
          process.env.TAKMIR_SESSION_COOKIE_NAME || "takmir_session",
        STORAGE_DRIVER: process.env.STORAGE_DRIVER || "local",
        STORAGE_ROOT: process.env.STORAGE_ROOT || "./storage/uploads",
        R2_PREFIX: process.env.R2_PREFIX || "takmir-digital",
      },
      env_production: {
        NODE_ENV: "production",
        PORT: Number(process.env.PORT) || 2011,
        HOSTNAME: "0.0.0.0",
        BACKEND_API_URL: process.env.BACKEND_API_URL || "http://127.0.0.1:2000",
        NEXT_PUBLIC_BASE_DOMAIN:
          process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com",
        NEXT_PUBLIC_APP_URL:
          process.env.NEXT_PUBLIC_APP_URL ||
          "https://app.ltmnukotatangerang.com",
        NEXT_PUBLIC_DEMO_MODE_ENABLED: "false",
        TAKMIR_SESSION_COOKIE_NAME:
          process.env.TAKMIR_SESSION_COOKIE_NAME || "takmir_session",
        STORAGE_DRIVER: process.env.STORAGE_DRIVER || "r2",
        STORAGE_ROOT: process.env.STORAGE_ROOT || "./storage/uploads",
        R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID || "",
        R2_ENDPOINT: process.env.R2_ENDPOINT || "",
        R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID || "",
        R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY || "",
        R2_BUCKET_NAME: process.env.R2_BUCKET_NAME || "",
        R2_PREFIX: process.env.R2_PREFIX || "takmir-digital",
        R2_PUBLIC_URL: process.env.R2_PUBLIC_URL || "",
        NEXT_PUBLIC_R2_PUBLIC_URL: process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "",
      },
    },
  ],
};
