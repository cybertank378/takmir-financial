"use client";

import { UserX } from "lucide-react";
import { formatJakartaDate } from "@/libs/DateUtils";
import type { UserMemberResponseDTO } from "@/modules/users/domain/dto/UserResponseDTO";
import type { TenantMemberRole } from "@/modules/users/domain/types/UserTypes";
import { Button } from "@/shared-ui/components/Button";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";

export const ROLE_OPTIONS: readonly SelectOption[] = [
  { value: "OWNER", label: "Ketua DKM (OWNER)" },
  { value: "TREASURER", label: "Bendahara (TREASURER)" },
  { value: "AUDITOR", label: "Pengawas (AUDITOR)" },
  { value: "STAFF", label: "Pengurus (STAFF)" },
];

export interface UserTableViewProps {
  readonly items: readonly UserMemberResponseDTO[];
  readonly isLoading?: boolean;
  readonly canManage?: boolean;
  readonly onChangeRole: (id: string, role: TenantMemberRole) => void;
  readonly onRequestDeactivate: (member: UserMemberResponseDTO) => void;
}

export function UserTableView({
  items,
  isLoading = false,
  canManage = false,
  onChangeRole,
  onRequestDeactivate,
}: UserTableViewProps) {
  if (!isLoading && items.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Pengurus DKM"
        description="Undang Ketua DKM, Bendahara, Pengawas, atau Staf pengurus untuk mulai berkolaborasi."
      />
    );
  }

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Nama Pengurus</TableHeaderCell>
          <TableHeaderCell>Email &amp; Telepon</TableHeaderCell>
          <TableHeaderCell>Peran (Role)</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>Bergabung</TableHeaderCell>
          {canManage ? (
            <TableHeaderCell className="text-right">Aksi</TableHeaderCell>
          ) : null}
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((member) => (
          <TableRow key={member.id}>
            <TableCell className="font-semibold text-[var(--color-text-primary)]">
              {member.fullName}
            </TableCell>
            <TableCell>
              <div className="text-sm text-[var(--color-text-primary)]">
                {member.email}
              </div>
              {member.phone ? (
                <div className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                  {member.phone}
                </div>
              ) : null}
            </TableCell>
            <TableCell className="min-w-[200px]">
              <SelectField
                size="sm"
                options={ROLE_OPTIONS}
                value={member.role}
                disabled={!canManage || isLoading || !member.isActive}
                onChange={(e) =>
                  onChangeRole(member.id, e.target.value as TenantMemberRole)
                }
                aria-label={`Ubah role ${member.fullName}`}
              />
            </TableCell>
            <TableCell>
              <StatusPill
                label={member.isActive ? "Aktif" : "Nonaktif"}
                tone={member.isActive ? "emerald" : "slate"}
              />
            </TableCell>
            <TableCell className="tabular-nums text-xs text-[var(--color-text-muted)]">
              {formatJakartaDate(member.joinedAt)}
            </TableCell>
            {canManage ? (
              <TableCell className="text-right">
                {member.isActive ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    color="error"
                    disabled={isLoading}
                    leftIcon={<UserX className="h-4 w-4" />}
                    onClick={() => onRequestDeactivate(member)}
                  >
                    Nonaktifkan
                  </Button>
                ) : (
                  <span className="text-xs text-[var(--color-text-muted)]">
                    —
                  </span>
                )}
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
