import { GetMosqueProfileUseCase } from "@/modules/mosques/application/usecases/GetMosqueProfileUseCase";
import { PaginateMosquesUseCase } from "@/modules/mosques/application/usecases/PaginateMosquesUseCase";
import { UpdateMosqueProfileUseCase } from "@/modules/mosques/application/usecases/UpdateMosqueProfileUseCase";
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
  });
}
