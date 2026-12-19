module.exports = {
  apps: [
    {
      name: "takmir-financial",
      script: "server.js",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      min_uptime: "10s",
      max_restarts: 10,
      kill_timeout: 5000,
      time: true,
      merge_logs: true,
      out_file: "./logs/pm2-out.log",
      error_file: "./logs/pm2-error.log",
      env: {
        NODE_ENV: "production",
        PORT: Number(process.env.PORT) || 2011,
        HOSTNAME: "0.0.0.0",
        NEXT_PUBLIC_DEMO_MODE_ENABLED: "false",
      },
      env_production: {
        NODE_ENV: "production",
        PORT: Number(process.env.PORT) || 2011,
        HOSTNAME: "0.0.0.0",
        NEXT_PUBLIC_DEMO_MODE_ENABLED: "false",
      },
    },
  ],
};
