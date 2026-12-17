import { AppError } from "./AppError";

export class DomainError extends AppError {
  constructor(
    message: string,
    options?: {
      code?: string;
      statusCode?: number;
      details?: unknown;
      cause?: unknown;
    },
  ) {
    super(message, {
      code: options?.code ?? "ERR_DOMAIN_RULE",
      statusCode: options?.statusCode ?? 422,
      details: options?.details,
      cause: options?.cause,
    });
  }
}
