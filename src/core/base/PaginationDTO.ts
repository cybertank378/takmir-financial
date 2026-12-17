import type { PaginationMeta } from "@/core/types/ApiResponse";

export type SortOrder = "asc" | "desc";

export interface PaginationQueryDTO {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  search?: string;
}

export interface PaginatedResultDTO<T> {
  items: T[];
  pagination: PaginationMeta;
}

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

export function normalizePagination(query?: Partial<PaginationQueryDTO>): {
  page: number;
  limit: number;
  offset: number;
} {
  const rawPage = query?.page ?? DEFAULT_PAGE;
  const rawLimit = query?.limit ?? DEFAULT_LIMIT;

  const page =
    Number.isFinite(rawPage) && rawPage >= 1
      ? Math.floor(rawPage)
      : DEFAULT_PAGE;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), MAX_LIMIT)
      : DEFAULT_LIMIT;

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

export function createPaginationMeta(
  page: number,
  limit: number,
  total: number,
): PaginationMeta {
  const safeTotal = Math.max(0, total);
  const safeLimit = Math.max(1, limit);
  return {
    page,
    limit: safeLimit,
    total: safeTotal,
    totalPages: Math.max(1, Math.ceil(safeTotal / safeLimit)),
  };
}
