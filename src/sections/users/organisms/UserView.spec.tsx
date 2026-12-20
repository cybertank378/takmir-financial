// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserMemberResponseDTO } from "@/modules/users/domain/dto/UserResponseDTO";
import { UserView } from "@/sections/users/organisms/UserView";

const mockPaginate = vi.fn();

vi.mock("@/modules/users/presentation/hooks/useUserApi", () => ({
  useUserApi: () => ({
    paginate: mockPaginate,
    invite: vi.fn(),
    updateRole: vi.fn(),
    deactivate: vi.fn(),
    isLoading: false,
  }),
}));

function buildMembers(count: number): UserMemberResponseDTO[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `u-${idx + 1}`,
    userId: `u-${idx + 1}`,
    fullName: `Pengurus ${idx + 1}`,
    email: `pengurus${idx + 1}@masjid.or.id`,
    role: idx === 0 ? "OWNER" : "STAFF",
    isActive: true,
    joinedAt: "2026-12-01T00:00:00Z",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
  }));
}

describe("UserView — Kuota Pengurus Per Paket SaaS (Triple-A)", () => {
  beforeEach(() => {
    mockPaginate.mockReset();
  });

  it("menonaktifkan Undang Pengurus dan menampilkan UpgradePromptCard saat kuota 3/3 FREE atau 15/15 PRO tercapai", async () => {
    // Arrange — Paket FREE dengan 3 pengurus aktif (3/3)
    mockPaginate.mockResolvedValueOnce({
      items: buildMembers(3),
      pagination: { total: 3, page: 1, limit: 50, totalPages: 1 },
    });

    // Act
    const { unmount } = render(
      <UserView canManage={true} planCode="FREE" subscriptionStatus="ACTIVE" />,
    );

    // Assert — FREE 3/3
    await waitFor(() => {
      expect(
        screen.getByText("Kuota Pengurus: 3 / 3 Aktif (Paket FREE)"),
      ).toBeTruthy();
    });
    expect(
      (
        screen.getByRole("button", {
          name: /Undang Pengurus/i,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(
      screen.getByRole("button", { name: /Upgrade ke PRO/i }),
    ).toBeTruthy();
    unmount();

    // Arrange — Paket PRO dengan 15 pengurus aktif (15/15)
    mockPaginate.mockResolvedValueOnce({
      items: buildMembers(15),
      pagination: { total: 15, page: 1, limit: 50, totalPages: 1 },
    });

    render(
      <UserView canManage={true} planCode="PRO" subscriptionStatus="ACTIVE" />,
    );

    // Assert — PRO 15/15
    await waitFor(() => {
      expect(
        screen.getByText("Kuota Pengurus: 15 / 15 Aktif (Paket PRO)"),
      ).toBeTruthy();
    });
    expect(
      (
        screen.getByRole("button", {
          name: /Undang Pengurus/i,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(
      screen.getByRole("button", { name: /Upgrade ke ENTERPRISE/i }),
    ).toBeTruthy();
  });

  it("tetap membuka Undang Pengurus tanpa batas pada paket ENTERPRISE", async () => {
    // Arrange
    mockPaginate.mockResolvedValueOnce({
      items: buildMembers(20),
      pagination: { total: 20, page: 1, limit: 50, totalPages: 1 },
    });

    // Act
    render(
      <UserView
        canManage={true}
        planCode="ENTERPRISE"
        subscriptionStatus="ACTIVE"
      />,
    );

    // Assert
    await waitFor(() => {
      expect(
        screen.getByText("Kuota Pengurus: 20 Aktif · Tanpa Batas (ENTERPRISE)"),
      ).toBeTruthy();
    });
    expect(
      (
        screen.getByRole("button", {
          name: /Undang Pengurus/i,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
  });
});
