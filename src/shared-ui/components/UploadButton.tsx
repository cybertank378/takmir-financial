"use client";

import { Upload } from "lucide-react";
import {
  type ChangeEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { Button } from "@/shared-ui/components/Button";

export interface UploadButtonProps {
  readonly accept?: string;
  readonly multiple?: boolean;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly hasImage?: boolean;
  readonly label?: string;
  readonly className?: string;
  readonly children?: ReactNode;
  readonly onSelectFile?: (file: File) => void;
  readonly onSelectFiles?: (files: readonly File[]) => void;
  readonly onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  readonly onUpload?: (
    file: File,
    onProgress: (percent: number) => void,
  ) => Promise<void> | void;
}

export function UploadButton({
  accept,
  multiple = false,
  disabled = false,
  loading = false,
  hasImage = false,
  label = "Unggah Berkas",
  className,
  children,
  onSelectFile,
  onSelectFiles,
  onChange,
  onUpload,
}: UploadButtonProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  const busy = disabled || loading || isUploading;

  const handleClick = () => {
    if (busy) return;
    inputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (fileList && fileList.length > 0) {
      const files = Array.from(fileList);
      onSelectFiles?.(files);
      const firstFile = files[0];
      if (firstFile) {
        onSelectFile?.(firstFile);
        if (onUpload) {
          setIsUploading(true);
          setProgress(0);
          try {
            await onUpload(firstFile, (percent) => {
              setProgress(Math.max(0, Math.min(100, percent)));
            });
          } finally {
            setIsUploading(false);
            setProgress(null);
          }
        }
      }
    }
    onChange?.(event);
    event.target.value = "";
  };

  const buttonText =
    isUploading && progress !== null
      ? `Mengunggah (${progress}%)...`
      : (children ?? label);

  return (
    <div className={className}>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={busy}
        onChange={(e) => void handleFileChange(e)}
        className="sr-only"
      />
      <Button
        type="button"
        variant={hasImage ? "filled" : "primary"}
        disabled={disabled}
        loading={loading || isUploading}
        onClick={handleClick}
        leftIcon={<Upload className="h-4 w-4" strokeWidth={1.75} />}
      >
        {buttonText}
      </Button>
    </div>
  );
}
