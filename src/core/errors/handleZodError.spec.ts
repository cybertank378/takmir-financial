import { describe, expect, it } from "vitest";
import { z } from "zod";
import { handleZodError } from "./handleZodError";
import { ValidationError } from "./ValidationError";

describe("handleZodError", () => {
  it("converts ZodError issues into structured ValidationError", () => {
    const schema = z.object({
      title: z.string().min(3, "Judul minimal 3 karakter"),
      lines: z.array(
        z.object({
          amount: z.number().int().positive("Nominal harus positif"),
        }),
      ),
    });

    const parsed = schema.safeParse({
      title: "ab",
      lines: [{ amount: -100 }],
    });

    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const validationError = handleZodError(parsed.error);

    expect(validationError).toBeInstanceOf(ValidationError);
    expect(validationError.statusCode).toBe(400);
    expect(validationError.code).toBe("ERR_VALIDATION");
    expect(validationError.issues).toEqual([
      expect.objectContaining({
        field: "title",
        message: "Judul minimal 3 karakter",
      }),
      expect.objectContaining({
        field: "lines.0.amount",
        message: "Nominal harus positif",
      }),
    ]);
  });

  it("uses 'root' when ZodError issue path is empty", () => {
    const schema = z.string().min(5, "Minimal 5 karakter");
    const parsed = schema.safeParse("abc");

    expect(parsed.success).toBe(false);
    if (parsed.success) return;

    const validationError = handleZodError(parsed.error, "Input salah");
    expect(validationError.message).toBe("Input salah");
    expect(validationError.issues[0]?.field).toBe("root");
  });
});
