import type { NextRequest } from "next/server";
import { createFileController } from "@/app/api/files/_factory";
import { runWithRequestContext } from "@/core/utils/runWithRequestContext";

export async function POST(req: NextRequest) {
  return runWithRequestContext(req, async () => {
    const controller = createFileController();
    return controller.upload(req);
  });
}
