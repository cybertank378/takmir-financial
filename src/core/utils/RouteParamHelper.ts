import { Result } from "@/core/base/Result";
import { ValidationError } from "@/core/errors/ValidationError";

// Mendukung seluruh versi UUID RFC 9562 (v1-v8, termasuk UUIDv4 & UUIDv7 dari backend Golang)
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const RouteParamHelper = {
  getRequiredParam(
    params: Record<string, string | string[] | undefined>,
    key: string,
  ): Result<string, ValidationError> {
    const raw = params[key];
    const value = Array.isArray(raw) ? raw[0] : raw;

    if (!value || value.trim().length === 0) {
      return Result.fail(
        new ValidationError(`Parameter '${key}' wajib diisi`, [
          { field: key, message: `Parameter '${key}' tidak boleh kosong` },
        ]),
      );
    }

    return Result.ok(value.trim());
  },

  getUuidParam(
    params: Record<string, string | string[] | undefined>,
    key = "id",
  ): Result<string, ValidationError> {
    const required = RouteParamHelper.getRequiredParam(params, key);
    if (required.isFailure) {
      return required;
    }

    const value = required.getValue();
    if (!UUID_REGEX.test(value)) {
      return Result.fail(
        new ValidationError(`Parameter '${key}' harus berupa UUID yang valid`, [
          { field: key, message: `Format UUID untuk '${key}' tidak valid` },
        ]),
      );
    }

    return Result.ok(value);
  },
};
