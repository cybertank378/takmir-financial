import { describe, expect, it } from "vitest";
import { BaseValueObject } from "./BaseValueObject";

interface MoneyProps {
  amount: number;
  currency: string;
  meta?: { tags: string[] };
}

class MoneyVO extends BaseValueObject<MoneyProps> {
  static create(props: MoneyProps): MoneyVO {
    return new MoneyVO(props);
  }
}

class OtherVO extends BaseValueObject<MoneyProps> {
  static create(props: MoneyProps): OtherVO {
    return new OtherVO(props);
  }
}

describe("BaseValueObject", () => {
  it("freezes props deeply to enforce immutability", () => {
    const sourceMeta = { tags: ["infaq"] };
    const vo = MoneyVO.create({
      amount: 100000,
      currency: "IDR",
      meta: sourceMeta,
    });

    // Mutating original input object should not affect VO
    sourceMeta.tags.push("zakat");
    expect(vo.props.meta?.tags).toEqual(["infaq"]);

    // Direct mutation on frozen VO props must throw in strict mode
    expect(() => {
      (vo.props as { amount: number }).amount = 200000;
    }).toThrow();
    expect(() => {
      vo.props.meta?.tags.push("wakaf");
    }).toThrow();
  });

  it("checks structural equality and constructor identity", () => {
    const a = MoneyVO.create({
      amount: 50000,
      currency: "IDR",
      meta: { tags: ["jumat"] },
    });
    const b = MoneyVO.create({
      amount: 50000,
      currency: "IDR",
      meta: { tags: ["jumat"] },
    });
    const c = MoneyVO.create({
      amount: 75000,
      currency: "IDR",
      meta: { tags: ["jumat"] },
    });
    const d = OtherVO.create({
      amount: 50000,
      currency: "IDR",
      meta: { tags: ["jumat"] },
    });

    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
    expect(a.equals(d as unknown as MoneyVO)).toBe(false);
    expect(a.equals(null)).toBe(false);
    expect(a.equals(undefined)).toBe(false);
  });
});
