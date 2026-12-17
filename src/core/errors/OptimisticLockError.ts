import { AppError } from "./AppError";

export class OptimisticLockError extends AppError {
  constructor(
    message = "Data telah diubah oleh pengguna lain. Muat ulang dan coba lagi.",
    details?: unknown,
  ) {
    super(message, {
      code: "ERR_OPTIMISTIC_LOCK",
      statusCode: 409,
      details,
    });
  }
}
