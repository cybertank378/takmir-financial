import { BaseUseCase } from "@/core/base/BaseUseCase";
import { Result } from "@/core/base/Result";
import type { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type {
  CreateJournalRequestDTO,
  JournalLineInputDTO,
} from "@/modules/journals/domain/dto/JournalRequestDTO";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import { JournalLineEntity } from "@/modules/journals/domain/entities/JournalLineEntity";
import type { IJournalRepository } from "@/modules/journals/domain/interfaces/IJournalRepository";
import { JournalMapper } from "@/modules/journals/domain/mappers/JournalMapper";
import { JournalAuthorizationPolicy } from "@/modules/journals/domain/policies/JournalAuthorizationPolicy";
import { JournalBalanceValidator } from "@/modules/journals/domain/validators/JournalBalanceValidator";
import { Money } from "@/modules/journals/domain/value-objects/Money";

export interface CreateJournalInput {
  context: AuthorizationContext | null | undefined;
  dto: CreateJournalRequestDTO;
  idempotencyKey?: string;
}

function buildDoubleEntryLines(
  dto: CreateJournalRequestDTO,
): Result<JournalLineInputDTO[], AppError> {
  if (dto.lines && dto.lines.length > 0) {
    return Result.ok([...dto.lines]);
  }

  if (
    dto.amount === undefined ||
    !dto.fundId ||
    !dto.cashAccountId ||
    !dto.counterAccountId
  ) {
    return Result.fail(
      new DomainError(
        "Nominal, dana, akun kas/bank, dan akun lawan wajib diisi untuk membentuk pasangan double-entry",
        { code: "ERR_INCOMPLETE_JOURNAL_INPUT" },
      ),
    );
  }

  const amountRes = Money.create(dto.amount);
  if (amountRes.isFailure) {
    return Result.fail(amountRes.getError());
  }

  const amount = amountRes.getValue().amount;
  if (amount <= 0) {
    return Result.fail(
      new DomainError("Nominal transaksi harus lebih dari Rp 0", {
        code: "ERR_ZERO_AMOUNT",
      }),
    );
  }

  if (dto.transactionType === "INCOME") {
    return Result.ok([
      {
        accountId: dto.cashAccountId,
        fundId: dto.fundId,
        debit: amount,
        credit: 0,
        memo: dto.description,
      },
      {
        accountId: dto.counterAccountId,
        fundId: dto.fundId,
        debit: 0,
        credit: amount,
        memo: dto.description,
      },
    ]);
  }

  if (dto.transactionType === "EXPENSE") {
    return Result.ok([
      {
        accountId: dto.counterAccountId,
        fundId: dto.fundId,
        debit: amount,
        credit: 0,
        memo: dto.description,
      },
      {
        accountId: dto.cashAccountId,
        fundId: dto.fundId,
        debit: 0,
        credit: amount,
        memo: dto.description,
      },
    ]);
  }

  // TRANSFER: Debit target cash/bank account, Credit source cash/bank account
  if (dto.cashAccountId === dto.counterAccountId) {
    return Result.fail(
      new DomainError(
        "Akun asal dan akun tujuan pindah buku tidak boleh sama",
        {
          code: "ERR_SAME_TRANSFER_ACCOUNT",
        },
      ),
    );
  }

  return Result.ok([
    {
      accountId: dto.counterAccountId,
      fundId: dto.targetFundId ?? dto.fundId,
      debit: amount,
      credit: 0,
      memo: dto.description,
    },
    {
      accountId: dto.cashAccountId,
      fundId: dto.fundId,
      debit: 0,
      credit: amount,
      memo: dto.description,
    },
  ]);
}

export class CreateJournalUseCase extends BaseUseCase<
  CreateJournalInput,
  JournalEntryResponseDTO
> {
  constructor(private readonly journalRepository: IJournalRepository) {
    super();
  }

  public async execute(
    input: CreateJournalInput,
  ): Promise<Result<JournalEntryResponseDTO, AppError>> {
    const authCheck = JournalAuthorizationPolicy.canCreate(
      input.context,
      input.dto.status,
    );
    if (authCheck.isFailure) {
      return Result.fail(authCheck.getError());
    }

    const linesInputRes = buildDoubleEntryLines(input.dto);
    if (linesInputRes.isFailure) {
      return Result.fail(linesInputRes.getError());
    }

    const lineInputs = linesInputRes.getValue();
    const domainLines: JournalLineEntity[] = [];

    for (const [index, line] of lineInputs.entries()) {
      const debitRes = Money.create(line.debit);
      if (debitRes.isFailure) {
        return Result.fail(debitRes.getError());
      }
      const creditRes = Money.create(line.credit);
      if (creditRes.isFailure) {
        return Result.fail(creditRes.getError());
      }

      domainLines.push(
        JournalLineEntity.create({
          id: `draft-line-${index}`,
          accountId: line.accountId,
          fundId: line.fundId,
          debit: debitRes.getValue(),
          credit: creditRes.getValue(),
          memo: line.memo ?? null,
        }),
      );
    }

    const balanceCheck = JournalBalanceValidator.validate(domainLines);
    if (balanceCheck.isFailure) {
      return Result.fail(balanceCheck.getError());
    }

    const createdRes = await this.journalRepository.create(
      {
        transactionDate: input.dto.transactionDate,
        description: input.dto.description.trim(),
        sourceType: input.dto.transactionType,
        status: input.dto.status,
        receiptDocumentId: input.dto.receiptDocumentId ?? null,
        lines: lineInputs,
      },
      input.idempotencyKey,
    );

    if (createdRes.isFailure) {
      return Result.fail(createdRes.getError());
    }

    return Result.ok(JournalMapper.toResponseDTO(createdRes.getValue()));
  }
}
