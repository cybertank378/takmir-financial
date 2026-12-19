"use client";

import {
  Bell,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  Search,
  Shield,
  User,
  X,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { UserRole } from "@/libs/enums";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import {
  isPlatformRole,
  isReadOnlyRole,
  isTenantRole,
  roleConfig,
} from "@/security/rbacConfig";
import { ROUTES } from "@/shared/constants/routes";
import Avatar from "@/shared-ui/components/Avatar";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import SearchField from "@/shared-ui/components/SearchField";
import { StatusPill } from "@/shared-ui/components/StatusPill";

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
  readonly quickSearchPlaceholder?: string;
  readonly systemStatusLabel?: string;
  readonly notificationCount?: number;
  readonly onNotificationClick?: () => void;
  readonly onHelpClick?: () => void;
  readonly rightSlot?: ReactNode;
}

function resolvePageTitle(pathname: string, normalizedRole: string): string {
  if (pathname.startsWith(ROUTES.VERIFICATIONS)) return "Verifikasi Tenant";
  if (pathname.startsWith(ROUTES.ADOPTION)) return "Statistik Adopsi Wilayah";
  if (pathname.startsWith(ROUTES.BILLING)) return "Langganan & Billing";
  if (pathname.startsWith(ROUTES.MONITORING)) return "Monitoring Sistem";
  if (pathname.startsWith(ROUTES.AUDIT_LOGS)) return "Audit Log Global";
  if (pathname.startsWith(ROUTES.RECONCILIATION)) return "Rekonsiliasi Bank";
  if (pathname.startsWith(ROUTES.JOURNALS)) return "Transaksi & Jurnal";
  if (pathname.startsWith(ROUTES.FUNDS)) return "Dana Masjid";
  if (pathname.startsWith(ROUTES.ACCOUNTS)) return "Bagan Akun (COA)";
  if (pathname.startsWith(ROUTES.REPORTS)) return "Laporan ISAK 35";
  if (pathname.startsWith(ROUTES.DONATIONS)) return "Kampanye & Donasi QRIS";
  if (
    pathname.startsWith(ROUTES.MOSQUES) ||
    pathname.startsWith(ROUTES.PROFILE)
  ) {
    return isPlatformRole(normalizedRole)
      ? "Manajemen Masjid & Tenant"
      : "Profil Masjid";
  }
  if (pathname.startsWith(ROUTES.USERS)) return "Pengurus DKM";
  if (normalizedRole === "SUPER_ADMIN")
    return "Dashboard Platform TakmirAmanah";
  if (normalizedRole === "ADMIN_LTMNU") return "Dashboard LTMNU";
  return "Dashboard TakmirAmanah";
}

