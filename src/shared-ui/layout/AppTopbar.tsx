"use client";

import { Bell, Building2, LogOut, Menu, Search, Shield } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { UserRole } from "@/libs/enums";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import {
  isReadOnlyRole,
  isTenantRole,
  roleConfig,
} from "@/security/rbacConfig";
import { ROUTES } from "@/shared/constants/routes";
import Avatar from "@/shared-ui/components/Avatar";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import TextField from "@/shared-ui/components/TextField";

const BASE_DOMAIN =
  process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com";

export interface AppTopbarProps {
  readonly role?: DomainUserRole;
  readonly username?: string;
  readonly email?: string;
  readonly tenantName?: string | null;
  readonly tenantSlug?: string | null;
  readonly avatarSrc?: string | null;
  readonly onMenuClick?: () => void;
  readonly quickSearchValue?: string;
  readonly onQuickSearchChange?: (value: string) => void;
  readonly systemStatusLabel?: string;
  readonly notificationCount?: number;
  readonly onNotificationClick?: () => void;
  readonly rightSlot?: ReactNode;
}

interface PageHeaderMeta {
  readonly title: string;
  readonly subtitle: string;
}

function resolvePageHeader(
  pathname: string,
  normalizedRole: string,
): PageHeaderMeta {
  if (pathname.startsWith(ROUTES.VERIFICATIONS)) {
    return {
      title: "Verifikasi Tenant Masjid",
      subtitle: "Pemeriksaan dan persetujuan aktivasi masjid & musholla LTMNU",
    };
  }
  if (pathname.startsWith(ROUTES.ADOPTION)) {
    return {
      title: "Statistik Adopsi Wilayah",
      subtitle: "Pemetaan keaktifan digitalisasi keuangan masjid per kecamatan",
    };
  }
  if (pathname.startsWith(ROUTES.BILLING)) {
    return {
      title: "Langganan & Billing",
      subtitle:
        "Manajemen paket SaaS dan status aktivasi langganan fitur keuangan tenant",
    };
  }
  if (pathname.startsWith(ROUTES.MONITORING)) {
    return {
      title: "Monitoring Sistem",
      subtitle:
        "Kesehatan microservices, latensi API Gateway, dan uptime platform",
    };
  }
  if (pathname.startsWith(ROUTES.AUDIT_LOGS)) {
    return {
      title: "Audit Log Global",
      subtitle: "Jejak aktivitas lintas tenant dan keamanan sistem MasjidFin",
    };
  }
  if (pathname.startsWith(ROUTES.JOURNALS)) {
    return {
      title: "Transaksi & Jurnal",
      subtitle: "Pencatatan pemasukan, pengeluaran, dan pindah buku ISAK 35",
    };
  }
  if (pathname.startsWith(ROUTES.FUNDS)) {
    return {
      title: "Dana Masjid",
      subtitle: "Pengelolaan Dana Tidak Terikat & Dana Terikat ISAK 35",
    };
  }
  if (pathname.startsWith(ROUTES.ACCOUNTS)) {
    return {
      title: "Bagan Akun (COA)",
      subtitle:
        "Struktur akun Aset, Liabilitas, Aset Neto, Penghasilan & Beban",
    };
  }
  if (pathname.startsWith(ROUTES.REPORTS)) {
    return {
      title: "Laporan Keuangan ISAK 35",
      subtitle: "Laporan Kas Jumat, Posisi Keuangan, dan Aktivitas Masjid",
    };
  }
  if (pathname.startsWith(ROUTES.DONATIONS)) {
    return {
      title: "Kampanye & Donasi QRIS",
      subtitle: "Penggalangan dana digital dan pemantauan donasi masuk",
    };
  }
  if (
    pathname.startsWith(ROUTES.MOSQUES) ||
    pathname.startsWith(ROUTES.PROFILE)
  ) {
    return {
      title: "Manajemen Masjid & Tenant",
      subtitle: "Konfigurasi profil, batas approval, dan transparansi publik",
    };
  }
  if (pathname.startsWith(ROUTES.USERS)) {
    return {
      title: "Pengurus DKM & Akses",
      subtitle: "Kelola anggota pengurus dan hak akses berbasis peran (RBAC)",
    };
  }

  if (normalizedRole === "SUPER_ADMIN") {
    return {
      title: "Dashboard Platform MasjidFin",
      subtitle:
        "Pemantauan tenant masjid, status langganan, dan kesehatan microservices",
    };
  }
  if (normalizedRole === "ADMIN_LTMNU") {
    return {
      title: "Dashboard LTMNU Kota Tangerang",
      subtitle: "Pembinaan, direktori, dan verifikasi masjid & musholla",
    };
  }

  return {
    title: "Dashboard MasjidFin",
    subtitle: "Ringkasan operasional dan transparansi keuangan masjid",
  };
}

