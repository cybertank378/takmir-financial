"use client";

import { Ban, CheckCircle2, Pencil, Search } from "lucide-react";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { FundRestrictionBadge } from "@/sections/journals/atoms/FundRestrictionBadge";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import SelectField from "@/shared-ui/components/SelectField";
import Skeleton from "@/shared-ui/components/Skeleton";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";
import TextField from "@/shared-ui/components/TextField";

export interface FundTableViewProps {
  readonly items: readonly FundResponseDTO[];
  readonly isLoading?: boolean;
  readonly canManage?: boolean;
  readonly togglingId?: string | null;
  readonly search: string;
  readonly restrictionFilter: string;
  readonly onSearchChange: (value: string) => void;
  readonly onRestrictionFilterChange: (value: string) => void;
  readonly onEditFund?: (fund: FundResponseDTO) => void;
  readonly onToggleActive?: (fund: FundResponseDTO) => void;
}

const RESTRICTION_OPTIONS = [
  { label: "Semua Jenis Dana", value: "ALL" },
  { label: "Dana Tidak Terikat (Unrestricted)", value: "UNRESTRICTED" },
  { label: "Dana Terikat (Restricted)", value: "RESTRICTED" },
];

export function FundTableView({
  items,
  isLoading = false,
  canManage = false,
  togglingId = null,
  search,
  restrictionFilter,
  onSearchChange,
  onRestrictionFilterChange,
  onEditFund,
  onToggleActive,
}: FundTableViewProps) {
  const { isOnline } = useNetworkStatus();
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-7">
          <TextField
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari kode atau nama dana..."
            leftIcon={Search}
            aria-label="Cari dana"
          />
        </div>
        <div className="sm:col-span-5">
          <SelectField
            value={restrictionFilter}
            onChange={(val) => onRestrictionFilterChange(String(val))}
            options={RESTRICTION_OPTIONS}
            placeholder="Filter kategori ISAK 35"
          />
        </div>
      </div>

      {isLoading && items.length === 0 ? (
        <div className="space-y-2.5">
          <Skeleton height={44} />
          <Skeleton height={44} />
          <Skeleton height={44} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Belum ada data dana"
          description="Daftar dana ISAK 35 akan tampil otomatis setelah data ledger masjid tersedia."
        />
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Kode</TableHeaderCell>
                <TableHeaderCell>Nama Dana</TableHeaderCell>
                <TableHeaderCell>Kategori ISAK 35</TableHeaderCell>
                <TableHeaderCell className="text-right">
                  Saldo Saat Ini
                </TableHeaderCell>
                <TableHeaderCell className="text-center">
                  Status
                </TableHeaderCell>
                {canManage ? (
                  <TableHeaderCell className="text-right">Aksi</TableHeaderCell>
                ) : null}
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {row.code}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold text-slate-900">
                      {row.name}
                    </span>
                  </TableCell>
                  <TableCell>
                    <FundRestrictionBadge
                      restrictionType={row.restrictionType}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {row.formattedBalance}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <StatusPill
                      label={row.isActive ? "Aktif" : "Nonaktif"}
                      tone={row.isActive ? "emerald" : "slate"}
                    />
                  </TableCell>
                  {canManage && onToggleActive ? (
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {onEditFund ? (
                          <Button
                            type="button"
                            variant="outline"
                            color="secondary"
                            size="sm"
                            disabled={!isOnline}
                            leftIcon={<Pencil className="h-3.5 w-3.5" />}
                            onClick={() => onEditFund(row)}
                            className="min-h-9"
                          >
                            Edit
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="outline"
                          color={row.isActive ? "secondary" : "primary"}
                          size="sm"
                          loading={togglingId === row.id}
                          disabled={!isOnline}
                          leftIcon={
                            row.isActive ? (
                              <Ban className="h-3.5 w-3.5" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )
                          }
                          onClick={() => onToggleActive(row)}
                          className="min-h-9"
                        >
                          {row.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </Button>
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
