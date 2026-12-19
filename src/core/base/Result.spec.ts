import { describe, expect, it } from "vitest";
import { DomainError } from "@/core/errors/DomainError";
import { Result } from "./Result";

describe("Result", () => {
  it("creates a success result and exposes value", () => {
    const res = Result.ok({ amount: 50000 });

    expect(res.isSuccess).toBe(true);
    expect(res.isFailure).toBe(false);
    expect(res.getValue()).toEqual({ amount: 50000 });
    expect(() => res.getError()).toThrow();
  });

  it("creates a failure result and exposes error", () => {
    const err = new DomainError("Saldo tidak mencukupi", {
      code: "ERR_INSUFFICIENT_FUND",
    });
    const res = Result.fail<number>(err);

    expect(res.isSuccess).toBe(false);
    expect(res.isFailure).toBe(true);
    expect(res.getError()).toBe(err);
    expect(() => res.getValue()).toThrow();
  });

  it("maps and flatMaps values on success and short-circuits on failure", () => {
    const okResult = Result.ok(10000)
      .map((v) => v * 2)
      .flatMap((v) => Result.ok(`Rp ${v}`));

    expect(okResult.isSuccess).toBe(true);
    expect(okResult.getValue()).toBe("Rp 20000");

    const err = new DomainError("Gagal");
    const failResult = Result.fail<number>(err)
      .map((v) => v * 2)
      .flatMap((v) => Result.ok(`Rp ${v}`));

    expect(failResult.isFailure).toBe(true);
    expect(failResult.getError()).toBe(err);
  });

  it("combines multiple results and returns first failure", () => {
    const allOk = Result.combine([Result.ok(1), Result.ok("a")]);
    expect(allOk.isSuccess).toBe(true);

    const err = new DomainError("Invalid");
    const hasFailure = Result.combine([
      Result.ok(1),
      Result.fail(err),
      Result.ok(2),
    ]);
    expect(hasFailure.isFailure).toBe(true);
    expect(hasFailure.getError()).toBe(err);
  });
});
