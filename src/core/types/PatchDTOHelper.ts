export type PatchDTO<T> = Partial<
  Omit<T, "id" | "createdAt" | "updatedAt" | "deletedAt">
> & {
  version?: number;
};

export function buildPatchPayload<T extends Record<string, unknown>>(
  input: Partial<T>,
): Partial<T> {
  const payload: Partial<T> = {};

  for (const key of Object.keys(input) as Array<keyof T>) {
    const value = input[key];
    if (value !== undefined) {
      payload[key] = value;
    }
  }

  return payload;
}
