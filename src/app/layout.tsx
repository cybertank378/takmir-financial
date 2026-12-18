import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type React from "react";
import { AppToastProvider } from "@/libs/providers/AppToastProvider";
import "@/styles/globals.css";

/* ============================================================
   FONTS
============================================================ */

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

/* ============================================================
   BASE CONFIG
============================================================ */

const APP_NAME = "MasjidFin — Manajemen Keuangan Masjid ISAK 35";
const BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://takmirdigital.ltmnukotatangerang.com";

/* ============================================================
   GLOBAL METADATA
============================================================ */

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),

  title: {
    default: APP_NAME,
    template: `%s | ${APP_NAME}`,
  },

  description:
    "Platform SaaS manajemen keuangan masjid dan musholla berbasis ISAK 35, pembukuan double-entry, dan portal transparansi publik LTMNU Kota Tangerang.",

  keywords: [
    "keuangan masjid",
    "ISAK 35",
    "transparansi masjid",
    "LTMNU Kota Tangerang",
    "TakmirDigital",
    "MasjidFin",
    "laporan kas jumat",
  ],

  authors: [
    {
      name: "LTMNU Kota Tangerang",
    },
  ],

  creator: "LTMNU Kota Tangerang",

  manifest: "/manifest.webmanifest",

  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MasjidFin",
  },

  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: APP_NAME,
    url: BASE_URL,
    title: APP_NAME,
    description:
      "Aplikasi web & layar TV transparansi keuangan masjid/musholla multi-tenant berbasis ISAK 35.",
  },

  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description:
      "Manajemen keuangan masjid & musholla amanah, transparan, dan sesuai standar ISAK 35.",
  },

  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#059669",
};

/* ============================================================
   ROOT LAYOUT
============================================================ */

type RootLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`
          ${plusJakartaSans.variable}
          ${jetbrainsMono.variable}
          min-h-[100dvh]
          flex
          flex-col
          bg-background
          text-foreground
          antialiased
        `}
      >
        <AppToastProvider>{children}</AppToastProvider>
      </body>
    </html>
  );
}
