import type {
  ApiErrorDetail,
  ApiErrorResponse,
  ApiResponseMeta,
  ApiSuccessResponse,
  PaginationMeta,
} from "@/core/types/ApiResponse";

export const BaseApiResponseDTO = {
  success<T>(
    data: T,
    message = "Data berhasil diproses",
    meta?: ApiResponseMeta,
  ): ApiSuccessResponse<T> {
    return {
      success: true,
      message,
      data,
      ...(meta ? { meta } : {}),
    };
  },

  paginated<T>(
    items: T[],
    pagination: PaginationMeta,
    message = "Data berhasil diambil",
    meta?: Omit<ApiResponseMeta, "pagination">,
  ): ApiSuccessResponse<T[]> {
    return {
      success: true,
      message,
      data: items,
      meta: {
        ...meta,
        pagination,
      },
    };
  },

  error(
    message: string,
    code = "ERR_INTERNAL_SERVER",
    details?: ApiErrorDetail[] | unknown[],
    meta?: ApiResponseMeta,
  ): ApiErrorResponse {
    return {
      success: false,
      message,
      error: {
        code,
        ...(details !== undefined ? { details } : {}),
      },
      ...(meta ? { meta } : {}),
    };
  },
};
