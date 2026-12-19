import type { ZodError } from "zod";
import { ValidationError, type ValidationIssue } from "./ValidationError";

export function handleZodError(
  error: ZodError,
  message = "Validasi input gagal",
): ValidationError {
  const issues: ValidationIssue[] = error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : "root",
    message: issue.message,
    code: issue.code,
  }));

  return new ValidationError(message, issues);
}
