import type { ReactNode } from "react";
import type { SelectOption } from "@/shared-ui/components/SelectField";

export function renderSelectOptions(
  options: readonly SelectOption[],
  placeholder?: string,
): ReactNode {
  return (
    <>
      {placeholder ? (
        <option value="" disabled>
          {placeholder}
        </option>
      ) : null}
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </>
  );
}
