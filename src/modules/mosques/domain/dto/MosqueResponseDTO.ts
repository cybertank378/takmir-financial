import type { MosqueStatus } from "@/modules/mosques/domain/entities/MosqueEntity";

export interface MosqueResponseDTO {
  id: string;
  name: string;
  slug: string;
  customDomain?: string | null;
  address?: string | null;
  timezone: string;
  approvalThreshold: number;
  publicTransparencyEnabled: boolean;
  status: MosqueStatus;
  version: number;
}

export interface BackendMosquePayload {
  id: string;
  name: string;
  slug: string;
  custom_domain?: string | null;
  customDomain?: string | null;
  address?: string | null;
  timezone?: string;
  approval_threshold?: number;
  approvalThreshold?: number;
  public_transparency_enabled?: boolean;
  publicTransparencyEnabled?: boolean;
  status?: MosqueStatus;
  version?: number;
  created_at?: string;
  updated_at?: string;
}
