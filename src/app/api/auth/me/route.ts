import { Result } from "@/core/base/Result";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { requireAuthContext } from "@/security/AuthContext";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, async () => {
    const authResult = await requireAuthContext();
    if (authResult.isFailure) {
      return HttpResultHandler.fromError(authResult.getError());
    }

    const session = authResult.getValue();
    return HttpResultHandler.fromResult(
      Result.ok({
        user: {
          userId: session.userId,
          tenantId: session.tenantId ?? "",
          tenantSlug: session.tenantSlug ?? "",
          role: session.role,
          fullName: session.name ?? "",
          email: session.email ?? "",
        },
        ...(session.expiresAt !== undefined
          ? { expiresAt: session.expiresAt }
          : {}),
      }),
      { message: "Sesi aktif valid" },
    );
  });
}
