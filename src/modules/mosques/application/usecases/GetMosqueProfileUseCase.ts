import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueMapper } from "@/modules/mosques/domain/mappers/MosqueMapper";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";

export interface GetMosqueProfileInput {
  context: AuthorizationContext | null | undefined;
  mosqueId?: string;
}

export class GetMosqueProfileUseCase extends BaseUseCase<
  GetMosqueProfileInput,
  MosqueResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: GetMosqueProfileInput,
  ): Promise<Result<MosqueResponseDTO, AppError>> {
    const authCheck = MosqueAuthorizationPolicy.canReadProfile(input.context);
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    if (input.mosqueId) {
      const entityRes = await this.mosqueRepository.getById(input.mosqueId);
      if (entityRes.isFailure) {
        return Result.fail(entityRes.getError());
      }
      const entity = entityRes.getValue();
      if (!entity) {
        return Result.fail(
          new AppError("Profil masjid tidak ditemukan", {
            code: "ERR_MOSQUE_NOT_FOUND",
            statusCode: 404,
          }),
        );
      }
      return Result.ok(MosqueMapper.toResponseDTO(entity));
    }

    const myRes = await this.mosqueRepository.getMyMosqueProfile();
    if (myRes.isFailure) {
      return Result.fail(myRes.getError());
    }

    return Result.ok(MosqueMapper.toResponseDTO(myRes.getValue()));
  }
}
