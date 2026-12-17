import type { NextRequest } from "next/server";
import { createCampaignController } from "@/app/api/campaigns/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function GET(
  req: NextRequest,
  context: { readonly params: Promise<{ readonly id: string }> },
) {
  return runWithRequestContext(req, async () => {
    const params = await context.params;
    const controller = createCampaignController();
    return controller.getCampaignById(req, params);
  });
}

export async function PATCH(
  req: NextRequest,
  context: { readonly params: Promise<{ readonly id: string }> },
) {
  return runWithRequestContext(req, async () => {
    const params = await context.params;
    const controller = createCampaignController();
    return controller.updateCampaignStatus(req, params);
  });
}
