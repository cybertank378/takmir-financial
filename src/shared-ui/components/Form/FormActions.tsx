"use client";

import clsx from "clsx";
import type { ReactNode } from "react";

export interface FormActionsProps {
  readonly children: ReactNode;
  readonly align?: "left" | "right" | "between";
  readonly className?: string;
}

const ALIGN_CLASSES: Record<NonNullable<FormActionsProps["align"]>, string> = {
  left: "justify-start",
  right: "justify-end",
  between: "justify-between",
};

export function FormActions({
  children,
  align = "right",
  className,
}: FormActionsProps) {
  return (
    <div
      className={clsx(
        "flex flex-wrap items-center gap-3 border-t border-[var(--color-border)] pt-4",
        ALIGN_CLASSES[align],
        className,
      )}
    >
      {children}
    </div>
  );
}

export default FormActions;
