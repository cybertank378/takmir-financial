import { NextResponse } from "next/server";
import { BaseApiResponseDTO } from "@/core/base/BaseApiResponseDTO";
import type { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { toAppError } from "@/core/errors/errorUtils";
import type { ApiResponseMeta, PaginationMeta } from "@/core/types/ApiResponse";
import { getRequestId } from "@/libs/requestContext";

export interface HttpResultOptions {
  message?: string;
  status?: number;
  meta?: ApiResponseMeta;
}

export const HttpResultHandler = {
  fromResult<T>(
    result: Result<T, AppError>,
    options?: HttpResultOptions,
  ): NextResponse {
    const requestId = options?.meta?.requestId ?? getRequestId();
    const meta: ApiResponseMeta | undefined =
      options?.meta || requestId
        ? {
            ...options?.meta,
            ...(requestId ? { requestId } : {}),
          }
        : undefined;

    if (result.isFailure) {
      return HttpResultHandler.fromError(result.getError(), meta);
    }

    return NextResponse.json(
      BaseApiResponseDTO.success(
        result.getValue(),
        options?.message ?? "Data berhasil diproses",
        meta,
      ),
      { status: options?.status ?? 200 },
    );
  },

  paginated<T>(
    items: T[],
    pagination: PaginationMeta,
    options?: Omit<HttpResultOptions, "meta"> & {
      meta?: Omit<ApiResponseMeta, "pagination">;
    },
  ): NextResponse {
    const requestId = options?.meta?.requestId ?? getRequestId();
    const meta: Omit<ApiResponseMeta, "pagination"> | undefined =
      options?.meta || requestId
        ? {
            ...options?.meta,
            ...(requestId ? { requestId } : {}),
          }
        : undefined;

    return NextResponse.json(
      BaseApiResponseDTO.paginated(
        items,
        pagination,
        options?.message ?? "Data berhasil diambil",
        meta,
      ),
      { status: options?.status ?? 200 },
    );
  },

  fromError(error: unknown, meta?: ApiResponseMeta): NextResponse {
    const appError = toAppError(error);
    const requestId = meta?.requestId ?? getRequestId();
    const finalMeta: ApiResponseMeta | undefined =
      meta || requestId
        ? {
            ...meta,
            ...(requestId ? { requestId } : {}),
          }
        : undefined;

    const details = Array.isArray(appError.details)
      ? appError.details
      : undefined;

    return NextResponse.json(
      BaseApiResponseDTO.error(
        appError.message,
        appError.code,
        details,
        finalMeta,
      ),
      { status: appError.statusCode },
    );
  },
};
