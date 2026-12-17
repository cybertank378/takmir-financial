import type { PaginationQueryDTO } from "@/core/base/PaginationDTO";

export interface UpdateMosqueProfileRequestDTO {
  name?: string;
  customDomain?: string | null;
  address?: string | null;
  timezone?: string;
  approvalThreshold?: number;
  publicTransparencyEnabled?: boolean;
  version?: number;
}

export interface PaginateMosquesQueryDTO extends PaginationQueryDTO {
  status?: string;
}
