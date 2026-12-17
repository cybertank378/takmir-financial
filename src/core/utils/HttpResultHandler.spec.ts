import { describe, expect, it } from "vitest";
import { Result } from "@/core/base/Result";
import { ApiError } from "@/core/errors/ApiError";
import { DomainError } from "@/core/errors/DomainError";
import { OptimisticLockError } from "@/core/errors/OptimisticLockError";
import { ValidationError } from "@/core/errors/ValidationError";
import { runWithContext } from "@/libs/requestContext";
import { HttpResultHandler } from "./HttpResultHandler";

describe("HttpResultHandler", () => {
  it("maps Result.ok to 200 JSON response with BaseApiResponseDTO envelope and requestId", async () => {
    const response = runWithContext({ requestId: "req_test_123" }, () =>
      HttpResultHandler.fromResult(Result.ok({ total: 150000 }), {
        message: "Berhasil",
      }),
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({
      success: true,
      message: "Berhasil",
      data: { total: 150000 },
      meta: { requestId: "req_test_123" },
    });
  });

  it("maps ValidationError -> 400, DomainError -> 422, OptimisticLockError -> 409, ApiError -> upstream status", async () => {
    const valRes = HttpResultHandler.fromResult(
      Result.fail(
        new ValidationError("Input salah", [
          { field: "amount", message: "Wajib > 0" },
        ]),
      ),
    );
    expect(valRes.status).toBe(400);
    const valBody = await valRes.json();
    expect(valBody.success).toBe(false);
    expect(valBody.error.code).toBe("ERR_VALIDATION");
    expect(valBody.error.details).toEqual([
      { field: "amount", message: "Wajib > 0" },
    ]);

    const domRes = HttpResultHandler.fromResult(
      Result.fail(
        new DomainError("Saldo tidak cukup", { code: "ERR_INSUFFICIENT" }),
      ),
    );
    expect(domRes.status).toBe(422);

    const lockRes = HttpResultHandler.fromResult(
      Result.fail(new OptimisticLockError()),
    );
    expect(lockRes.status).toBe(409);

    const apiRes = HttpResultHandler.fromResult(
      Result.fail(new ApiError("Gateway timeout", { statusCode: 504 })),
    );
    expect(apiRes.status).toBe(504);
  });
});
