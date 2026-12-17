import { describe, expect, it } from "vitest";
import { z } from "zod";
import { DomainError } from "@/core/errors/DomainError";
import {
  parseAndValidate,
  parseRequestBody,
} from "@/core/response/validationHelper";
import { buildPatchPayload } from "@/core/types/PatchDTOHelper";
import { BaseApiResponseDTO } from "./BaseApiResponseDTO";
import { BaseController } from "./BaseController";
import { BaseEntity, type BaseEntityProps } from "./BaseEntity";
import { BaseService } from "./BaseService";
import { BaseUploadUseCase } from "./BaseUploadUseCase";
import { BaseUseCase } from "./BaseUseCase";
import { BaseValueObject } from "./BaseValueObject";
import { createPaginationMeta, normalizePagination } from "./PaginationDTO";
import { Result } from "./Result";

class SampleEntity extends BaseEntity<BaseEntityProps & { title: string }> {
  static create(props: BaseEntityProps & { title: string }) {
    return new SampleEntity(props);
  }
}

class OtherEntity extends BaseEntity<BaseEntityProps> {
  static create(props: BaseEntityProps) {
    return new OtherEntity(props);
  }
}

class SampleService extends BaseService {
  runTryCatch<T>(fn: () => Promise<T>) {
    return this.tryCatch(fn, "Service failed");
  }
  makeOk<T>(v: T) {
    return this.ok(v);
  }
  makeFail(err: DomainError) {
    return this.fail(err);
  }
}

class SampleUseCase extends BaseUseCase<number, number> {
  async execute(input: number) {
    if (input < 0) {
      return this.fail(new DomainError("Negatif dilarang"));
    }
    return this.tryCatch(async () => {
      if (input === 0) throw new Error("Zero");
      return input * 2;
    });
  }
  wrapOk(v: number) {
    return this.ok(v);
  }
}

class SampleUploadUseCase extends BaseUploadUseCase {
  async execute(input: Parameters<BaseUploadUseCase["execute"]>[0]) {
    const check = this.validateUpload(input, {
      allowedMimeTypes: ["image/png", "application/pdf"],
      maxSizeBytes: 1024,
    });
    if (check.isFailure) return Result.fail(check.getError());
    return this.ok({
      documentId: "doc-1",
      originalName: input.fileName,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      storagePath: `t/${input.fileName}`,
    });
  }
}

class SampleController extends BaseController {
  testParseJson(req: Request) {
    return this.parseJsonBody<{ a: number }>(req);
  }
  testCreated<T>(data: T) {
    return this.created(data);
  }
  testHandleResult<T>(res: Result<T>) {
    return this.handleResult(res);
  }
  testExecute(fn: () => Promise<Response>) {
    return this.executeAction(fn, { requestId: "req-1" });
  }
}

class PrimitiveVO extends BaseValueObject<number> {
  static create(v: number) {
    return new PrimitiveVO(v);
  }
}

class ComplexVO extends BaseValueObject<{
  date: Date;
  items: number[];
  extra?: string;
}> {
  static create(v: { date: Date; items: number[]; extra?: string }) {
    return new ComplexVO(v);
  }
}