export default function AppTopbar({
  role = UserRole.PENGURUS_MASJID,
  username,
  email,
  tenantName,
  tenantSlug,
  avatarSrc,
  onMenuClick,
  quickSearchValue,
  onQuickSearchChange,
  systemStatusLabel = "Sistem: Semua Layanan Normal",
  notificationCount = 0,
  onNotificationClick,
  rightSlot,
}: AppTopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuthApi();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [localSearch, setLocalSearch] = useState("");

  const normalizedRole = String(role).trim().toUpperCase();
  const isSuperAdmin = normalizedRole === "SUPER_ADMIN";
  const isAdminLtmnu = normalizedRole === "ADMIN_LTMNU";
  const isTenantUser = isTenantRole(normalizedRole);
  const isAuditor = isReadOnlyRole(normalizedRole);

  const header = resolvePageHeader(pathname, normalizedRole);
  const displayName = username?.trim() || email?.trim() || "Pengurus";
  const roleLabel =
    roleConfig[role]?.label ??
    roleConfig[normalizedRole]?.label ??
    String(role);

  const resolvedSearch = quickSearchValue ?? localSearch;

  const handleSearchChange = (value: string) => {
    if (onQuickSearchChange) {
      onQuickSearchChange(value);
    } else {
      setLocalSearch(value);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      router.push(ROUTES.LOGIN);
      router.refresh();
    }
  };

  return (
    <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur-sm md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {onMenuClick && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Buka menu navigasi"
            onClick={onMenuClick}
            className="min-h-11 min-w-11 md:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-base font-bold text-slate-900 md:text-lg">
              {header.title}
            </h1>

            {isSuperAdmin && (
              <Badge
                color="primary"
                variant="soft"
                className="hidden sm:inline-flex"
              >
                Platform SaaS · Super Admin
              </Badge>
            )}

            {isAdminLtmnu && (
              <Badge
                color="info"
                variant="soft"
                className="hidden sm:inline-flex"
              >
                LTMNU Kota Tangerang · Admin
              </Badge>
            )}

            {isTenantUser && isAuditor && (
              <Badge color="warning" variant="soft">
                Read-Only
              </Badge>
            )}
          </div>

          {isTenantUser && (tenantName || tenantSlug) ? (
            <p className="hidden items-center gap-1.5 truncate text-xs text-slate-500 sm:flex">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
              <span className="font-semibold text-slate-700">
                {tenantName || tenantSlug}
              </span>
              {tenantSlug && (
                <span className="font-mono text-[11px] text-slate-500">
                  · {tenantSlug}.{BASE_DOMAIN}
                </span>
              )}
            </p>
          ) : (
            <p className="hidden truncate text-xs text-slate-500 sm:block">
              {header.subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {isSuperAdmin && (
          <>
            <div className="hidden w-56 xl:block">
              <TextField
                aria-label="Pencarian cepat global"
                placeholder="Cari masjid, subdomain..."
                leftIcon={Search}
                value={resolvedSearch}
                onChange={(e) => handleSearchChange(e.target.value)}
                size="sm"
              />
            </div>

            <div className="hidden lg:inline-flex">
              <StatusPill label={systemStatusLabel} tone="emerald" />
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Notifikasi sistem"
              onClick={
                onNotificationClick ?? (() => router.push(ROUTES.AUDIT_LOGS))
              }
              className="relative min-h-11 min-w-11"
            >
              <Bell className="h-4 w-4 text-slate-600" />
              {notificationCount > 0 && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-amber-500" />
              )}
            </Button>
          </>
        )}

        {isAdminLtmnu && (
          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#065F46] lg:inline-flex">
            <Shield className="h-3.5 w-3.5" />
            <span>Wilayah Kota Tangerang</span>
          </div>
        )}

        {rightSlot}

        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-slate-900">{displayName}</p>
          <p className="text-xs text-slate-500">{roleLabel}</p>
        </div>

        <Avatar name={displayName} image={avatarSrc ?? undefined} size="sm" />

        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={isLoggingOut}
          onClick={handleLogout}
          aria-label="Keluar dari akun"
          leftIcon={<LogOut className="h-4 w-4" />}
          className="hidden min-h-11 sm:inline-flex"
        >
          Keluar
        </Button>
      </div>
    </header>
  );
}
