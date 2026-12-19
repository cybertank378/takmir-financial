import { runWithRequestContext } from "@/core/utils/runWithRequestContext";
import { makeReconciliationController } from "./_factory";

export async function GET(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    makeReconciliationController().listTransactions(req),
  );
}

export async function POST(req: Request): Promise<Response> {
  return runWithRequestContext(req, () =>
    makeReconciliationController().uploadStatement(req),
  );
}
