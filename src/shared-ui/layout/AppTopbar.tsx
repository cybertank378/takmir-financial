"use client";

import { HelpCircle, Home, LogOut, User } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { APP_ROUTES } from "@/libs/Constants";
import { UserRole } from "@/libs/enums";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import type { ProfileResponseDTO } from "@/modules/profile/domain/dto/ProfileResponseDTO";
import { useProfileApi } from "@/modules/profile/presentation/hooks/useProfileApi";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import { NotificationBellDropdown } from "@/sections/notifications/organisms/NotificationBellDropdown";
import { roleConfig } from "@/security/rbacConfig";
import Avatar from "@/shared-ui/components/Avatar";
import { Button } from "@/shared-ui/components/Button";
import SearchField from "@/shared-ui/components/SearchField";

interface AppTopbarProps {
  readonly role?: DomainUserRole;
  readonly username?: string;
  readonly email?: string;
  readonly avatarSrc?: string | null;
  readonly onMenuClick?: () => void;
}

interface PageHeaderMeta {
  readonly title: string;
  readonly subtitle: string;
}

function resolveAvatarUrl(
  rawAvatar?: string | null,
  version?: string | number | Date | null,
): string | null {
  const trimmed = rawAvatar?.trim();
  if (!trimmed) {
    return null;
  }

  const versionValue =
    version instanceof Date
      ? version.toISOString()
      : String(version ?? "").trim();
  const encodedVersion = encodeURIComponent(
    versionValue ? `${trimmed}-${versionValue}` : trimmed,
  );

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) {
    return trimmed.includes("?")
      ? `${trimmed}&v=${encodedVersion}`
      : `${trimmed}?v=${encodedVersion}`;
  }

  return `/api/profile/me/avatar?v=${encodedVersion}`;
}

