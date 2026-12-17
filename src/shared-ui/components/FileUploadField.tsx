"use client";

import clsx from "clsx";
import { Upload, X } from "lucide-react";
import { type ReactNode, useId, useRef } from "react";
import { Button } from "@/shared-ui/components/Button";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormHelperText from "@/shared-ui/components/Form/FormHelperText";
import FormLabel from "@/shared-ui/components/Form/FormLabel";

export interface FileUploadFieldProps {
  readonly label?: ReactNode;
  readonly helperText?: string;
  readonly error?: boolean | string;
  readonly accept?: string;
  readonly capture?: "user" | "environment";
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly value?: File | null;
  readonly onChange?: (file: File | null) => void;
  readonly wrapperClassName?: string;
}

export function FileUploadField({
  label,
  helperText,
  error,
  accept = "image/*,application/pdf",
  capture,
  required,
  disabled,
  value,
  onChange,
  wrapperClassName,
}: FileUploadFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const errorMessage = typeof error === "string" ? error : undefined;
  const hasError = Boolean(error);

  return (
    <FormControl className={wrapperClassName}>
      {label ? (
        <FormLabel htmlFor={inputId}>
          {label}
          {required ? <span className="ml-0.5 text-red-600">*</span> : null}
        </FormLabel>
      ) : null}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        capture={capture}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          const selected = event.target.files?.[0] ?? null;
          onChange?.(selected);
        }}
      />

      <div
        className={clsx(
          "flex items-center justify-between gap-3 rounded-lg border border-dashed bg-white px-4 py-3",
          hasError
            ? "border-[var(--color-expense)]"
            : "border-[var(--color-border)]",
          disabled && "bg-slate-50 opacity-70",
        )}
      >
        <div className="min-w-0 flex-1">
          {value ? (
            <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">
              {value.name} ({Math.max(1, Math.round(value.size / 1024))} KB)
            </p>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">
              Pilih file bukti transaksi (JPG, PNG, atau PDF)
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => {
                if (inputRef.current) {
                  inputRef.current.value = "";
                }
                onChange?.(null);
              }}
              aria-label="Hapus file"
            >
              <X className="h-4 w-4" />
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            leftIcon={<Upload className="h-4 w-4" />}
          >
            {value ? "Ganti" : "Pilih File"}
          </Button>
        </div>
      </div>

      {errorMessage ? (
        <FormHelperText error>{errorMessage}</FormHelperText>
      ) : helperText ? (
        <FormHelperText>{helperText}</FormHelperText>
      ) : null}
    </FormControl>
  );
}

export default FileUploadField;
