// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MonitoringView } from "@/sections/platform/organisms/MonitoringView";

vi.mock("@/shared-ui/components/Toast", () => ({
  showSuccessToast: vi.fn(),
  showErrorToast: vi.fn(),
}));

const MOCK_GOLANG_HEALTH_RESPONSE = {
  success: true,
  data: {
    average_latency_ms: 14,
    checked_at: "2026-12-18T18:53:36Z",
    docker_connected: true,
    healthy_count: 5,
    total_count: 6,
    rls_status: "ACTIVE",
    services: [
      {
        id: "api-gateway",
        name: "API Gateway",
        container_name: "masjid-financial-api-gateway-1",
        port: 2000,
        status: "HEALTHY",
        container_state: "running",
        uptime: "Up 6 minutes (healthy)",
        latency_ms: 1,
        controllable: false,
        protected_reason: "Gateway utama tidak dapat dihentikan dari dashboard",
      },
      {
        id: "tenant-iam-service",
        name: "Tenant & IAM Service",
        container_name: "masjid-financial-tenant-iam-api-1",
        port: 2001,
        status: "HEALTHY",
        container_state: "running",
        uptime: "Up 6 minutes (healthy)",
        latency_ms: 4,
        controllable: true,
      },
      {
        id: "ledger-service",
        name: "Ledger ISAK 35 Service",
        container_name: "masjid-financial-ledger-api-1",
        port: 2002,
        status: "HEALTHY",
        container_state: "running",
        uptime: "Up 6 minutes (healthy)",
        latency_ms: 18,
        controllable: true,
      },
      {
        id: "donation-service",
        name: "Donation & QRIS Service",
        container_name: "masjid-financial-donation-api-1",
        port: 2003,
        status: "HEALTHY",
        container_state: "running",
        uptime: "Up 6 minutes (healthy)",
        latency_ms: 15,
        controllable: true,
      },
      {
        id: "reporting-service",
        name: "Reporting & Prayer Service",
        container_name: "masjid-financial-reporting-api-1",
        port: 2004,
        status: "HEALTHY",
        container_state: "running",
        uptime: "Up 6 minutes (healthy)",
        latency_ms: 17,
        controllable: true,
      },
      {
        id: "audit-notif-service",
        name: "Audit & Notification Service",
        container_name: "masjid-financial-audit-notif-api-1",
        port: 2005,
        status: "STOPPED",
        container_state: "exited",
        uptime: "Exited (0) 2 minutes ago",
        latency_ms: 0,
        controllable: true,
      },
    ],
  },
};

describe("MonitoringView — Container Health & Control (Triple-A)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders all 6 services with container names, accurate 5/6 ratio, protected badge, and Start button for STOPPED service", async () => {
    // Arrange
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/api/monitoring/health") {
        return new Response(JSON.stringify(MOCK_GOLANG_HEALTH_RESPONSE), {
          status: 200,
        });
      }
      return new Response(
        JSON.stringify({
          success: true,
          message: "Container berhasil dijalankan",
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    // Act
    render(<MonitoringView />);

    // Assert
    expect(await screen.findByText("API Gateway")).toBeTruthy();
    expect(screen.getByText("Tenant & IAM Service")).toBeTruthy();
    expect(screen.getByText("Ledger ISAK 35 Service")).toBeTruthy();
    expect(screen.getByText("Donation & QRIS Service")).toBeTruthy();
    expect(screen.getByText("Reporting & Prayer Service")).toBeTruthy();
    expect(screen.getByText("Audit & Notification Service")).toBeTruthy();
    expect(screen.getByText("masjid-financial-ledger-api-1")).toBeTruthy();
    expect(screen.queryByText(/Unknown Service/i)).toBeNull();
    expect(screen.getByText("5/6")).toBeTruthy();
    expect(screen.getByText("Docker Socket Aktif")).toBeTruthy();
    expect(screen.getByText("Inti Terlindungi")).toBeTruthy();
    expect(screen.getByText("Stopped")).toBeTruthy();

    // Act — click Start on STOPPED container
    const startBtn = screen.getByRole("button", { name: /^Start$/i });
    fireEvent.click(startBtn);

    // Assert — calls POST /api/monitoring/services/audit-notif-service/start
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/monitoring/services/audit-notif-service/start",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  it("opens confirmation Modal before executing Stop or Restart and calls BFF container control endpoint", async () => {
    // Arrange
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === "/api/monitoring/health") {
        return new Response(JSON.stringify(MOCK_GOLANG_HEALTH_RESPONSE), {
          status: 200,
        });
      }
      return new Response(
        JSON.stringify({ success: true, message: "Container dihentikan" }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<MonitoringView />);
    await screen.findByText("Tenant & IAM Service");

    // Act — click first Stop button (Tenant & IAM Service)
    const stopButtons = screen.getAllByRole("button", { name: /^Stop$/i });
    fireEvent.click(stopButtons[0]);

    // Assert — confirmation modal appears
    expect(
      await screen.findByText("Konfirmasi Hentikan Container"),
    ).toBeTruthy();

    // Act — confirm Stop
    const confirmBtn = screen.getByRole("button", {
      name: /Ya, Hentikan Container/i,
    });
    fireEvent.click(confirmBtn);

    // Assert — calls POST /api/monitoring/services/tenant-iam-service/stop
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/monitoring/services/tenant-iam-service/stop",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });
});
