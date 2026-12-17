import type { NextRequest } from "next/server";
import { createDonationController } from "@/app/api/donations/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function GET(req: NextRequest) {
  return runWithRequestContext(req, async () => {
    const controller = createDonationController();
    return controller.paginateDonations(req);
  });
}

export async function POST(req: NextRequest) {
  return runWithRequestContext(req, async () => {
    const controller = createDonationController();
    return controller.createDonationCheckout(req);
  });
}
