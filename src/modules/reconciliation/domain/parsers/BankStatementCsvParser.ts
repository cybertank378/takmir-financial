import { Result } from "@/core/base/Result";
import { Money } from "@/core/domain/Money";
import { DomainError } from "@/core/errors/DomainError";
import type { ParsedBankStatementRowDTO } from "@/modules/reconciliation/domain/dto/ReconciliationRequestDTO";

const DATE_HEADER_ALIASES = new Set([
  "date",
  "tanggal",
  "tgl",
  "transaction_date",
  "transactiondate",
]);
const DESCRIPTION_HEADER_ALIASES = new Set([
  "description",
  "deskripsi",
  "keterangan",
  "uraian",
  "memo",
]);
const AMOUNT_HEADER_ALIASES = new Set([
  "amount",
  "nominal",
  "jumlah",
  "nilai",
  "credit",
  "kredit",
]);
const REFERENCE_HEADER_ALIASES = new Set([
  "reference",
  "referensi",
  "ref",
  "reference_code",
  "referencecode",
  "no_ref",
]);

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const DMY_DATE_REGEX = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function csvError(message: string): DomainError {
  return new DomainError(message, { code: "ERR_INVALID_BANK_CSV" });
}

function splitCsvLine(
  line: string,
  delimiter: "," | ";",
): Result<string[], DomainError> {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        const next = line[i + 1];
        if (next === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
      continue;
    }

    if (char === '"') {
      if (current.trim().length > 0) {
        return Result.fail(csvError("Format tanda kutip CSV tidak valid"));
      }
      inQuotes = true;
      continue;
    }

    if (char === delimiter) {
      fields.push(current.trim());
      current = "";
      continue;
    }

    current += char;
  }

  if (inQuotes) {
    return Result.fail(csvError("Tanda kutip CSV tidak tertutup dengan benar"));
  }

  fields.push(current.trim());
  return Result.ok(fields);
}

function normalizeDate(raw: string): Result<string, DomainError> {
  const trimmed = raw.trim();
  if (ISO_DATE_REGEX.test(trimmed)) {
    const [year, month, day] = trimmed.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    ) {
      return Result.ok(trimmed);
    }
  }

  const dmyMatch = DMY_DATE_REGEX.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    ) {
      const mm = String(month).padStart(2, "0");
      const dd = String(day).padStart(2, "0");
      return Result.ok(`${year}-${mm}-${dd}`);
    }
  }

  return Result.fail(
    csvError(
      `Format tanggal tidak valid: "${raw}" (gunakan YYYY-MM-DD atau DD/MM/YYYY)`,
    ),
  );
}

function parseRupiahInteger(raw: string): Result<Money, DomainError> {
  let cleaned = raw
    .trim()
    .replace(/^Rp\.?\s*/i, "")
    .replace(/\s+/g, "");

  if (cleaned.length === 0) {
    return Result.fail(csvError("Nominal transaksi kosong"));
  }

  if (cleaned.startsWith("-")) {
    return Result.fail(csvError(`Nominal tidak boleh negatif: "${raw}"`));
  }

  if (/^\d{1,3}(\.\d{3})+(,00)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/,00$/, "").replace(/\./g, "");
  } else if (/^\d{1,3}(,\d{3})+(\.00)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/\.00$/, "").replace(/,/g, "");
  } else if (/^\d+[.,]00$/.test(cleaned)) {
    cleaned = cleaned.replace(/[.,]00$/, "");
  }

  if (!/^\d+$/.test(cleaned)) {
    return Result.fail(
      csvError(
        `Nominal harus berupa bilangan bulat Rupiah tanpa desimal: "${raw}"`,
      ),
    );
  }

  const amount = Number(cleaned);
  if (amount <= 0) {
    return Result.fail(
      csvError(`Nominal transaksi harus lebih dari 0: "${raw}"`),
    );
  }

  const moneyResult = Money.create(amount);
  if (moneyResult.isFailure) {
    return Result.fail(csvError(moneyResult.getError().message));
  }

  return Result.ok(moneyResult.getValue());
}

export const BankStatementCsvParser = {
  parse(
    csvContent: string,
  ): Result<readonly ParsedBankStatementRowDTO[], DomainError> {
    const withoutBom = csvContent.replace(/^\uFEFF/, "");
    const rawLines = withoutBom
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (rawLines.length < 2) {
      return Result.fail(
        csvError(
          "File CSV mutasi bank kosong atau tidak memiliki baris transaksi",
        ),
      );
    }

    const headerLine = rawLines[0];
    const delimiter: "," | ";" =
      headerLine.split(";").length > headerLine.split(",").length ? ";" : ",";

    const headerResult = splitCsvLine(headerLine, delimiter);
    if (headerResult.isFailure) {
      return Result.fail(headerResult.getError());
    }

    const normalizedHeaders = headerResult
      .getValue()
      .map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));

    const dateIdx = normalizedHeaders.findIndex((h) =>
      DATE_HEADER_ALIASES.has(h),
    );
    const descIdx = normalizedHeaders.findIndex((h) =>
      DESCRIPTION_HEADER_ALIASES.has(h),
    );
    const amountIdx = normalizedHeaders.findIndex((h) =>
      AMOUNT_HEADER_ALIASES.has(h),
    );
    const refIdx = normalizedHeaders.findIndex((h) =>
      REFERENCE_HEADER_ALIASES.has(h),
    );

    if (dateIdx === -1 || descIdx === -1 || amountIdx === -1) {
      return Result.fail(
        csvError(
          "Header CSV wajib memuat kolom tanggal (date/tanggal), deskripsi (description/keterangan), dan nominal (amount/nominal)",
        ),
      );
    }

    const expectedColumns = normalizedHeaders.length;
    const rows: ParsedBankStatementRowDTO[] = [];

    for (let i = 1; i < rawLines.length; i += 1) {
      const lineNo = i + 1;
      const fieldsResult = splitCsvLine(rawLines[i], delimiter);
      if (fieldsResult.isFailure) {
        return Result.fail(
          csvError(`Baris ${lineNo}: ${fieldsResult.getError().message}`),
        );
      }

      const fields = fieldsResult.getValue();
      if (fields.length !== expectedColumns) {
        return Result.fail(
          csvError(
            `Baris ${lineNo}: jumlah kolom tidak sesuai (${fields.length} ditemukan, ${expectedColumns} diharapkan)`,
          ),
        );
      }

      const dateRes = normalizeDate(fields[dateIdx] ?? "");
      if (dateRes.isFailure) {
        return Result.fail(
          csvError(`Baris ${lineNo}: ${dateRes.getError().message}`),
        );
      }

      const description = (fields[descIdx] ?? "").trim();
      if (description.length === 0) {
        return Result.fail(
          csvError(`Baris ${lineNo}: deskripsi transaksi tidak boleh kosong`),
        );
      }

      const amountRes = parseRupiahInteger(fields[amountIdx] ?? "");
      if (amountRes.isFailure) {
        return Result.fail(
          csvError(`Baris ${lineNo}: ${amountRes.getError().message}`),
        );
      }

      const refValue =
        refIdx !== -1 && (fields[refIdx] ?? "").trim().length > 0
          ? fields[refIdx].trim()
          : null;

      rows.push({
        transactionDate: dateRes.getValue(),
        amount: amountRes.getValue().amount,
        description,
        referenceCode: refValue,
      });
    }

    return Result.ok(rows);
  },
};