function resolveSearchPlaceholder(normalizedRole: string): string {
  if (isPlatformRole(normalizedRole)) {
    return "Cari data masjid atau takmir...";
  }
  return "Cari transaksi, dana, atau akun...";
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
  quickSearchPlaceholder,
  systemStatusLabel = "Sistem: Semua Layanan Normal",
  notificationCount = 0,
  onNotificationClick,
  onHelpClick,
  rightSlot,
}: AppTopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuthApi();

  const avatarDropdownRef = useRef<HTMLDivElement>(null);
  const [localSearch, setLocalSearch] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [liveHealthRatio, setLiveHealthRatio] = useState<{
    readonly healthyCount: number;
    readonly totalCount: number;
  } | null>(null);

  const normalizedRole = String(role).trim().toUpperCase();
  const isSuperAdmin = normalizedRole === "SUPER_ADMIN";
  const isAdminLtmnu = normalizedRole === "ADMIN_LTMNU";
  const isTenantUser = isTenantRole(normalizedRole);
  const isAuditor = isReadOnlyRole(normalizedRole);
  const isOwner =
    normalizedRole === "OWNER" || normalizedRole === UserRole.KETUA_DKM;

  const pageTitle = resolvePageTitle(pathname, normalizedRole);
  const displayName = username?.trim() || email?.trim() || "Pengurus";
  const roleLabel =
    roleConfig[role]?.label ??
    roleConfig[normalizedRole]?.label ??
    String(role);

  const resolvedSearch = quickSearchValue ?? localSearch;
  const searchPlaceholder =
    quickSearchPlaceholder ?? resolveSearchPlaceholder(normalizedRole);

  // Sinkronkan status kesehatan sistem untuk SUPER_ADMIN di Topbar
  useEffect(() => {
    if (!isSuperAdmin || typeof window === "undefined") return;

    let active = true;
    const handleHealthEvent = (event: Event) => {
      const detail = (
        event as CustomEvent<{ healthyCount?: number; totalCount?: number }>
      ).detail;
      if (
        active &&
        typeof detail?.healthyCount === "number" &&
        typeof detail?.totalCount === "number"
      ) {
        setLiveHealthRatio({
          healthyCount: detail.healthyCount,
          totalCount: detail.totalCount,
        });
      }
    };

    window.addEventListener("takmir:system-health-updated", handleHealthEvent);

    const fetchInitialHealth = async () => {
      if (typeof fetch !== "function") return;
      try {
        const res = await fetch("/api/monitoring/health", {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!res.ok || !active) return;
        const json = (await res.json()) as {
          success?: boolean;
          data?: {
            healthyCount?: number;
            healthy_count?: number;
            totalCount?: number;
            total_count?: number;
          };
        };
        if (active && json?.success && json.data) {
          const healthyCount =
            json.data.healthyCount ?? json.data.healthy_count;
          const totalCount = json.data.totalCount ?? json.data.total_count;
          if (
            typeof healthyCount === "number" &&
            typeof totalCount === "number" &&
            totalCount > 0
          ) {
            setLiveHealthRatio({ healthyCount, totalCount });
          }
        }
      } catch {
        // Biarkan label default bila endpoint belum tersedia
      }
    };

    void fetchInitialHealth();

    return () => {
      active = false;
      window.removeEventListener(
        "takmir:system-health-updated",
        handleHealthEvent,
      );
    };
  }, [isSuperAdmin]);

  const isSystemDegraded =
    liveHealthRatio !== null &&
    liveHealthRatio.totalCount > 0 &&
    liveHealthRatio.healthyCount < liveHealthRatio.totalCount;

  const resolvedSystemStatusLabel = isSystemDegraded
    ? `Sistem: ${liveHealthRatio.healthyCount}/${liveHealthRatio.totalCount} Layanan Sehat`
    : systemStatusLabel;

  // Tutup dropdown otomatis setiap route berubah
  useEffect(() => {
    void pathname;
    setDropdownOpen(false);
  }, [pathname]);

  // Tutup dropdown saat menekan Escape
  useEffect(() => {
    if (!dropdownOpen && !mobileSearchOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setMobileSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dropdownOpen, mobileSearchOpen]);

  // Tutup dropdown saat klik/sentuh di luar kartu
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (
        avatarDropdownRef.current &&
        !avatarDropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [dropdownOpen]);

  const handleSearchChange = (value: string) => {
    if (onQuickSearchChange) {
      onQuickSearchChange(value);
    } else {
      setLocalSearch(value);
    }
  };

  const handleNavigate = (href: string) => {
    setDropdownOpen(false);
    router.push(href);
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setDropdownOpen(false);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      router.push(ROUTES.LOGIN);
      router.refresh();
    }
  };

  return (
    <header className="shrink-0 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-2.5 md:px-6">
        {/* SISI KIRI: Hamburger Mobile, Judul Halaman, & Konteks Role */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {onMenuClick && (
            <Button
              type="button"
              variant="outline"
              color="secondary"
              size="md"
              iconOnly
              aria-label="Buka menu navigasi"
              onClick={onMenuClick}
              className="min-h-11 min-w-11 rounded-xl border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50 md:hidden"
              leftIcon={Menu}
            />
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                {pageTitle}
              </h1>

              {isSuperAdmin && (
                <div className="hidden xl:inline-flex">
                  <StatusPill
                    label={resolvedSystemStatusLabel}
                    tone={isSystemDegraded ? "amber" : "emerald"}
                  />
                </div>
              )}

              {isAdminLtmnu && (
                <Badge
                  color="success"
                  variant="soft"
                  className="hidden gap-1 xl:inline-flex"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>Kota Tangerang</span>
                </Badge>
              )}

              {isTenantUser && isAuditor && (
                <Badge color="warning" variant="soft">
                  Read-Only
                </Badge>
              )}
            </div>

            {isTenantUser && (tenantName || tenantSlug) && (
              <p className="truncate text-xs text-slate-500">
                <span className="font-medium text-slate-700">
                  {tenantName || tenantSlug}
                </span>
                {tenantSlug && (
                  <span className="ml-1.5 font-mono text-[11px] text-slate-400">
                    {tenantSlug}.{BASE_DOMAIN}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {/* SISI KANAN: 3 Elemen Bersih (SearchField + Lonceng + Avatar Ring) */}
        <div className="flex shrink-0 items-center gap-2.5">
          {rightSlot}

          {/* 1) SearchField (>= lg) + Toggle (< lg) */}
          <div className="hidden w-56 lg:block xl:w-72">
            <SearchField
              value={resolvedSearch}
              onChange={handleSearchChange}
              placeholder={searchPlaceholder}
              variant="subtle"
              size="md"
              ariaLabel="Pencarian cepat"
              className="h-10 rounded-xl border-slate-200/90 bg-white"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            color="secondary"
            size="md"
            iconOnly
            aria-label={
              mobileSearchOpen ? "Tutup pencarian" : "Buka pencarian cepat"
            }
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className="h-10 w-10 rounded-xl border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50 lg:hidden"
            leftIcon={mobileSearchOpen ? X : Search}
          />

          {/* 2) Tombol Lonceng Notifikasi */}
          <div className="relative">
            <Button
              type="button"
              variant="outline"
              color="secondary"
              size="md"
              iconOnly
              aria-label="Notifikasi sistem"
              onClick={
                onNotificationClick ??
                (() =>
                  router.push(
                    isSuperAdmin
                      ? ROUTES.AUDIT_LOGS
                      : isAdminLtmnu
                        ? ROUTES.VERIFICATIONS
                        : ROUTES.DASHBOARD,
                  ))
              }
              className="h-10 w-10 rounded-xl border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
              leftIcon={Bell}
            />
            {notificationCount > 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white"
              />
            )}
          </div>

          {/* 3) Tombol Lingkaran Avatar Emerald + Dropdown Popover */}
          <div ref={avatarDropdownRef} className="relative">
            <Button
              type="button"
              shape="circle"
              variant="filled"
              color="primary"
              iconOnly
              aria-haspopup="menu"
              aria-expanded={dropdownOpen}
              aria-label={`Buka menu akun ${displayName}`}
              onClick={() => setDropdownOpen((prev) => !prev)}
              className="h-10 w-10 p-0 ring-2 ring-[#059669] ring-offset-2 ring-offset-white"
            >
              <Avatar
                name={displayName}
                image={avatarSrc ?? undefined}
                size="md"
                className="h-10 w-10"
              />
            </Button>

            {dropdownOpen && (
              <div
                role="menu"
                aria-label="Menu akun pengguna"
                className="absolute right-0 z-50 mt-2.5 w-64 origin-top-right overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl"
              >
                {/* Header Profil */}
                <div className="flex items-center gap-3 border-b border-slate-100 p-4">
                  <div className="relative shrink-0">
                    <Avatar
                      name={displayName}
                      image={avatarSrc ?? undefined}
                      size="md"
                      className="h-10 w-10"
                    />
                    <span
                      role="img"
                      aria-label="Status online"
                      className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {displayName}
                    </p>
                    {email && (
                      <p className="truncate text-[11px] text-slate-400">
                        {email}
                      </p>
                    )}
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-emerald-700">
                      {roleLabel}
                    </p>
                  </div>
                </div>

                {/* Strip Nama & Subdomain Masjid khusus TENANT_ROLES */}
                {isTenantUser && (tenantName || tenantSlug) && (
                  <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2">
                    <p className="truncate text-xs font-semibold text-slate-700">
                      {tenantName || tenantSlug}
                    </p>
                    {tenantSlug && (
                      <p className="truncate font-mono text-[11px] text-slate-500">
                        {tenantSlug}.{BASE_DOMAIN}
                      </p>
                    )}
                  </div>
                )}

                {/* Daftar Menu */}
                <div className="space-y-0.5 p-1.5">
                  <Button
                    type="button"
                    role="menuitem"
                    variant="ghost"
                    color="secondary"
                    fullWidth
                    leftIcon={Home}
                    onClick={() => handleNavigate(ROUTES.DASHBOARD)}
                    className="min-h-10 justify-start px-3 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    Dashboard
                  </Button>

                  <Button
                    type="button"
                    role="menuitem"
                    variant="ghost"
                    color="secondary"
                    fullWidth
                    leftIcon={User}
                    onClick={() => handleNavigate(ROUTES.CHANGE_PASSWORD)}
                    className="min-h-10 justify-start px-3 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    Profil Akun
                  </Button>

                  {isTenantUser && isOwner && (
                    <Button
                      type="button"
                      role="menuitem"
                      variant="ghost"
                      color="secondary"
                      fullWidth
                      leftIcon={
                        <MasjidIcon className="h-4 w-4" aria-hidden="true" />
                      }
                      onClick={() => handleNavigate(ROUTES.PROFILE)}
                      className="min-h-10 justify-start px-3 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      Profil Masjid
                    </Button>
                  )}

                  <Button
                    type="button"
                    role="menuitem"
                    variant="ghost"
                    color="secondary"
                    fullWidth
                    leftIcon={HelpCircle}
                    onClick={() => {
                      setDropdownOpen(false);
                      if (onHelpClick) {
                        onHelpClick();
                      } else {
                        router.push(ROUTES.PUBLIC_PREFIX);
                      }
                    }}
                    className="min-h-10 justify-start px-3 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    Bantuan &amp; Panduan
                  </Button>
                </div>

                {/* Footer: Tombol Keluar Merah Penuh */}
                <div className="border-t border-slate-100 p-3">
                  <Button
                    type="button"
                    role="menuitem"
                    variant="filled"
                    color="error"
                    fullWidth
                    loading={isLoggingOut}
                    leftIcon={LogOut}
                    onClick={() => void handleLogout()}
                    className="min-h-10"
                  >
                    Keluar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Baris Pencarian Collapsible (< lg) */}
      {mobileSearchOpen && (
        <div className="border-t border-slate-100 bg-slate-50/80 px-4 py-2.5 lg:hidden">
          <SearchField
            value={resolvedSearch}
            onChange={handleSearchChange}
            placeholder={searchPlaceholder}
            variant="subtle"
            size="md"
            autoFocus
            ariaLabel="Pencarian cepat mobile"
            className="h-11 rounded-xl border-slate-200/90 bg-white"
          />
        </div>
      )}
    </header>
  );
}
