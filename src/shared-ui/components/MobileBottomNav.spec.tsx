// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BarChart3, Home, Map as MapIcon, Settings, Users } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PortalMobileBottomNav } from "@/sections/portal/molecules/PortalMobileBottomNav";
import {
  MobileBottomNav,
  type MobileBottomNavItem,
} from "@/shared-ui/components/MobileBottomNav";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const SIX_ITEMS: readonly MobileBottomNavItem[] = [
  {
    id: "home",
    label: "Dashboard Utama",
    shortLabel: "Beranda",
    icon: Home,
    active: true,
  },
  { id: "stats", label: "Statistik", shortLabel: "Statistik", icon: BarChart3 },
  { id: "map", label: "Peta Masjid", shortLabel: "Peta", icon: MapIcon },
  { id: "users", label: "Pengguna", shortLabel: "Pengguna", icon: Users },
  {
    id: "settings",
    label: "Pengaturan",
    shortLabel: "Setelan",
    icon: Settings,
  },
  {
    id: "extra",
    label: "Menu Tambahan",
    shortLabel: "Tambahan",
    icon: Settings,
  },
];

describe("MobileBottomNav", () => {
  it("merender mode icon-text, overflow menu More, dan menutup menu dengan Escape & pointerdown luar", () => {
    const onSelect = vi.fn();
    render(
      <div>
        <button type="button">Area Luar</button>
        <MobileBottomNav
          items={SIX_ITEMS}
          onSelect={onSelect}
          displayMode="icon-text"
        />
      </div>,
    );

    expect(screen.getByText("Beranda")).toBeTruthy();
    expect(screen.getByText("More")).toBeTruthy();
    expect(screen.queryByRole("menu")).toBeNull();

    // Buka overflow menu
    fireEvent.click(screen.getByRole("button", { name: "Menu lainnya" }));
    expect(screen.getByRole("menu")).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Pengaturan" })).toBeTruthy();

    // Tutup via Escape
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();

    // Buka lagi lalu tutup via pointerdown di luar nav
    fireEvent.click(screen.getByRole("button", { name: "Menu lainnya" }));
    expect(screen.getByRole("menu")).toBeTruthy();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Area Luar" }));
    expect(screen.queryByRole("menu")).toBeNull();

    // Buka lagi lalu pilih item overflow
    fireEvent.click(screen.getByRole("button", { name: "Menu lainnya" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Menu Tambahan" }));
    expect(onSelect).toHaveBeenCalledWith(SIX_ITEMS[5]);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("mendukung mode icon-only dengan aria-label, title, dan sr-only text", () => {
    const onSelect = vi.fn();
    render(
      <MobileBottomNav
        items={SIX_ITEMS.slice(0, 3)}
        onSelect={onSelect}
        displayMode="icon-only"
      />,
    );

    const homeBtn = screen.getByRole("button", { name: "Dashboard Utama" });
    expect(homeBtn.getAttribute("title")).toBe("Dashboard Utama");
    expect(homeBtn.querySelector(".sr-only")?.textContent).toBe(
      "Dashboard Utama",
    );
  });

  it("mendukung mode text-only tanpa merender ikon pada bar utama", () => {
    const onSelect = vi.fn();
    render(
      <MobileBottomNav
        items={SIX_ITEMS.slice(0, 3)}
        onSelect={onSelect}
        displayMode="text-only"
      />,
    );

    const homeBtn = screen.getByRole("button", { name: "Dashboard Utama" });
    expect(homeBtn.querySelector("svg")).toBeNull();
    expect(screen.getByText("Beranda")).toBeTruthy();
  });

  it("PortalMobileBottomNav mempertahankan 4 tab (beranda, statistik, peta, direktori) dan memanggil onSelectTab", () => {
    const onSelectTab = vi.fn();
    render(
      <PortalMobileBottomNav activeTab="beranda" onSelectTab={onSelectTab} />,
    );

    expect(
      screen
        .getByRole("button", { name: "Beranda" })
        .getAttribute("aria-current"),
    ).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: "Direktori" }));
    expect(onSelectTab).toHaveBeenCalledWith("direktori");
  });
});
