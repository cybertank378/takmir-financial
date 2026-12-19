import type { NextRequest } from "next/server";
import { createDonationController } from "@/app/api/donations/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function GET(
  req: NextRequest,
  context: { readonly params: Promise<{ readonly id: string }> },
) {
  return runWithRequestContext(req, async () => {
    const params = await context.params;
    const controller = createDonationController();
    return controller.getDonationStatus(req, params);
  });
}
