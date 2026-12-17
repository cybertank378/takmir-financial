import { ApiError } from "@/core/errors/ApiError";
import {
  enqueueRefreshWaiter,
  rejectRefreshQueue,
  resolveRefreshQueue,
} from "./apiQueue";

let isRefreshing = false;

export const REFRESH_ENDPOINT = "/api/auth/refresh-token";

export async function refreshAccessToken(
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  if (isRefreshing) {
    return enqueueRefreshWaiter();
  }

  isRefreshing = true;

  try {
    const response = await fetchFn(REFRESH_ENDPOINT, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new ApiError("Sesi berakhir. Silakan login kembali.", {
        code: "ERR_SESSION_EXPIRED",
        statusCode: response.status,
      });
    }

    resolveRefreshQueue();
  } catch (error) {
    rejectRefreshQueue(error);
    throw error;
  } finally {
    isRefreshing = false;
  }
}

export function resetRefreshStateForTest(): void {
  isRefreshing = false;
}
