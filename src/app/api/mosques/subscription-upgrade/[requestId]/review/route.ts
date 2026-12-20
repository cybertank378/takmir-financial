import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createMosqueController } from "../../../_factory";

export async function POST(
  req: Request,
  context: { readonly params: Promise<{ readonly requestId: string }> },
): Promise<Response> {
  const { requestId } = await context.params;
  return runWithRequestContext(req, () =>
    createMosqueController().reviewSubscriptionUpgrade(req, requestId),
  );
}
