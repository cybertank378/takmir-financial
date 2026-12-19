import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type {
  AdoptionStatsResponseDTO,
  DistrictAdoptionRowDTO,
} from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import type { IMosqueRepository } from "@/modules/mosques/domain/interfaces/IMosqueRepository";
import { MosqueAuthorizationPolicy } from "@/modules/mosques/domain/policies/MosqueAuthorizationPolicy";

export interface GetAdoptionStatsInput {
  readonly context: AuthorizationContext | null | undefined;
}

function extractDistrictName(
  region: string | null,
  address: string | null,
): string {
  const raw = region?.trim() || "";
  if (raw) {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return parts[parts.length - 1] ?? raw;
  }
  const addr = address?.trim() || "";
  if (addr) {
    const parts = addr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return parts[parts.length - 1] ?? "Wilayah Lainnya";
  }
  return "Belum Terpetakan";
}

function toPercent(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 100);
}

export class GetAdoptionStatsUseCase extends BaseUseCase<
  GetAdoptionStatsInput,
  AdoptionStatsResponseDTO
> {
  constructor(private readonly mosqueRepository: IMosqueRepository) {
    super();
  }

  public async execute(
    input: GetAdoptionStatsInput,
  ): Promise<Result<AdoptionStatsResponseDTO, AppError>> {
    const auth = MosqueAuthorizationPolicy.canPaginateAll(input.context);
    if (auth.isFailure) {
      return Result.fail(auth.getError());
    }

    const listRes = await this.mosqueRepository.paginate({
      page: 1,
      limit: 200,
    });
    if (listRes.isFailure) {
      return Result.fail(listRes.getError());
    }

    const items = listRes.getValue().items;
    const districtMap = new Map<
      string,
      {
        total: number;
        active: number;
        pending: number;
        subscribed: number;
        transparency: number;
      }
    >();

    let activeTenants = 0;
    let pendingTenants = 0;
    let subscribedTenants = 0;
    let publicTransparencyCount = 0;

    for (const mosque of items) {
      const district = extractDistrictName(mosque.region, mosque.address);
      const current = districtMap.get(district) ?? {
        total: 0,
        active: 0,
        pending: 0,
        subscribed: 0,
        transparency: 0,
      };

      const isActive = mosque.status === "ACTIVE";
      const isPending = mosque.status === "PENDING";
      const isSubscribed = mosque.subscriptionStatus === "ACTIVE";
      const isPublic = mosque.publicTransparencyEnabled;

      current.total += 1;
      if (isActive) {
        current.active += 1;
        activeTenants += 1;
      }
      if (isPending) {
        current.pending += 1;
        pendingTenants += 1;
      }
      if (isSubscribed) {
        current.subscribed += 1;
        subscribedTenants += 1;
      }
      if (isPublic) {
        current.transparency += 1;
        publicTransparencyCount += 1;
      }

      districtMap.set(district, current);
    }

    const districts: DistrictAdoptionRowDTO[] = Array.from(
      districtMap.entries(),
    )
      .map(([district, stats]) => ({
        district,
        totalTenants: stats.total,
        activeTenants: stats.active,
        pendingTenants: stats.pending,
        subscribedTenants: stats.subscribed,
        publicTransparencyCount: stats.transparency,
        adoptionPercent: toPercent(stats.active, stats.total),
        transparencyPercent: toPercent(stats.transparency, stats.total),
      }))
      .sort(
        (a, b) =>
          b.totalTenants - a.totalTenants ||
          a.district.localeCompare(b.district, "id"),
      );

    const totalTenants = items.length;
    return Result.ok({
      totalTenants,
      activeTenants,
      pendingTenants,
      subscribedTenants,
      publicTransparencyCount,
      overallAdoptionPercent: toPercent(activeTenants, totalTenants),
      overallTransparencyPercent: toPercent(
        publicTransparencyCount,
        totalTenants,
      ),
      districts,
    });
  }
}
