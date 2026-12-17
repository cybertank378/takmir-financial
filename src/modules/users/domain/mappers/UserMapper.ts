import type {
  BackendUserMemberPayload,
  UserMemberResponseDTO,
} from "@/modules/users/domain/dto/UserResponseDTO";
import { UserMemberEntity } from "@/modules/users/domain/entities/UserMemberEntity";

export const UserMapper = {
  toDomain(payload: BackendUserMemberPayload): UserMemberEntity {
    const joinedRaw =
      payload.joinedAt ??
      payload.joined_at ??
      payload.created_at ??
      new Date().toISOString();

    return UserMemberEntity.create({
      id: payload.id,
      userId: payload.userId ?? payload.user_id ?? payload.id,
      fullName: payload.fullName ?? payload.full_name ?? "",
      email: payload.email,
      phone: payload.phone ?? null,
      role: payload.role ?? "STAFF",
      isActive: payload.isActive ?? payload.is_active ?? true,
      joinedAt: new Date(joinedRaw),
    });
  },

  toResponseDTO(entity: UserMemberEntity): UserMemberResponseDTO {
    return {
      id: entity.id,
      userId: entity.userId,
      fullName: entity.fullName,
      email: entity.email,
      phone: entity.phone ?? null,
      role: entity.role,
      isActive: entity.isActive,
      joinedAt: entity.joinedAt.toISOString(),
    };
  },
};
