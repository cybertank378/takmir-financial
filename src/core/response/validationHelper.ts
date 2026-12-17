import type { z } from "zod";
import { Result } from "@/core/base/Result";
import { handleZodError } from "@/core/errors/handleZodError";
import { ValidationError } from "@/core/errors/ValidationError";

export function parseAndValidate<T>(
  schema: z.ZodType<T>,
  data: unknown,
  message?: string,
): Result<T, ValidationError> {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return Result.fail<T, ValidationError>(
      handleZodError(parsed.error, message),
    );
  }
  return Result.ok<T, ValidationError>(parsed.data);
}

export async function parseRequestBody<T>(
  req: Request,
  schema: z.ZodType<T>,
  message?: string,
): Promise<Result<T, ValidationError>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Result.fail<T, ValidationError>(
      new ValidationError("Body JSON tidak valid", [
        { field: "body", message: "Request body harus berupa JSON yang valid" },
      ]),
    );
  }

  return parseAndValidate(schema, body, message);
}
