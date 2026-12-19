import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import type { ChangePasswordRequestDTO } from "@/modules/auth/domain/dto/AuthRequestDTO";
import type { AuthMessageResponseDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import type { IAuthRepository } from "@/modules/auth/domain/interfaces/IAuthRepository";

export class ChangePasswordUseCase {
  constructor(private readonly repository: IAuthRepository) {}

  public async execute(
    dto: ChangePasswordRequestDTO,
  ): Promise<Result<AuthMessageResponseDTO, AppError>> {
    if (!dto.accessToken) {
      return Result.fail(
        new AppError("Autentikasi diperlukan untuk mengubah kata sandi", {
          code: "ERR_UNAUTHORIZED",
          statusCode: 401,
        }),
      );
    }

    if (!this.repository.changePassword) {
      return Result.fail(
        new AppError("Layanan ubah kata sandi belum dikonfigurasi", {
          code: "ERR_NOT_CONFIGURED",
          statusCode: 500,
        }),
      );
    }

    return this.repository.changePassword(dto);
  }
}
