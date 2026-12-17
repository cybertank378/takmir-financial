import type { NextRequest } from "next/server";
import { createCampaignController } from "@/app/api/campaigns/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function GET(req: NextRequest) {
  return runWithRequestContext(req, async () => {
    const controller = createCampaignController();
    return controller.paginateCampaigns(req);
  });
}

export async function POST(req: NextRequest) {
  return runWithRequestContext(req, async () => {
    const controller = createCampaignController();
    return controller.createCampaign(req);
  });
}
