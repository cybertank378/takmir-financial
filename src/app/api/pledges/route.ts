import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { createDonationController } from "../donations/_factory";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createDonationController().paginatePledges(req),
  );
}

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    createDonationController().createPledge(req),
  );
}
