import { ExportPublicCashCsvUseCase } from "@/modules/public-portal/application/usecases/ExportPublicCashCsvUseCase";
import { GetPublicDashboardUseCase } from "@/modules/public-portal/application/usecases/GetPublicDashboardUseCase";
import { GetPublicPrayerTimesUseCase } from "@/modules/public-portal/application/usecases/GetPublicPrayerTimesUseCase";
import { PaginatePublicDirectoryUseCase } from "@/modules/public-portal/application/usecases/PaginatePublicDirectoryUseCase";
import { PublicPortalController } from "@/modules/public-portal/infrastructure/http/PublicPortalController";
import { PublicPortalRepository } from "@/modules/public-portal/infrastructure/repo/PublicPortalRepository";

export function createPublicPortalController(): PublicPortalController {
  const repository = new PublicPortalRepository();
  return new PublicPortalController({
    getPublicDashboardUseCase: new GetPublicDashboardUseCase(repository),
    paginatePublicDirectoryUseCase: new PaginatePublicDirectoryUseCase(
      repository,
    ),
    exportPublicCashCsvUseCase: new ExportPublicCashCsvUseCase(repository),
    getPublicPrayerTimesUseCase: new GetPublicPrayerTimesUseCase(repository),
  });
}
