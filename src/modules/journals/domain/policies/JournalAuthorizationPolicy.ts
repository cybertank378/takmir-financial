import { Result } from "@/core/base/Result";
import { AppError } from "@/core/errors/AppError";
import { DomainError } from "@/core/errors/DomainError";
import type { AuthorizationContext } from "@/core/types/AuthorizationRule";
import type { JournalEntryEntity } from "@/modules/journals/domain/entities/JournalEntryEntity";

const READ_ROLES = new Set([
  "SUPER_ADMIN",
  "OWNER",
  "KETUA_DKM",
  "TREASURER",
  "BENDAHARA",
  "AUDITOR",
  "PENGAWAS",
  "STAFF",
  "PENGURUS_MASJID",
]);

const CREATE_AND_REVERSE_ROLES = new Set([
  "SUPER_ADMIN",
  "OWNER",
  "KETUA_DKM",
  "TREASURER",
  "BENDAHARA",
]);

const DRAFT_ONLY_ROLES = new Set(["STAFF", "PENGURUS_MASJID"]);

const OWNER_ONLY_ROLES = new Set(["SUPER_ADMIN", "OWNER", "KETUA_DKM"]);

const PERIOD_READ_ROLES = new Set([
  "SUPER_ADMIN",
  "OWNER",
  "KETUA_DKM",
  "TREASURER",
  "BENDAHARA",
  "AUDITOR",
  "PENGAWAS",
]);

function requireAuth(
  context: AuthorizationContext | null | undefined,
): Result<AuthorizationContext, AppError> {
  if (!context || !context.userId) {
    return Result.fail(
      new AppError("Autentikasi diperlukan", {
        code: "ERR_UNAUTHORIZED",
        statusCode: 401,
      }),
    );
  }
  return Result.ok(context);
}

