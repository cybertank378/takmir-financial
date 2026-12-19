import {
  createPaginationMeta,
  type PaginatedResultDTO,
} from "@/core/base/PaginationDTO";
import { Result } from "@/core/base/Result";
import { env } from "@/core/env";
import { ApiError } from "@/core/errors/ApiError";
import type { AppError } from "@/core/errors/AppError";
import { buildPaginationQuery } from "@/libs/buildPaginationQuery";
import { CONSTANTS_API } from "@/libs/constants/api";
import {
  REQUEST_ID_HEADER,
  TENANT_ID_HEADER,
  TENANT_SLUG_HEADER,
} from "@/libs/constants/app";
import { getRequestContext } from "@/libs/requestContext";
import type {
  InviteUserRequestDTO,
  PaginateUsersQueryDTO,
  UpdateUserRoleRequestDTO,
} from "@/modules/users/domain/dto/UserRequestDTO";
import type { BackendUserMemberPayload } from "@/modules/users/domain/dto/UserResponseDTO";
import type { UserMemberEntity } from "@/modules/users/domain/entities/UserMemberEntity";
import type { IUserRepository } from "@/modules/users/domain/interfaces/IUserRepository";
import { UserMapper } from "@/modules/users/domain/mappers/UserMapper";
import { getAuthContext } from "@/security/AuthContext";

interface GatewayEnvelope<T> {
  message?: string;
  data?: T;
  meta?: {
    pagination?: {
      page?: number;
      limit?: number;
      total?: number;
    };
  };
  error?: {
    code?: string;
    details?: unknown;
  };
}

export class UserRepository implements IUserRepository {
  private readonly baseUrl: string;

  constructor(baseUrl = env.BACKEND_API_URL) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  private async buildHeaders(): Promise<Record<string, string>> {
    const ctx = getRequestContext();
    const session = await getAuthContext();
    const tenantSlug =
      ctx?.tenantSlug ?? session?.tenantSlug ?? env.NEXT_PUBLIC_DEV_TENANT_SLUG;
    const tenantId = ctx?.tenantId ?? session?.tenantId;

    return {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(ctx?.requestId ? { [REQUEST_ID_HEADER]: ctx.requestId } : {}),
      ...(tenantSlug ? { [TENANT_SLUG_HEADER]: tenantSlug } : {}),
      ...(tenantId ? { [TENANT_ID_HEADER]: tenantId } : {}),
      ...(session?.accessToken
        ? {
            Authorization: `Bearer ${session.accessToken}`,
            Cookie: `${env.TAKMIR_SESSION_COOKIE_NAME}=${session.accessToken}`,
          }
        : {}),
    };
  }

  private async requestGateway<T>(
    path: string,
    init: RequestInit,
  ): Promise<Result<GatewayEnvelope<T>, AppError>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: await this.buildHeaders(),
      });

      const rawText = await response.text();
      let parsed: GatewayEnvelope<T> | null = null;
      if (rawText) {
        try {
          parsed = JSON.parse(rawText) as GatewayEnvelope<T>;
        } catch {
          parsed = null;
        }
      }

      if (!response.ok) {
        return Result.fail(
          new ApiError(
            parsed?.message || response.statusText || "Permintaan gagal",
            {
              code: parsed?.error?.code ?? "ERR_USERS_GATEWAY",
              statusCode: response.status,
              details: parsed?.error?.details,
            },
          ),
        );
      }

      return Result.ok(parsed ?? {});
    } catch (error) {
      return Result.fail(
        new ApiError("Tidak dapat terhubung ke layanan pengurus DKM", {
          code: "ERR_USERS_GATEWAY_UNREACHABLE",
          statusCode: 502,
          cause: error,
        }),
      );
    }
  }

  public async paginate(
    query: PaginateUsersQueryDTO,
  ): Promise<Result<PaginatedResultDTO<UserMemberEntity>, AppError>> {
    const qs = buildPaginationQuery(query, {
      role: query.role,
      is_active: query.isActive,
    }).toString();

    const path = qs
      ? `${CONSTANTS_API.TENANTS.MEMBERS}?${qs}`
      : CONSTANTS_API.TENANTS.MEMBERS;

    const res = await this.requestGateway<
      | BackendUserMemberPayload[]
      | { items?: BackendUserMemberPayload[]; total?: number }
    >(path, {
      method: "GET",
    });
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const envelope = res.getValue();
    const rawItems = Array.isArray(envelope.data)
      ? envelope.data
      : (envelope.data?.items ?? []);
    const entities = rawItems.map(UserMapper.toDomain);
    const pagination = envelope.meta?.pagination;
    const totalFromBody = !Array.isArray(envelope.data)
      ? envelope.data?.total
      : undefined;

    return Result.ok({
      items: entities,
      pagination: createPaginationMeta(
        pagination?.page ?? query.page,
        pagination?.limit ?? query.limit,
        pagination?.total ?? totalFromBody ?? entities.length,
      ),
    });
  }

  public async getById(
    id: string,
  ): Promise<Result<UserMemberEntity | null, AppError>> {
    const res = await this.requestGateway<BackendUserMemberPayload>(
      CONSTANTS_API.TENANTS.MEMBER_BY_ID(id),
      { method: "GET" },
    );
    if (res.isFailure) {
      const err = res.getError();
      if (err.statusCode === 404) {
        return Result.ok(null);
      }
      return Result.fail(err);
    }

    const payload = res.getValue().data;
    return Result.ok(payload ? UserMapper.toDomain(payload) : null);
  }

  public async invite(
    dto: InviteUserRequestDTO,
  ): Promise<Result<UserMemberEntity, AppError>> {
    const res = await this.requestGateway<BackendUserMemberPayload>(
      CONSTANTS_API.TENANTS.MEMBERS,
      {
        method: "POST",
        body: JSON.stringify({
          full_name: dto.fullName,
          email: dto.email,
          ...(dto.phone ? { phone: dto.phone } : {}),
          role: dto.role,
        }),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Respon undangan pengurus tidak valid", {
          statusCode: 502,
        }),
      );
    }
    return Result.ok(UserMapper.toDomain(payload));
  }

  public async updateRole(
    id: string,
    dto: UpdateUserRoleRequestDTO,
  ): Promise<Result<UserMemberEntity, AppError>> {
    const res = await this.requestGateway<BackendUserMemberPayload>(
      CONSTANTS_API.TENANTS.MEMBER_BY_ID(id),
      {
        method: "PATCH",
        body: JSON.stringify({
          role: dto.role,
          ...(dto.isActive !== undefined ? { is_active: dto.isActive } : {}),
        }),
      },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }

    const payload = res.getValue().data;
    if (!payload) {
      return Result.fail(
        new ApiError("Data pengurus tidak ditemukan", {
          code: "ERR_USER_NOT_FOUND",
          statusCode: 404,
        }),
      );
    }
    return Result.ok(UserMapper.toDomain(payload));
  }

  public async deactivate(id: string): Promise<Result<void, AppError>> {
    const res = await this.requestGateway<unknown>(
      CONSTANTS_API.TENANTS.MEMBER_BY_ID(id),
      { method: "DELETE" },
    );
    if (res.isFailure) {
      return Result.fail(res.getError());
    }
    return Result.ok(undefined);
  }
}
