import {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  normalizePagination,
  type PaginationQueryDTO,
  type SortOrder,
} from "@/core/base/PaginationDTO";

export interface ParsedQueryParams extends PaginationQueryDTO {
  offset: number;
  filters: Record<string, string>;
}

const RESERVED_KEYS = new Set([
  "page",
  "limit",
  "sortBy",
  "sortOrder",
  "search",
]);

export function parseQueryParams(
  source: string | URL | URLSearchParams,
): ParsedQueryParams {
  const searchParams =
    source instanceof URLSearchParams
      ? source
      : source instanceof URL
        ? source.searchParams
        : new URL(source, "http://localhost").searchParams;

  const rawPage = Number(searchParams.get("page") ?? DEFAULT_PAGE);
  const rawLimit = Number(searchParams.get("limit") ?? DEFAULT_LIMIT);
  const sortBy = searchParams.get("sortBy")?.trim() || undefined;
  const rawSortOrder = searchParams.get("sortOrder")?.trim().toLowerCase();
  const sortOrder: SortOrder | undefined =
    rawSortOrder === "asc" || rawSortOrder === "desc"
      ? rawSortOrder
      : undefined;
  const search = searchParams.get("search")?.trim() || undefined;

  const { page, limit, offset } = normalizePagination({
    page: rawPage,
    limit: rawLimit,
  });

  const filters: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    if (!RESERVED_KEYS.has(key) && value.trim().length > 0) {
      filters[key] = value.trim();
    }
  });

  return {
    page,
    limit,
    offset,
    sortBy,
    sortOrder,
    search,
    filters,
  };
}
