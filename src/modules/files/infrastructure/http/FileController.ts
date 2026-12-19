import { type NextRequest, NextResponse } from "next/server";
import { BaseController } from "@/core/base/BaseController";
import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { ValidationError } from "@/core/errors/ValidationError";
import { HttpResultHandler } from "@/core/utils/HttpResultHandler";
import type { StreamPrivateFileUseCase } from "@/modules/files/application/usecases/StreamPrivateFileUseCase";
import type { UploadReceiptUseCase } from "@/modules/files/application/usecases/UploadReceiptUseCase";
import type { FileAuthorizationPolicy } from "@/modules/files/domain/policies/FileAuthorizationPolicy";
import { requireAuthContext } from "@/security/AuthContext";

function sanitizeDownloadFilename(name: string): string {
  return name.replace(/["\\\r\n]/g, "_");
}

export class FileController extends BaseController {
  constructor(
    private readonly uploadReceiptUseCase: UploadReceiptUseCase,
    private readonly streamPrivateFileUseCase: StreamPrivateFileUseCase,
    private readonly policy: FileAuthorizationPolicy,
  ) {
    super();
  }

  public async upload(req: NextRequest): Promise<NextResponse> {
    const sessionResult = await requireAuthContext();
    if (sessionResult.isFailure) {
      return HttpResultHandler.fromResult(sessionResult);
    }

    const session = sessionResult.getValue();
    const authResult = this.policy.canUpload(session);
    if (authResult.isFailure) {
      return HttpResultHandler.fromResult(authResult);
    }

    const tenantId = authResult.getValue();
    if (!tenantId) {
      return HttpResultHandler.fromResult(
        Result.fail(
          new AppError("Konteks tenant tidak ditemukan pada sesi", {
            code: "ERR_TENANT_CONTEXT_MISSING",
            statusCode: 403,
          }),
        ),
      );
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return HttpResultHandler.fromResult(
        Result.fail(
          new ValidationError("Body request wajib berupa multipart/form-data", [
            { field: "file", message: "FormData tidak valid" },
          ]),
        ),
      );
    }

    const uploaded = formData.get("file");
    if (!(uploaded instanceof File)) {
      return HttpResultHandler.fromResult(
        Result.fail(
          new ValidationError("File bukti kwitansi wajib dilampirkan", [
            { field: "file", message: "Field 'file' tidak ditemukan" },
          ]),
        ),
      );
    }

    const buffer = await uploaded.arrayBuffer();
    const result = await this.uploadReceiptUseCase.execute({
      fileName: uploaded.name,
      mimeType: uploaded.type,
      sizeBytes: uploaded.size,
      buffer,
      tenantId,
      uploadedBy: session.userId,
    });

    return HttpResultHandler.fromResult(result, {
      status: 201,
      message: "Bukti kwitansi berhasil diunggah",
    });
  }

  public async stream(
    _req: NextRequest,
    documentId: string,
  ): Promise<NextResponse> {
    const sessionResult = await requireAuthContext();
    if (sessionResult.isFailure) {
      return HttpResultHandler.fromResult(sessionResult);
    }

    const session = sessionResult.getValue();
    const result = await this.streamPrivateFileUseCase.execute({
      documentId,
      context: session,
    });

    if (result.isFailure) {
      return HttpResultHandler.fromResult(result);
    }

    const { document, bytes } = result.getValue();
    const safeName = sanitizeDownloadFilename(document.originalName);

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": document.mimeType,
        "Content-Disposition": `inline; filename="${safeName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
}
