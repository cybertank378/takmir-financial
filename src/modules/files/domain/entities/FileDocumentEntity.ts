import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";

export interface FileDocumentEntityProps extends BaseEntityProps {
  tenantId: string;
  originalName: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
}

export class FileDocumentEntity extends BaseEntity<FileDocumentEntityProps> {
  public static create(props: FileDocumentEntityProps): FileDocumentEntity {
    return new FileDocumentEntity(props);
  }

  get tenantId(): string {
    return this.props.tenantId;
  }

  get originalName(): string {
    return this.props.originalName;
  }

  get storagePath(): string {
    return this.props.storagePath;
  }

  get mimeType(): string {
    return this.props.mimeType;
  }

  get sizeBytes(): number {
    return this.props.sizeBytes;
  }

  get uploadedBy(): string {
    return this.props.uploadedBy;
  }
}
