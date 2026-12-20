import path from "node:path";
import type { NextConfig } from "next";

const extraDevOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const r2Hostname = process.env.CLOUDFLARE_R2_PUBLIC_HOST?.trim();

function resolveCustomR2RemotePattern(): {
  protocol: "http" | "https";
  hostname: string;
} | null {
  const raw =
    process.env.R2_PUBLIC_URL?.trim() ||
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return {
      protocol: parsed.protocol === "https:" ? "https" : "http",
      hostname: parsed.hostname,
    };
  } catch {
    return null;
  }
}

const customR2Pattern = resolveCustomR2RemotePattern();

const imgSrcDirective = [
  "'self'",
  "data:",
  "blob:",
  "https://*.r2.dev",
  ...(r2Hostname ? [`https://${r2Hostname}`] : []),
  ...(customR2Pattern
    ? [`${customR2Pattern.protocol}://${customR2Pattern.hostname}`]
    : []),
].join(" ");

const isDev = process.env.NODE_ENV !== "production";

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  `connect-src 'self' https:${isDev ? " http: ws: wss:" : " wss:"}`,
  `img-src ${imgSrcDirective}`,
  "media-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  serverExternalPackages: ["@aws-sdk/client-s3"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com",
      },
      ...(r2Hostname
        ? [
            {
              protocol: "https" as const,
              hostname: r2Hostname,
            },
          ]
        : []),
      ...(customR2Pattern ? [customR2Pattern] : []),
    ],
  },
  allowedDevOrigins: [
    "mosque.aksaventra.ai.id",
    "*.ltmnukotatangerang.com",
    "localhost",
    ...extraDevOrigins,
  ],
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    agentUpgrade: false,
    optimizePackageImports: ["lucide-react"],
    staleTimes: {
      dynamic: 0,
      static: 30,
    },
  },
  async headers() {
    const noStoreHeaders = [
      {
        key: "Cache-Control",
        value:
          "private, no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
      },
      {
        key: "CDN-Cache-Control",
        value: "no-store",
      },
      {
        key: "Cloudflare-CDN-Cache-Control",
        value: "no-store",
      },
      {
        key: "Pragma",
        value: "no-cache",
      },
      {
        key: "Expires",
        value: "0",
      },
    ];

    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy,
          },
          ...(isDev
            ? []
            : [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains; preload",
                },
              ]),
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "off",
          },
          {
            key: "X-Permitted-Cross-Domain-Policies",
            value: "none",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "same-site",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: noStoreHeaders,
      },
      {
        source: "/dashboard",
        headers: noStoreHeaders,
      },
      {
        source: "/dashboard/:path*",
        headers: noStoreHeaders,
      },
      ...(isDev
        ? [
            {
              source: "/_next/static/:path*",
              headers: [
                {
                  key: "CDN-Cache-Control",
                  value: "no-store",
                },
                {
                  key: "Cloudflare-CDN-Cache-Control",
                  value: "no-store",
                },
              ],
            },
          ]
        : []),
    ];
  },
};

export default nextConfig;
