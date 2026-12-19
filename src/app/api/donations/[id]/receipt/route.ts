import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createDonationController } from "../../_factory";

interface ReceiptRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  req: Request,
  context: ReceiptRouteContext,
): Promise<Response> {
  const params = await context.params;
  return runWithRequestContext(req, () =>
    createDonationController().getDonationReceipt(req, params),
  );
}
