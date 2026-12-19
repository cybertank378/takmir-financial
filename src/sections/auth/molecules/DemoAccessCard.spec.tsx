// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DemoAccessCard } from "@/sections/auth/molecules/DemoAccessCard";

const pushMock = vi.fn();
const refreshMock = vi.fn();
const loginWithDemoPersonaMock = vi.fn();
let mockIsOnline = true;

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

vi.mock("@/modules/auth/presentation/hooks/useAuthApi", () => ({
  useAuthApi: () => ({
    loginWithDemoPersona: loginWithDemoPersonaMock,
  }),
}));

vi.mock("@/shared/lib/pwa/useNetworkStatus", () => ({
  useNetworkStatus: () => ({
    isOnline: mockIsOnline,
  }),
}));

vi.mock("@/shared-ui/components/Toast", () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
}));

describe("DemoAccessCard (Triple-A)", () => {
  beforeEach(() => {
    mockIsOnline = true;
    pushMock.mockReset();
    refreshMock.mockReset();
    loginWithDemoPersonaMock.mockReset();
    loginWithDemoPersonaMock.mockResolvedValue({
      user: { role: "TREASURER", isDemo: true },
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("tidak merender apa pun saat flag demo dinonaktifkan (enabled=false)", () => {
    // Arrange & Act
    const { container } = render(<DemoAccessCard enabled={false} />);

    // Assert
    expect(container.firstChild).toBeNull();
  });

  it("merender 2 kelompok role (Platform & Otonom Masjid) dengan 6 tombol saat aktif", () => {
    // Arrange & Act
    render(<DemoAccessCard enabled />);

    // Assert
    expect(
      screen.getByText("Akses Demo Instan (Tanpa Kata Sandi)"),
    ).toBeTruthy();
    expect(screen.getByText("Workspace Platform (Non-Masjid)")).toBeTruthy();
    expect(
      screen.getByText("Otonom Masjid Agung Al-Ikhlas (ISAK 35)"),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Super Admin" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Admin LTMNU" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ketua DKM" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Bendahara" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Pengawas (Read-Only)" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Staf DKM" })).toBeTruthy();
  });

  it("memanggil loginWithDemoPersona dan mengarahkan ke /dashboard saat tombol persona diklik", async () => {
    // Arrange
    render(<DemoAccessCard enabled />);

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Bendahara" }));

    // Assert
    await waitFor(() => {
      expect(loginWithDemoPersonaMock).toHaveBeenCalledWith("TREASURER");
      expect(pushMock).toHaveBeenCalledWith("/dashboard");
      expect(refreshMock).toHaveBeenCalled();
    });
  });

  it("menonaktifkan seluruh tombol persona saat perangkat sedang offline", () => {
    // Arrange
    mockIsOnline = false;

    // Act
    render(<DemoAccessCard enabled />);
    const treasurerBtn = screen.getByRole("button", {
      name: "Bendahara",
    }) as HTMLButtonElement;

    // Assert
    expect(treasurerBtn.disabled).toBe(true);
    expect(
      screen.getByText(/Koneksi offline\. Sambungkan internet/i),
    ).toBeTruthy();
  });
});
