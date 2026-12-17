import type { TenantMemberRole } from "@/modules/users/domain/types/UserTypes";

export interface UserMemberResponseDTO {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: TenantMemberRole;
  isActive: boolean;
  joinedAt: string;
}

export interface BackendUserMemberPayload {
  id: string;
  user_id?: string;
  userId?: string;
  full_name?: string;
  fullName?: string;
  email: string;
  phone?: string | null;
  role: TenantMemberRole;
  is_active?: boolean;
  isActive?: boolean;
  joined_at?: string;
  joinedAt?: string;
  created_at?: string;
}
