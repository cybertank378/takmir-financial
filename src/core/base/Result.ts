import type { AppError } from "@/core/errors/AppError";

export class Result<T, E = AppError> {
  public readonly isSuccess: boolean;
  public readonly isFailure: boolean;
  private readonly value?: T;
  private readonly error?: E;

  private constructor(isSuccess: boolean, error?: E, value?: T) {
    if (isSuccess && error !== undefined) {
      throw new Error(
        "InvalidOperation: A result cannot be successful and contain an error.",
      );
    }
    if (!isSuccess && error === undefined) {
      throw new Error(
        "InvalidOperation: A failing result needs to contain an error.",
      );
    }

    this.isSuccess = isSuccess;
    this.isFailure = !isSuccess;
    this.error = error;
    this.value = value;

    Object.freeze(this);
  }

  public static ok<T, E = AppError>(value: T): Result<T, E> {
    return new Result<T, E>(true, undefined, value);
  }

  public static fail<T = never, E = AppError>(error: E): Result<T, E> {
    return new Result<T, E>(false, error);
  }

  public getValue(): T {
    if (!this.isSuccess) {
      throw new Error(
        "Cannot get the value of an error result. Use getError() instead.",
      );
    }
    return this.value as T;
  }

  public getError(): E {
    if (this.isSuccess) {
      throw new Error(
        "Cannot get the error of a successful result. Use getValue() instead.",
      );
    }
    return this.error as E;
  }

  public map<U>(fn: (value: T) => U): Result<U, E> {
    if (this.isFailure) {
      return Result.fail<U, E>(this.getError());
    }
    return Result.ok<U, E>(fn(this.getValue()));
  }

  public flatMap<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    if (this.isFailure) {
      return Result.fail<U, E>(this.getError());
    }
    return fn(this.getValue());
  }

  public static combine<E = AppError>(
    results: ReadonlyArray<Result<unknown, E>>,
  ): Result<void, E> {
    for (const result of results) {
      if (result.isFailure) {
        return Result.fail<void, E>(result.getError());
      }
    }
    return Result.ok<void, E>(undefined);
  }
}
