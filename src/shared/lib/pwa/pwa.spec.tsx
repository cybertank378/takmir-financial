import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import manifest from "@/app/manifest";
import {
  clearPwaCaches,
  registerServiceWorker,
} from "@/shared/lib/pwa/registerServiceWorker";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { OfflineIndicator } from "@/shared-ui/components/OfflineIndicator";
import { PwaInstallBanner } from "@/shared-ui/components/PwaInstallBanner";

function NetworkProbe() {
  const { isOnline } = useNetworkStatus();
  return <span>{isOnline ? "ONLINE" : "OFFLINE"}</span>;
}

describe("PWA Core, Hooks, & Components (Triple-A)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    Object.defineProperty(window.navigator, "onLine", {
      value: true,
      configurable: true,
    });
  });

  it("produces a valid standalone manifest with required icons and Emerald theme (positive)", () => {
    // Arrange & Act
    const m = manifest();

    // Assert
    expect(m.name).toContain("TakmirAmanah");
    expect(m.display).toBe("standalone");
    expect(m.orientation).toBe("any");
    expect(m.theme_color).toBe("#059669");
    expect(m.start_url).toBe("/dashboard");
    expect(m.icons?.some((i) => i.purpose === "maskable")).toBe(true);
  });

  it("registers /sw.js and clears caches on logout via clearPwaCaches (positive & negative)", async () => {
    // Arrange
    const registerMock = vi.fn(async () => ({ scope: "/" }));
    const postMessageMock = vi.fn();
    const deleteCacheMock = vi.fn(async () => true);

    Object.defineProperty(window.navigator, "serviceWorker", {
      value: {
        register: registerMock,
        controller: { postMessage: postMessageMock },
      },
      configurable: true,
    });
    Object.defineProperty(window, "caches", {
      value: {
        keys: vi.fn(async () => ["takmir-amanah-shell-v1"]),
        delete: deleteCacheMock,
      },
      configurable: true,
    });

    // Act
    const reg = await registerServiceWorker();
    await clearPwaCaches();

    // Assert
    expect(reg).not.toBeNull();
    expect(registerMock).toHaveBeenCalledWith("/sw.js", { scope: "/" });
    expect(postMessageMock).toHaveBeenCalledWith({
      type: "CLEAR_ALL_CACHES",
    });
    expect(deleteCacheMock).toHaveBeenCalledWith("takmir-amanah-shell-v1");
  });

  it("tracks online/offline state in useNetworkStatus & OfflineIndicator", () => {
    // Arrange
    Object.defineProperty(window.navigator, "onLine", {
      value: true,
      configurable: true,
    });
    render(
      <>
        <NetworkProbe />
        <OfflineIndicator />
      </>,
    );

    // Assert initial online
    expect(screen.getByText("ONLINE")).toBeTruthy();
    expect(screen.queryByText(/Anda sedang offline/i)).toBeNull();

    // Act: trigger offline event
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    // Assert offline banner shown
    expect(screen.getByText("OFFLINE")).toBeTruthy();
    expect(screen.getByText(/Anda sedang offline/i)).toBeTruthy();

    // Act: back online
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.getByText("ONLINE")).toBeTruthy();
  });

  it("shows PwaInstallBanner on beforeinstallprompt and dismisses for 7 days", () => {
    // Arrange
    render(<PwaInstallBanner />);
    expect(screen.queryByText(/Pasang TakmirAmanah/i)).toBeNull();

    // Act: fire beforeinstallprompt
    const promptEvent = Object.assign(new Event("beforeinstallprompt"), {
      platforms: ["web"],
      prompt: vi.fn(async () => undefined),
      userChoice: Promise.resolve({ outcome: "accepted", platform: "web" }),
    });
    act(() => {
      window.dispatchEvent(promptEvent);
    });

    // Assert banner visible
    expect(
      screen.getByText(/Pasang TakmirAmanah di Layar Utama/i),
    ).toBeTruthy();
    expect(screen.getByText("Pasang Aplikasi")).toBeTruthy();

    // Act: dismiss banner
    fireEvent.click(screen.getByLabelText("Tutup banner pemasangan"));

    // Assert dismissed & persisted
    expect(
      screen.queryByText(/Pasang TakmirAmanah di Layar Utama/i),
    ).toBeNull();
    expect(
      window.localStorage.getItem("takmir_amanah_pwa_install_dismissed_at"),
    ).toBeTruthy();
  });
});
