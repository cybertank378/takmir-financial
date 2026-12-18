const FORBIDDEN_PUBLIC_KEYS = new Set([
  "email",
  "phone",
  "phoneNumber",
  "password",
  "passwordHash",
  "token",
  "accessToken",
  "refreshToken",
  "sessionToken",
  "secret",
  "userId",
  "uploadedBy",
  "createdBy",
  "approvedBy",
  "treasurerName",
  "treasurerEmail",
  "treasurerPhone",
  "ownerEmail",
  "ownerPhone",
  "ipAddress",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * Strips any sensitive PII or credential keys recursively before emitting data to public endpoints.
 */
export const PublicFieldSanitizer = {
  sanitize<T>(input: T): T {
    if (Array.isArray(input)) {
      return input.map((item) => PublicFieldSanitizer.sanitize(item)) as T;
    }

    if (isPlainObject(input)) {
      const cleaned: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(input)) {
        if (FORBIDDEN_PUBLIC_KEYS.has(key)) {
          continue;
        }
        cleaned[key] = PublicFieldSanitizer.sanitize(value);
      }
      return cleaned as T;
    }

    return input;
  },
};
