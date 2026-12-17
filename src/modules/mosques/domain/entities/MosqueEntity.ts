import { BaseEntity, type BaseEntityProps } from "@/core/base/BaseEntity";
import type { MosqueSlug } from "@/modules/mosques/domain/value-objects/MosqueSlug";

export type MosqueStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | (string & {});

export interface MosqueEntityProps extends BaseEntityProps {
  name: string;
  slug: MosqueSlug;
  customDomain?: string | null;
  address?: string | null;
  timezone: string;
  approvalThreshold: number;
  publicTransparencyEnabled: boolean;
  status: MosqueStatus;
}

export class MosqueEntity extends BaseEntity<MosqueEntityProps> {
  private constructor(props: MosqueEntityProps) {
    super(props);
  }

  public static create(props: MosqueEntityProps): MosqueEntity {
    return new MosqueEntity(props);
  }

  public get name(): string {
    return this.props.name;
  }

  public get slug(): MosqueSlug {
    return this.props.slug;
  }

  public get customDomain(): string | null | undefined {
    return this.props.customDomain;
  }

  public get address(): string | null | undefined {
    return this.props.address;
  }

  public get timezone(): string {
    return this.props.timezone;
  }

  public get approvalThreshold(): number {
    return this.props.approvalThreshold;
  }

  public get publicTransparencyEnabled(): boolean {
    return this.props.publicTransparencyEnabled;
  }

  public get status(): MosqueStatus {
    return this.props.status;
  }
}