function resolvePageHeader(pathname: string): PageHeaderMeta {
  if (pathname === APP_ROUTES.DASHBOARD_NOTIFICATIONS) {
    return {
      title: "Pusat Notifikasi",
      subtitle:
        "Pemantauan status pengajuan, verifikasi, publikasi, dan pengiriman WhatsApp",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_ACCOUNT_PROFILE) {
    return {
      title: "Profil Akun",
      subtitle: "Kelola informasi pribadi, foto profil, dan keamanan akun Anda",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_PROFILE) {
    return {
      title: "Profil Masjid & Musholla",
      subtitle:
        "Lengkapi identitas, lokasi, legalitas, dan dokumen resmi masjid",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_TAKMIRS) {
    return {
      title: "Data Takmir & Amanah NU",
      subtitle:
        "Kelola susunan takmir masjid dan riwayat khidmah organisasi NU",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_FACILITIES) {
    return {
      title: "Data Fasilitas & Pengajuan LTMNU",
      subtitle:
        "Inventaris sarana prasarana masjid serta pengajuan QR Code dan Plang NU",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_ACTIVITIES) {
    return {
      title: "Data Kegiatan & Asesmen Masjid",
      subtitle:
        "Pemetaan program ibadah, dakwah, pendidikan, dan pemberdayaan umat",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_VERIFICATIONS) {
    return {
      title: "Verifikasi Pendaftaran & Data Masjid",
      subtitle:
        "Pemeriksaan kelengkapan profil dan rekomendasi verifikasi LTMNU",
    };
  }

  if (pathname.startsWith(APP_ROUTES.DASHBOARD_MOSQUES)) {
    return {
      title: "Direktori & Detail Data Masjid",
      subtitle:
        "Pemantauan profil, riwayat versi, dan status verifikasi masjid se-Kota Tangerang",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_APPROVALS) {
    return {
      title: "Persetujuan Akhir Verifikasi",
      subtitle:
        "Otorisasi akhir status Terverifikasi bagi masjid yang direkomendasikan LTMNU",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_PUBLICATIONS) {
    return {
      title: "Manajemen Publikasi Portal",
      subtitle:
        "Pengaturan penayangan profil masjid terverifikasi pada portal publik",
    };
  }

  if (pathname.startsWith(APP_ROUTES.DASHBOARD_PAPANISASI)) {
    return {
      title: "Pengajuan & Persetujuan Papanisasi",
      subtitle:
        "Pengajuan dan verifikasi foto posisi penempatan plang masjid LTMNU Kota Tangerang",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_USERS) {
    return {
      title: "Manajemen Akun Pengguna",
      subtitle: "Kelola akun Super Admin, Admin LTMNU, dan Pengurus Masjid",
    };
  }

  if (pathname === APP_ROUTES.DASHBOARD_HELP) {
    return {
      title: "Pusat Bantuan & Panduan",
      subtitle: "Panduan penggunaan aplikasi dan alur verifikasi TakmirDigital",
    };
  }

  return {
    title: "Ringkasan Eksekutif & Aktivitas TakmirDigital",
    subtitle:
      "Pemantauan pendataan masjid, verifikasi LTMNU, dan status kelengkapan profil",
  };
}

export default function AppTopbar({
  role = UserRole.PENGURUS_MASJID,
  username,
  email,
  avatarSrc,
  onMenuClick: _onMenuClick,
}: AppTopbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { logout } = useAuthApi();
  const { fetchMyProfile } = useProfileApi();

  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [profileData, setProfileData] = useState<ProfileResponseDTO | null>(
    null,
  );
  const [avatarVersion, setAvatarVersion] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const syncProfile = useCallback(async () => {
    const nextProfile = await fetchMyProfile();
    if (nextProfile) {
      setProfileData(nextProfile);
    }
  }, [fetchMyProfile]);

  useEffect(() => {
    void syncProfile();

    const handleProfileUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<ProfileResponseDTO | undefined>;
      if (customEvent.detail && typeof customEvent.detail === "object") {
        setProfileData(customEvent.detail);
        setAvatarVersion((v) => v + 1);
        return;
      }
      setAvatarVersion((v) => v + 1);
      void syncProfile();
    };

    window.addEventListener("profile:updated", handleProfileUpdated);
    return () => {
      window.removeEventListener("profile:updated", handleProfileUpdated);
    };
  }, [syncProfile]);

  const headerMeta = useMemo(() => resolvePageHeader(pathname), [pathname]);
  const displayName =
    profileData?.name?.trim() ||
    profileData?.username?.trim() ||
    username ||
    "TakmirDigital";
  const displayEmail = profileData?.email?.trim() || email;

  const resolvedProfileAvatar = useMemo(
    () =>
      resolveAvatarUrl(
        profileData !== null ? profileData.avatar : avatarSrc,
        `${profileData?.updatedAt ?? ""}-${avatarVersion}`,
      ),
    [profileData, avatarSrc, avatarVersion],
  );

  const normalizedAvatarSrc = resolvedProfileAvatar;

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
  };

  const handleToggleDropdown = () => {
    setIsOpen((prev) => !prev);
  };

  const handleNavigate = (href: string) => {
    router.push(href);
    setIsOpen(false);
  };

  const handleLogout = async () => {
    try {
      setLoading(true);
      await logout();
      router.push(APP_ROUTES.LOGIN);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (e: MouseEvent) => {
      if (!dropdownRef.current?.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscapeKey);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isOpen]);

  return (
    <header className="mobile-safe-top sticky top-0 z-40 border-b border-white/20 bg-[#16734f]/85 px-4 py-3 text-white shadow-[0_8px_24px_rgba(6,77,54,0.18)] backdrop-blur-xl backdrop-saturate-150 md:border-slate-200/90 md:bg-white md:px-6 md:py-3 md:text-slate-900 md:shadow-none md:backdrop-blur-none print:hidden">
      <div className="flex min-w-0 items-center justify-between gap-3 md:gap-4">
        {/* LEFT SECTION: PAGE TITLE */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold tracking-tight text-white md:text-lg md:text-slate-900">
              {headerMeta.title}
            </h1>
            <p className="hidden truncate text-xs font-medium text-slate-500 md:block">
              {headerMeta.subtitle}
            </p>
          </div>
        </div>

        {/* RIGHT SECTION: SEARCH, BELL, AVATAR */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <div className="hidden w-56 lg:block xl:w-72">
            <SearchField
              variant="subtle"
              value={searchValue}
              onChange={handleSearchChange}
              placeholder="Cari data masjid atau takmir..."
              ariaLabel="Cari data masjid atau takmir"
            />
          </div>

          <NotificationBellDropdown role={role} />

          {/* AVATAR DROPDOWN */}
          <div className="relative z-50 shrink-0" ref={dropdownRef}>
            <Button
              size="lg"
              shape="circle"
              iconOnly
              variant="filled"
              color="primary"
              onClick={handleToggleDropdown}
              aria-label="Menu Profil Pengguna"
              aria-expanded={isOpen}
              className="h-10 w-10 overflow-hidden border border-white/30 !p-0 shadow-xs transition-transform active:scale-95 hover:scale-105 md:border-emerald-700/20"
              leftIcon={
                <Avatar
                  name={displayName}
                  image={normalizedAvatarSrc}
                  size="md"
                  className="border-0 bg-emerald-600 text-white"
                />
              }
            />

            {isOpen ? (
              <div className="absolute right-0 mt-3 w-64 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl">
                <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
                  <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-extrabold text-white">
                    <Avatar
                      name={displayName}
                      image={normalizedAvatarSrc}
                      size="md"
                      className="h-full w-full border-0 bg-emerald-600 text-white"
                    />
                    <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {displayName}
                    </p>
                    {displayEmail ? (
                      <p className="truncate text-[11px] font-medium text-slate-400">
                        {displayEmail}
                      </p>
                    ) : null}
                    <p className="truncate text-[11px] font-semibold text-emerald-700">
                      {roleConfig[role].label}
                    </p>
                  </div>
                </div>

                <div className="space-y-0.5 p-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    color="secondary"
                    fullWidth
                    leftIcon={Home}
                    onClick={() => handleNavigate(APP_ROUTES.DASHBOARD)}
                    className="min-h-10 justify-start px-3 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    Dashboard
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    color="secondary"
                    fullWidth
                    leftIcon={User}
                    onClick={() =>
                      handleNavigate(APP_ROUTES.DASHBOARD_ACCOUNT_PROFILE)
                    }
                    className="min-h-10 justify-start px-3 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    Profil Akun
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    color="secondary"
                    fullWidth
                    leftIcon={HelpCircle}
                    onClick={() => handleNavigate(APP_ROUTES.DASHBOARD_HELP)}
                    className="min-h-10 justify-start px-3 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    Bantuan &amp; Panduan
                  </Button>
                </div>

                <div className="border-t border-slate-100 p-3">
                  <Button
                    size="md"
                    variant="filled"
                    color="error"
                    fullWidth
                    loading={loading}
                    leftIcon={LogOut}
                    onClick={handleLogout}
                  >
                    {loading ? "Keluar..." : "Keluar"}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
