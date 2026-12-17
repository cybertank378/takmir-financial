import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { AppToastProvider } from "@/libs/providers/AppToastProvider";
import "../styles/globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MasjidFin — Manajemen Keuangan Masjid ISAK 35",
  description:
    "Aplikasi Web & Portal Transparansi Keuangan Masjid/Musholla Multi-Tenant berbasis ISAK 35.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppToastProvider>{children}</AppToastProvider>
      </body>
    </html>
  );
}
