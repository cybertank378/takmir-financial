import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { SetCustomDomainRequestDTO } from "@/modules/mosques/domain/dto/MosqueRequestDTO";
import type { CustomDomainSetupResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";
import { CustomDomain } from "@/modules/mosques/domain/value-objects/CustomDomain";

export interface SetCustomDomainInput {
  context: AuthorizationContext | null | undefined;
  dto: SetCustomDomainRequestDTO;
  cnameTarget?: string;
}

const DEFAULT_CNAME_TARGET = "cname.ltmnukotatangerang.com";

function generateVerifyToken(): string {
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 20)
      : Math.random().toString(36).slice(2, 18);
  return `takmiramanah-verify=${random}`;
}

export class SetCustomDomainUseCase extends BaseUseCase<
  SetCustomDomainInput,
  CustomDomainSetupResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: SetCustomDomainInput,
  ): Promise<Result<CustomDomainSetupResponseDTO, AppError>> {
    const authCheck = MosqueAuthorizationPolicy.canManageCustomDomain(
      input.context,
    );
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const domainResult = CustomDomain.create(input.dto.customDomain);
    if (domainResult.isFailure) {
      return Result.fail(domainResult.getError());
    }

    const domain = domainResult.getValue().value;
    const generatedToken = generateVerifyToken();
    const cnameTarget = input.cnameTarget ?? DEFAULT_CNAME_TARGET;

    const saved = this.mosqueRepository.setCustomDomain
      ? await this.mosqueRepository.setCustomDomain(domain, generatedToken)
      : await this.mosqueRepository.updateMyMosqueProfile({
          customDomain: domain,
        });

    if (saved.isFailure) {
      return Result.fail(saved.getError());
    }

    const entity = saved.getValue();
    const verifyToken = entity.customDomainVerifyToken ?? generatedToken;

    return Result.ok({
      customDomain: entity.customDomain ?? domain,
      customDomainStatus: "PENDING_DNS",
      customDomainVerifyToken: verifyToken,
      customDomainVerifiedAt: entity.customDomainVerifiedAt,
      dnsRecords: [
        {
          type: "CNAME",
          host: domain,
          value: cnameTarget,
        },
        {
          type: "TXT",
          host: `_takmiramanah-verify.${domain}`,
          value: verifyToken,
        },
      ],
    });
  }
}
