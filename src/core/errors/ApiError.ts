import { AppError } from "./AppError";

export class ApiError extends AppError {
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
      code: options?.code ?? "ERR_API_GATEWAY",
      statusCode: options?.statusCode ?? 502,
      details: options?.details,
      cause: options?.cause,
    });
  }
}
