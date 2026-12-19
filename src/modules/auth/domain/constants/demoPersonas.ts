import type { DemoPersonaDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";

export const DEFAULT_DEMO_PERSONAS: readonly DemoPersonaDTO[] = [
  {
    persona: "SUPER_ADMIN",
    label: "Super Admin",
    role: "SUPER_ADMIN",
    workspace: "PLATFORM",
    accountName: "Demo Super Admin",
    description:
      "Kelola tenant masjid, paket langganan, monitoring, dan audit platform.",
    mosqueName: null,
    tenantSlug: null,
  },
  {
    persona: "ADMIN_LTMNU",
    label: "Admin LTMNU",
    role: "ADMIN_LTMNU",
    workspace: "PLATFORM",
    accountName: "Demo Admin LTMNU",
    description:
      "Verifikasi pendaftaran masjid/musholla binaan dan pantau direktori wilayah.",
    mosqueName: null,
    tenantSlug: null,
  },
  {
    persona: "OWNER",
    label: "Ketua DKM",
    role: "OWNER",
    workspace: "TENANT",
    accountName: "H. Ahmad Fauzi (Ketua DKM)",
    description:
      "Persetujuan pengeluaran di atas threshold, tutup buku, dan pengaturan masjid.",
    mosqueName: "Masjid Agung Al-Ikhlas",
    tenantSlug: "masjid-agung-al-ikhlas",
  },
  {
    persona: "TREASURER",
    label: "Bendahara",
    role: "TREASURER",
    workspace: "TENANT",
    accountName: "Ust. Rahmat Hidayat (Bendahara)",
    description:
      "Catat pemasukan/pengeluaran ISAK 35, kelola kampanye QRIS, dan rekonsiliasi bank.",
    mosqueName: "Masjid Agung Al-Ikhlas",
    tenantSlug: "masjid-agung-al-ikhlas",
  },
  {
    persona: "AUDITOR",
    label: "Pengawas (Read-Only)",
    role: "AUDITOR",
    workspace: "TENANT",
    accountName: "Ir. Hendra Wijaya (Pengawas)",
    description:
      "Akses baca penuh untuk audit jurnal, kwitansi, dan laporan ISAK 35 tanpa mutasi.",
    mosqueName: "Masjid Agung Al-Ikhlas",
    tenantSlug: "masjid-agung-al-ikhlas",
  },
  {
    persona: "STAFF",
    label: "Staf DKM",
    role: "STAFF",
    workspace: "TENANT",
    accountName: "M. Iqbal Pratama (Staf DKM)",
    description:
      "Akses operasional harian terbatas dan tautan portal transparansi jamaah.",
    mosqueName: "Masjid Agung Al-Ikhlas",
    tenantSlug: "masjid-agung-al-ikhlas",
  },
] as const;

export function getDemoRoleLabel(role: string): string {
  const normalized = role.trim().toUpperCase();
  const found = DEFAULT_DEMO_PERSONAS.find((item) => item.role === normalized);
  return found?.label ?? normalized;
}
