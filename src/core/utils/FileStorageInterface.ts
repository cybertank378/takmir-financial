export interface SaveFileOptions {
  readonly contentType?: string;
  readonly folder?: string;
}

export interface StoredFileResult {
  readonly storageKey: string;
  readonly sizeBytes: number;
}

export interface FileStorageInterface {
  save(
    buffer: Uint8Array,
    extension: string,
    options?: SaveFileOptions,
  ): Promise<StoredFileResult>;
  read(storageKey: string): Promise<Uint8Array | null>;
  remove(storageKey: string): Promise<void>;
}
