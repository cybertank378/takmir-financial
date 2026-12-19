"use client";

import clsx from "clsx";
import { ImagePlus, X } from "lucide-react";
import Image from "next/image";
import {
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Badge } from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import FormControl from "@/shared-ui/components/Form/FormControl";
import FormHelperText from "@/shared-ui/components/Form/FormHelperText";
import FormLabel from "@/shared-ui/components/Form/FormLabel";

export interface MultipleImageUploadProps {
  readonly id?: string;
  readonly label?: ReactNode;
  readonly helperText?: string;
  readonly value: readonly File[];
  readonly onChange: (files: File[]) => void;
  readonly minFiles?: number;
  readonly maxFiles?: number;
  readonly maxFileSizeBytes?: number;
  readonly acceptedMimeTypes?: readonly string[];
  readonly error?: boolean | string;
  readonly disabled?: boolean;
  readonly required?: boolean;
  readonly itemLabelPrefix?: string;
  readonly className?: string;
}

const DEFAULT_MIME_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const DEFAULT_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatMimeLabels(mimeTypes: readonly string[]): string {
  return mimeTypes
    .map((mime) => {
      const subtype = mime.split("/")[1] ?? mime;
      return subtype.toUpperCase();
    })
    .join(", ");
}

export function MultipleImageUpload({
  id,
  label,
  helperText,
  value,
  onChange,
  minFiles = 1,
  maxFiles = 3,
  maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE_BYTES,
  acceptedMimeTypes = DEFAULT_MIME_TYPES,
  error,
  disabled = false,
  required = false,
  itemLabelPrefix = "Foto",
  className,
}: MultipleImageUploadProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const urlCacheRef = useRef(new Map<File, string>());

  const [isDragging, setIsDragging] = useState(false);
  const [internalError, setInternalError] = useState<string | null>(null);

  const previewItems = useMemo(() => {
    const cache = urlCacheRef.current;
    return value.map((file, index) => {
      let previewUrl = cache.get(file);
      if (!previewUrl) {
        previewUrl = URL.createObjectURL(file);
        cache.set(file, previewUrl);
      }
      return {
        key: `${file.name}-${file.size}-${file.lastModified}-${index}`,
        file,
        previewUrl,
      };
    });
  }, [value]);

  useEffect(() => {
    const cache = urlCacheRef.current;
    const activeFiles = new Set(value);
    for (const [cachedFile, cachedUrl] of cache.entries()) {
      if (!activeFiles.has(cachedFile)) {
        URL.revokeObjectURL(cachedUrl);
        cache.delete(cachedFile);
      }
    }
  }, [value]);

  useEffect(() => {
    const cache = urlCacheRef.current;
    return () => {
      for (const cachedUrl of cache.values()) {
        URL.revokeObjectURL(cachedUrl);
      }
      cache.clear();
    };
  }, []);

  const maxSizeMbLabel = useMemo(
    () => `${Math.round((maxFileSizeBytes / (1024 * 1024)) * 10) / 10} MB`,
    [maxFileSizeBytes],
  );

  const allowedTypesLabel = useMemo(
    () => formatMimeLabels(acceptedMimeTypes),
    [acceptedMimeTypes],
  );

  const processIncomingFiles = (incomingList: FileList | null) => {
    if (!incomingList || incomingList.length === 0 || disabled) return;
    setInternalError(null);

    const incomingFiles = Array.from(incomingList);
    const remainingSlots = maxFiles - value.length;

    if (incomingFiles.length > remainingSlots) {
      setInternalError(
        `Maksimal ${maxFiles} gambar per unggahan. Sisa kuota saat ini: ${remainingSlots} gambar.`,
      );
      return;
    }

    for (const file of incomingFiles) {
      if (!acceptedMimeTypes.includes(file.type)) {
        setInternalError(
          `Format "${file.name}" tidak didukung. Gunakan format ${allowedTypesLabel}.`,
        );
        return;
      }
      if (file.size <= 0 || file.size > maxFileSizeBytes) {
        setInternalError(
          `Ukuran "${file.name}" melebihi batas (maksimal ${maxSizeMbLabel} per gambar).`,
        );
        return;
      }
    }

    onChange([...value, ...incomingFiles]);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    processIncomingFiles(event.target.files);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    processIncomingFiles(event.dataTransfer.files);
  };

  const handleDropzoneKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const handleRemoveAt = (indexToRemove: number) => {
    if (disabled) return;
    setInternalError(null);
    onChange(value.filter((_, idx) => idx !== indexToRemove));
  };

  const externalErrorMessage = typeof error === "string" ? error : null;
  const externalErrorBoolean =
    typeof error === "boolean" ? error : Boolean(externalErrorMessage);
  const hasError = externalErrorBoolean || Boolean(internalError);
  const resolvedErrorMessage = internalError ?? externalErrorMessage;
  const isRequirementMet = value.length >= minFiles && value.length <= maxFiles;

  return (
    <FormControl
      error={hasError}
      success={isRequirementMet && !hasError}
      disabled={disabled}
    >
      <div className={clsx("space-y-2.5", className)}>
        {/* Header Label & Counter Badge */}
        <div className="flex items-center justify-between gap-2">
          <div>
            {label ? (
              <FormLabel htmlFor={inputId}>
                {label}
                {required ? <span className="ml-1 text-red-600">*</span> : null}
              </FormLabel>
            ) : null}
          </div>

          <Badge
            color={
              hasError ? "error" : isRequirementMet ? "primary" : "secondary"
            }
            variant="soft"
          >
            {value.length} / {maxFiles} {itemLabelPrefix}
          </Badge>
        </div>

        {/* Dropzone Area */}
        {value.length < maxFiles ? (
          <div
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled}
            onClick={() => {
              if (!disabled) fileInputRef.current?.click();
            }}
            onKeyDown={handleDropzoneKeyDown}
            onDragOver={(e) => {
              e.preventDefault();
              if (!disabled) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={clsx(
              "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all",
              disabled
                ? "cursor-not-allowed border-slate-200 bg-slate-100/70 opacity-60"
                : isDragging
                  ? "cursor-pointer border-emerald-600 bg-emerald-50/70"
                  : hasError
                    ? "cursor-pointer border-red-300 bg-red-50/30 hover:border-red-400"
                    : "cursor-pointer border-slate-300 bg-slate-50/60 hover:border-emerald-600/60 hover:bg-emerald-50/35",
            )}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <ImagePlus className="h-6 w-6" />
            </div>

            <p className="mt-3 text-sm font-semibold text-slate-800">
              Seret &amp; lepas gambar ke sini, atau{" "}
              <span className="text-emerald-700 underline">
                pilih beberapa file sekaligus
              </span>
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Format {allowedTypesLabel} (maks. {maxSizeMbLabel}/file) • Sisa
              kuota: {maxFiles - value.length} gambar lagi
            </p>

            <input
              ref={fileInputRef}
              id={inputId}
              type="file"
              multiple
              accept={acceptedMimeTypes.join(",")}
              disabled={disabled}
              onChange={handleInputChange}
              className="hidden"
            />
          </div>
        ) : null}

        {/* Grid Preview Gambar Terpilih */}
        {previewItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
            {previewItems.map((item, idx) => (
              <div
                key={item.key}
                className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-xs"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-200">
                  <Image
                    src={item.previewUrl}
                    alt={`${itemLabelPrefix} ${idx + 1}: ${item.file.name}`}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />

                  <span className="absolute left-2.5 top-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                    {itemLabelPrefix} #{idx + 1}
                  </span>

                  <Button
                    type="button"
                    variant="filled"
                    color="error"
                    size="sm"
                    iconOnly
                    disabled={disabled}
                    leftIcon={X}
                    onClick={() => handleRemoveAt(idx)}
                    aria-label={`Hapus ${item.file.name}`}
                    className="absolute right-2.5 top-2.5 h-7 w-7 shadow-xs"
                  />
                </div>

                <div className="p-2.5">
                  <p
                    className="truncate text-xs font-medium text-slate-800"
                    title={item.file.name}
                  >
                    {item.file.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {formatFileSize(item.file.size)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* Helper & Error Feedback */}
        <div>
          {resolvedErrorMessage ? (
            <FormHelperText error>{resolvedErrorMessage}</FormHelperText>
          ) : helperText ? (
            <FormHelperText success={isRequirementMet}>
              {helperText}
            </FormHelperText>
          ) : null}
        </div>
      </div>
    </FormControl>
  );
}

export default MultipleImageUpload;
