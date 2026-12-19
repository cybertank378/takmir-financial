import type { PaginationQueryDTO } from "@/core/base/PaginationDTO";
import type { TenantMemberRole } from "@/modules/users/domain/types/UserTypes";

export interface PaginateUsersQueryDTO extends PaginationQueryDTO {
  role?: TenantMemberRole;
  isActive?: boolean;
}

export interface InviteUserRequestDTO {
  fullName: string;
  email: string;
  phone?: string;
  role: TenantMemberRole;
}

export interface UpdateUserRoleRequestDTO {
  role: TenantMemberRole;
  isActive?: boolean;
}