export const JournalAuthorizationPolicy = {
  canRead(
    context: AuthorizationContext | null | undefined,
  ): Result<void, AppError> {
    const auth = requireAuth(context);
    if (auth.isFailure) return Result.fail(auth.getError());

    if (!READ_ROLES.has(auth.getValue().role)) {
      return Result.fail(
        new AppError("Anda tidak memiliki izin membaca data jurnal", {
          code: "ERR_FORBIDDEN",
          statusCode: 403,
        }),
      );
    }

    return Result.ok(undefined);
  },

  canCreate(
    context: AuthorizationContext | null | undefined,
    requestedStatus?: "DRAFT" | "POSTED",
  ): Result<void, AppError> {
    const auth = requireAuth(context);
    if (auth.isFailure) return Result.fail(auth.getError());

    const role = auth.getValue().role;
    if (CREATE_AND_REVERSE_ROLES.has(role)) {
      return Result.ok(undefined);
    }

    if (DRAFT_ONLY_ROLES.has(role)) {
      if (requestedStatus === "DRAFT") {
        return Result.ok(undefined);
      }
      return Result.fail(
        new AppError(
          "Staf DKM (STAFF) hanya diizinkan menyimpan catatan harian sebagai DRAFT. Posting langsung khusus Bendahara atau Ketua DKM.",
          { code: "ERR_FORBIDDEN_STAFF_DIRECT_POST", statusCode: 403 },
        ),
      );
    }

    return Result.fail(
      new AppError(
        "Hanya Ketua DKM (OWNER) atau Bendahara (TREASURER) yang dapat mencatat transaksi jurnal",
        { code: "ERR_FORBIDDEN_JOURNAL_CREATE", statusCode: 403 },
      ),
    );
  },

  canSubmitDraft(
    context: AuthorizationContext | null | undefined,
  ): Result<void, AppError> {
    const auth = requireAuth(context);
    if (auth.isFailure) return Result.fail(auth.getError());

    if (!CREATE_AND_REVERSE_ROLES.has(auth.getValue().role)) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) atau Bendahara (TREASURER) yang dapat mengajukan/memposting draft jurnal",
          { code: "ERR_FORBIDDEN_JOURNAL_SUBMIT", statusCode: 403 },
        ),
      );
    }

    return Result.ok(undefined);
  },

  canReject(
    context: AuthorizationContext | null | undefined,
  ): Result<void, AppError> {
    const auth = requireAuth(context);
    if (auth.isFailure) return Result.fail(auth.getError());

    if (!OWNER_ONLY_ROLES.has(auth.getValue().role)) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) yang dapat menolak pengajuan jurnal pengeluaran",
          { code: "ERR_FORBIDDEN_JOURNAL_REJECT", statusCode: 403 },
        ),
      );
    }

    return Result.ok(undefined);
  },

  canListPeriods(
    context: AuthorizationContext | null | undefined,
  ): Result<void, AppError> {
    const auth = requireAuth(context);
    if (auth.isFailure) return Result.fail(auth.getError());

    if (!PERIOD_READ_ROLES.has(auth.getValue().role)) {
      return Result.fail(
        new AppError("Anda tidak memiliki izin melihat riwayat tutup buku", {
          code: "ERR_FORBIDDEN_PERIOD_LIST",
          statusCode: 403,
        }),
      );
    }

    return Result.ok(undefined);
  },

  canApprove(
    context: AuthorizationContext | null | undefined,
  ): Result<void, AppError> {
    const auth = requireAuth(context);
    if (auth.isFailure) return Result.fail(auth.getError());

    if (!OWNER_ONLY_ROLES.has(auth.getValue().role)) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) yang dapat menyetujui jurnal pengeluaran",
          { code: "ERR_FORBIDDEN_JOURNAL_APPROVE", statusCode: 403 },
        ),
      );
    }

    return Result.ok(undefined);
  },

  canClosePeriod(
    context: AuthorizationContext | null | undefined,
  ): Result<void, AppError> {
    const auth = requireAuth(context);
    if (auth.isFailure) return Result.fail(auth.getError());

    if (!OWNER_ONLY_ROLES.has(auth.getValue().role)) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) yang dapat menutup periode buku",
          { code: "ERR_FORBIDDEN_PERIOD_CLOSE", statusCode: 403 },
        ),
      );
    }

    return Result.ok(undefined);
  },

  canReverse(
    context: AuthorizationContext | null | undefined,
    entry: JournalEntryEntity,
  ): Result<void, AppError> {
    const auth = requireAuth(context);
    if (auth.isFailure) return Result.fail(auth.getError());

    if (!CREATE_AND_REVERSE_ROLES.has(auth.getValue().role)) {
      return Result.fail(
        new AppError(
          "Hanya Ketua DKM (OWNER) atau Bendahara (TREASURER) yang dapat melakukan reversal jurnal",
          { code: "ERR_FORBIDDEN_JOURNAL_REVERSE", statusCode: 403 },
        ),
      );
    }

    if (!entry.isPosted()) {
      return Result.fail(
        new DomainError(
          "Hanya jurnal berstatus POSTED yang dapat dibuatkan jurnal pembalik (reversal)",
          { code: "ERR_JOURNAL_NOT_POSTED" },
        ),
      );
    }

    if (entry.isReversed()) {
      return Result.fail(
        new DomainError("Jurnal ini sudah pernah di-reverse sebelumnya", {
          code: "ERR_JOURNAL_ALREADY_REVERSED",
        }),
      );
    }

    return Result.ok(undefined);
  },

  canDelete(
    context: AuthorizationContext | null | undefined,
    entry: JournalEntryEntity,
  ): Result<void, AppError> {
    const auth = requireAuth(context);
    if (auth.isFailure) return Result.fail(auth.getError());

    if (entry.isPosted()) {
      return Result.fail(
        new DomainError(
          "DILARANG menghapus jurnal berstatus POSTED. Gunakan aksi Reversal (Jurnal Pembalik).",
          { code: "ERR_POSTED_JOURNAL_IMMUTABLE" },
        ),
      );
    }

    if (!CREATE_AND_REVERSE_ROLES.has(auth.getValue().role)) {
      return Result.fail(
        new AppError("Anda tidak memiliki izin menghapus draft jurnal", {
          code: "ERR_FORBIDDEN",
          statusCode: 403,
        }),
      );
    }

    return Result.ok(undefined);
  },
};
