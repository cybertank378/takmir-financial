import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { MosqueMapper } from "@/modules/mosques/domain/mappers/MosqueMapper";
import { MosqueRepository } from "@/modules/mosques/infrastructure/repo/MosqueRepository";
import { getAuthContext } from "@/security/AuthContext";
import { assertTenantAutonomousAccess } from "@/security/scopeGuard";

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, async () => {
    const session = await getAuthContext();
    const guard = assertTenantAutonomousAccess(session, "POST");
    if (guard.isFailure) {
      return HttpResultHandler.fromError(guard.getError());
    }

    if (session?.role?.trim().toUpperCase() !== "OWNER") {
      return HttpResultHandler.fromError(
        new ApiError(
          "Hanya Ketua DKM (OWNER) yang dapat menyinkronkan profil induk TakmirDigital.",
          { code: "ERR_FORBIDDEN_OWNER_ONLY", statusCode: 403 },
        ),
      );
    }

    const repo = new MosqueRepository();
    const res = await repo.refreshMyMasterProfile();
    if (res.isFailure) {
      return HttpResultHandler.fromError(res.getError());
    }

    return HttpResultHandler.fromResult(
      Result.ok(MosqueMapper.toResponseDTO(res.getValue())),
      {
        message: "Profil induk masjid berhasil disinkronkan dari TakmirDigital",
      },
    );
  });
}
