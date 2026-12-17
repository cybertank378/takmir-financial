import { AppError } from "./AppError";

export interface ValidationIssue {
  field: string;
  message: string;
  code?: string;
}

export class ValidationError extends AppError {
  public readonly issues: ValidationIssue[];

  constructor(
    message = "Validasi data gagal",
    issues: ValidationIssue[] = [],
    code = "ERR_VALIDATION",
  ) {
    super(message, {
      code,
      statusCode: 400,
      details: issues,
    });
    this.issues = issues;
  }
}