describe("Core Base & Response Helpers (Triple-A)", () => {
  it("validates Result invariants including invalid internal states", () => {
    // Arrange & Act & Assert
    const ResultCtor = Result as unknown as new (
      ok: boolean,
      err?: unknown,
      val?: unknown,
    ) => Result<unknown>;

    expect(() => new ResultCtor(true, new Error("err"), 1)).toThrow();
    expect(() => new ResultCtor(false, undefined, 1)).toThrow();
  });

  it("handles BaseValueObject equality for primitives, Dates, Arrays, and mismatched keys", () => {
    // Arrange
    const p1 = PrimitiveVO.create(10);
    const p2 = PrimitiveVO.create(10);
    const d1 = ComplexVO.create({
      date: new Date("2026-01-01T00:00:00Z"),
      items: [1, 2],
    });
    const d2 = ComplexVO.create({
      date: new Date("2026-01-01T00:00:00Z"),
      items: [1, 2],
    });
    const dDiffLen = ComplexVO.create({
      date: new Date("2026-01-01T00:00:00Z"),
      items: [1],
    });
    const dDiffDate = ComplexVO.create({
      date: new Date("2026-02-01T00:00:00Z"),
      items: [1, 2],
    });
    class RecordVO extends BaseValueObject<Record<string, unknown>> {
      static make(v: Record<string, unknown>) {
        return new RecordVO(v);
      }
    }
    const dExtraKey = RecordVO.make({ a: 1, b: 2 });
    const dMissingKey = RecordVO.make({ a: 1 });
    const dDiffKeyName = RecordVO.make({ a: 1, c: 2 });
    const dArrayVsObj = RecordVO.make({ a: [1, 2] });
    const dObjVsArray = RecordVO.make({ a: { 0: 1 } });

    // Act & Assert
    expect(p1.equals(p2)).toBe(true);
    expect(d1.equals(d2)).toBe(true);
    expect(d1.equals(dDiffLen)).toBe(false);
    expect(d1.equals(dDiffDate)).toBe(false);
    expect(dExtraKey.equals(dMissingKey)).toBe(false);
    expect(dExtraKey.equals(dDiffKeyName)).toBe(false);
    expect(dArrayVsObj.equals(dObjVsArray)).toBe(false);
  });

  it("handles BaseEntity properties, soft-delete state, and identity equality", () => {
    // Arrange
    const now = new Date();
    const e1 = SampleEntity.create({
      id: "1",
      title: "A",
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
    const e1Copy = SampleEntity.create({
      id: "1",
      title: "B",
      deletedAt: now,
      version: 3,
    });
    const other = OtherEntity.create({ id: "1" });

    // Assert
    expect(e1.id).toBe("1");
    expect(e1.createdAt).toBe(now);
    expect(e1.updatedAt).toBe(now);
    expect(e1.deletedAt).toBeNull();
    expect(e1.version).toBe(1);
    expect(e1.isDeleted()).toBe(false);

    expect(e1Copy.isDeleted()).toBe(true);
    expect(e1Copy.version).toBe(3);

    expect(e1.equals(e1)).toBe(true);
    expect(e1.equals(e1Copy)).toBe(true);
    expect(e1.equals(null)).toBe(false);
    expect(e1.equals(other as unknown as SampleEntity)).toBe(false);
  });

  it("handles BaseService, BaseUseCase, and BaseUploadUseCase positive and negative paths", async () => {
    // Arrange
    const service = new SampleService();
    const useCase = new SampleUseCase();
    const uploadUseCase = new SampleUploadUseCase();

    // Act & Assert: Service
    expect(service.makeOk("ok").getValue()).toBe("ok");
    expect(service.makeFail(new DomainError("no")).isFailure).toBe(true);
    expect((await service.runTryCatch(async () => 42)).getValue()).toBe(42);
    expect(
      (
        await service.runTryCatch(async () => {
          throw new Error("Boom");
        })
      ).isFailure,
    ).toBe(true);

    // Act & Assert: UseCase
    expect(useCase.wrapOk(5).getValue()).toBe(5);
    expect((await useCase.execute(3)).getValue()).toBe(6);
    expect((await useCase.execute(-1)).isFailure).toBe(true);
    expect((await useCase.execute(0)).isFailure).toBe(true);

    // Act & Assert: UploadUseCase (negative & positive)
    const emptyName = await uploadUseCase.execute({
      fileName: " ",
      mimeType: "image/png",
      sizeBytes: 100,
      buffer: new Uint8Array([1]),
      tenantId: "t1",
      uploadedBy: "u1",
    });
    expect(emptyName.isFailure).toBe(true);

    const emptySize = await uploadUseCase.execute({
      fileName: "a.png",
      mimeType: "image/png",
      sizeBytes: 0,
      buffer: new Uint8Array(),
      tenantId: "t1",
      uploadedBy: "u1",
    });
    expect(emptySize.isFailure).toBe(true);

    const tooLarge = await uploadUseCase.execute({
      fileName: "a.png",
      mimeType: "image/png",
      sizeBytes: 2048,
      buffer: new Uint8Array([1]),
      tenantId: "t1",
      uploadedBy: "u1",
    });
    expect(tooLarge.isFailure).toBe(true);

    const badMime = await uploadUseCase.execute({
      fileName: "a.exe",
      mimeType: "application/x-msdownload",
      sizeBytes: 100,
      buffer: new Uint8Array([1]),
      tenantId: "t1",
      uploadedBy: "u1",
    });
    expect(badMime.isFailure).toBe(true);

    const validUpload = await uploadUseCase.execute({
      fileName: "kwitansi.png",
      mimeType: "image/png",
      sizeBytes: 512,
      buffer: new Uint8Array([1, 2]),
      tenantId: "t1",
      uploadedBy: "u1",
    });
    expect(validUpload.isSuccess).toBe(true);
    expect(validUpload.getValue().originalName).toBe("kwitansi.png");
  });

  it("normalizes pagination, builds BaseApiResponseDTO, PatchDTO, and BaseController", async () => {
    // Arrange
    const ctrl = new SampleController();

    // Act & Assert: PaginationDTO
    expect(normalizePagination({ page: -2, limit: 500 })).toEqual({
      page: 1,
      limit: 100,
      offset: 0,
    });
    expect(
      normalizePagination({ page: Number.NaN, limit: Number.NaN }),
    ).toEqual({
      page: 1,
      limit: 20,
      offset: 0,
    });
    expect(normalizePagination({ page: 2, limit: -5 })).toEqual({
      page: 2,
      limit: 20,
      offset: 20,
    });
    expect(createPaginationMeta(1, 20, 0).totalPages).toBe(1);

    // Act & Assert: BaseApiResponseDTO & PatchDTOHelper
    const errDto = BaseApiResponseDTO.error("Err", undefined, undefined, {
      requestId: "r1",
    });
    expect(errDto.error.code).toBe("ERR_INTERNAL_SERVER");
    expect(errDto.meta?.requestId).toBe("r1");
    expect(
      buildPatchPayload({ name: "Masjid", address: undefined, active: false }),
    ).toEqual({ name: "Masjid", active: false });

    // Act & Assert: BaseController
    const validReq = new Request("http://localhost/test", {
      method: "POST",
      body: JSON.stringify({ a: 1 }),
    });
    expect(await ctrl.testParseJson(validReq)).toEqual({ a: 1 });

    const invalidReq = new Request("http://localhost/test", {
      method: "POST",
      body: "{bad",
    });
    await expect(ctrl.testParseJson(invalidReq)).rejects.toThrow();

    const createdRes = ctrl.testCreated({ id: "1" });
    expect(createdRes.status).toBe(201);

    const okRes = ctrl.testHandleResult(Result.ok("done"));
    expect(okRes.status).toBe(200);

    const failRes = ctrl.testHandleResult(Result.fail(new DomainError("fail")));
    expect(failRes.status).toBe(422);

    const execOk = await ctrl.testExecute(async () => ctrl.testCreated({}));
    expect(execOk.status).toBe(201);

    const execErr = await ctrl.testExecute(async () => {
      throw new DomainError("boom", {
        details: [{ field: "x", message: "y" }],
      });
    });
    expect(execErr.status).toBe(422);
  });

  it("validates requests via validationHelper", async () => {
    // Arrange
    const schema = z.object({ count: z.number().int().positive() });

    // Act & Assert
    expect(parseAndValidate(schema, { count: 3 }).isSuccess).toBe(true);
    expect(parseAndValidate(schema, { count: -1 }).isFailure).toBe(true);

    const goodReq = new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify({ count: 5 }),
    });
    expect((await parseRequestBody(goodReq, schema)).isSuccess).toBe(true);

    const badJsonReq = new Request("http://localhost", {
      method: "POST",
      body: "not-json",
    });
    expect((await parseRequestBody(badJsonReq, schema)).isFailure).toBe(true);
  });
});
