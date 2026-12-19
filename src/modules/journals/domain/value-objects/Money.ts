import { BaseValueObject } from "@/core/base/BaseValueObject";
import { Result } from "@/core/base/Result";
import { DomainError } from "@/core/errors/DomainError";

interface MoneyProps {
  amount: number;
}

export class Money extends BaseValueObject<MoneyProps> {
  private constructor(props: MoneyProps) {
    super(props);
  }

  public get amount(): number {
    return this.props.amount;
  }

  public static create(amount: number): Result<Money, DomainError> {
    if (!Number.isSafeInteger(amount)) {
      return Result.fail(
        new DomainError(
          "Nominal Rupiah wajib berupa bilangan bulat (integer), desimal/float tidak diperbolehkan",
          { code: "ERR_INVALID_MONEY_INTEGER" },
        ),
      );
    }

    if (amount < 0) {
      return Result.fail(
        new DomainError("Nominal Rupiah tidak boleh bernilai negatif", {
          code: "ERR_NEGATIVE_MONEY",
        }),
      );
    }

    return Result.ok(new Money({ amount }));
  }

  public static zero(): Money {
    return new Money({ amount: 0 });
  }

  public add(other: Money): Money {
    return new Money({ amount: this.amount + other.amount });
  }

  public subtract(other: Money): Result<Money, DomainError> {
    if (other.amount > this.amount) {
      return Result.fail(
        new DomainError("Hasil pengurangan nominal tidak boleh negatif", {
          code: "ERR_INSUFFICIENT_MONEY",
        }),
      );
    }

    return Result.ok(new Money({ amount: this.amount - other.amount }));
  }

  public formatRupiah(): string {
    return `Rp ${new Intl.NumberFormat("id-ID").format(this.amount)}`;
  }
}
