import type { AppError } from "@/core/errors/AppError";
import { toAppError } from "@/core/errors/errorUtils";
import { Result } from "./Result";

export abstract class BaseUseCase<TInput, TOutput> {
  public abstract execute(input: TInput): Promise<Result<TOutput, AppError>>;

  protected ok<T = TOutput>(value: T): Result<T, AppError> {
    return Result.ok<T, AppError>(value);
  }

  protected fail<T = TOutput>(error: AppError): Result<T, AppError> {
    return Result.fail<T, AppError>(error);
  }

  protected async tryCatch<T>(
    operation: () => Promise<T>,
    fallbackMessage?: string,
  ): Promise<Result<T, AppError>> {
    try {
      const value = await operation();
      return Result.ok<T, AppError>(value);
    } catch (error) {
      return Result.fail<T, AppError>(toAppError(error, fallbackMessage));
    }
  }
}
