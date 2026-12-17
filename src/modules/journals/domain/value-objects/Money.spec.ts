import { describe, expect, it } from "vitest";
import { Money } from "./Money";

describe("Money Value Object (Triple-A)", () => {
  it("creates valid integer Rupiah, supports add/subtract/zero/equals/formatRupiah (positive)", () => {
    // Arrange
    const m1 = Money.create(1_500_000).getValue();
    const m2 = Money.create(500_000).getValue();
    const m3 = Money.create(1_500_000).getValue();
    const zero = Money.zero();

    // Act
    const sum = m1.add(m2);
    const diff = m1.subtract(m2);

    // Assert
    expect(zero.amount).toBe(0);
    expect(zero.formatRupiah()).toBe("Rp 0");
    expect(m1.equals(m3)).toBe(true);
    expect(m1.equals(m2)).toBe(false);
    expect(sum.amount).toBe(2_000_000);
    expect(sum.formatRupiah()).toBe("Rp 2.000.000");
    expect(diff.isSuccess).toBe(true);
    expect(diff.getValue().amount).toBe(1_000_000);
  });

  it("rejects float, negative, NaN, Infinity, safe-integer overflow, and negative subtraction (negative)", () => {
    // Arrange
    const m1 = Money.create(100_000).getValue();
    const m2 = Money.create(200_000).getValue();

    // Act
    const floatRes = Money.create(1500.75);
    const negRes = Money.create(-5000);
    const nanRes = Money.create(Number.NaN);
    const infRes = Money.create(Number.POSITIVE_INFINITY);
    const overflowRes = Money.create(Number.MAX_SAFE_INTEGER + 1);
    const subRes = m1.subtract(m2);

    // Assert
    expect(floatRes.isFailure).toBe(true);
    expect(floatRes.getError().code).toBe("ERR_INVALID_MONEY_INTEGER");
    expect(negRes.isFailure).toBe(true);
    expect(negRes.getError().code).toBe("ERR_NEGATIVE_MONEY");
    expect(nanRes.isFailure).toBe(true);
    expect(nanRes.getError().code).toBe("ERR_INVALID_MONEY_INTEGER");
    expect(infRes.isFailure).toBe(true);
    expect(infRes.getError().code).toBe("ERR_INVALID_MONEY_INTEGER");
    expect(overflowRes.isFailure).toBe(true);
    expect(overflowRes.getError().code).toBe("ERR_INVALID_MONEY_INTEGER");
    expect(subRes.isFailure).toBe(true);
    expect(subRes.getError().code).toBe("ERR_INSUFFICIENT_MONEY");
  });
});
