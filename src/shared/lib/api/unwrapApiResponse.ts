import { ApiError } from "@/core/errors/ApiError";
import type { ApiResponse } from "@/core/types/ApiResponse";
import type { UnwrappedResponse } from "./api.types";

export async function unwrapApiResponse<T>(
  response: Response,
): Promise<UnwrappedResponse<T>> {
  let payload: ApiResponse<T> | null = null;

  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiError(response.statusText || "Respon server tidak valid", {
      code: "ERR_INVALID_RESPONSE",
      statusCode: response.status || 502,
    });
  }

  if (!response.ok || !payload || !payload.success) {
    const errorMessage =
      (payload && !payload.success ? payload.message : undefined) ||
      response.statusText ||
      "Permintaan gagal diproses";
    const errorCode =
      payload && !payload.success
        ? (payload.error?.code ?? "ERR_API_REQUEST")
        : "ERR_API_REQUEST";
    const errorDetails =
      payload && !payload.success ? payload.error?.details : undefined;

    throw new ApiError(errorMessage, {
      code: errorCode,
      statusCode: response.status || 500,
      details: errorDetails,
    });
  }

  return {
    data: payload.data,
    message: payload.message,
    meta: payload.meta,
  };
}
