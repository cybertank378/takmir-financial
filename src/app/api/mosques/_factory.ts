import { GetAdoptionStatsUseCase } from "@/modules/mosques/application/usecases/GetAdoptionStatsUseCase";
import { GetMosqueProfileUseCase } from "@/modules/mosques/application/usecases/GetMosqueProfileUseCase";
import { PaginateMosquesUseCase } from "@/modules/mosques/application/usecases/PaginateMosquesUseCase";
import { RemoveCustomDomainUseCase } from "@/modules/mosques/application/usecases/RemoveCustomDomainUseCase";
import { RequestSubscriptionUpgradeUseCase } from "@/modules/mosques/application/usecases/RequestSubscriptionUpgradeUseCase";
import { SetCustomDomainUseCase } from "@/modules/mosques/application/usecases/SetCustomDomainUseCase";
import { SyncMosquesUseCase } from "@/modules/mosques/application/usecases/SyncMosquesUseCase";
import { UpdateMosqueProfileUseCase } from "@/modules/mosques/application/usecases/UpdateMosqueProfileUseCase";
import { UpdateMosqueStatusUseCase } from "@/modules/mosques/application/usecases/UpdateMosqueStatusUseCase";
import { VerifyCustomDomainUseCase } from "@/modules/mosques/application/usecases/VerifyCustomDomainUseCase";
import { MosqueController } from "@/modules/mosques/infrastructure/http/MosqueController";
import { MosqueRepository } from "@/modules/mosques/infrastructure/repo/MosqueRepository";

export function createMosqueController(): MosqueController {
  const mosqueRepository = new MosqueRepository();

  return new MosqueController({
    getMosqueProfileUseCase: new GetMosqueProfileUseCase(mosqueRepository),
    updateMosqueProfileUseCase: new UpdateMosqueProfileUseCase(
      mosqueRepository,
    ),
    paginateMosquesUseCase: new PaginateMosquesUseCase(mosqueRepository),
    updateMosqueStatusUseCase: new UpdateMosqueStatusUseCase(mosqueRepository),
    syncMosquesUseCase: new SyncMosquesUseCase(mosqueRepository),
    setCustomDomainUseCase: new SetCustomDomainUseCase(mosqueRepository),
    verifyCustomDomainUseCase: new VerifyCustomDomainUseCase(mosqueRepository),
    removeCustomDomainUseCase: new RemoveCustomDomainUseCase(mosqueRepository),
    getAdoptionStatsUseCase: new GetAdoptionStatsUseCase(mosqueRepository),
    requestSubscriptionUpgradeUseCase: new RequestSubscriptionUpgradeUseCase(
      mosqueRepository,
    ),
  });
}
