export interface SaveFileInput {
  tenantId: string;
  fileName: string;
  buffer: Uint8Array | ArrayBuffer;
}

export interface StoredFileResult {
  storagePath: string;
  sizeBytes: number;
}

export interface FileStorageInterface {
  save(input: SaveFileInput): Promise<StoredFileResult>;
  read(storagePath: string): Promise<Uint8Array>;
  delete(storagePath: string): Promise<void>;
  exists(storagePath: string): Promise<boolean>;
}
