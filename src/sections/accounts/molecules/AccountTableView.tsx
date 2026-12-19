"use client";

import { Ban, Search } from "lucide-react";
import type { AccountResponseDTO } from "@/modules/accounts/domain/dto/AccountResponseDTO";
import type { AccountType } from "@/modules/accounts/domain/entities/AccountEntity";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { Badge, type BadgeColor } from "@/shared-ui/components/Badge";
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

export interface AccountTableViewProps {
  readonly items: readonly AccountResponseDTO[];
  readonly funds: readonly FundResponseDTO[];
  readonly isLoading?: boolean;
  readonly canManage: boolean;
  readonly search: string;
  readonly typeFilter: string;
  readonly fundFilter: string;
  readonly onSearchChange: (value: string) => void;
  readonly onTypeFilterChange: (value: string) => void;
  readonly onFundFilterChange: (value: string) => void;
  readonly onRequestDeactivate: (account: AccountResponseDTO) => void;
}

const ACCOUNT_TYPE_META: Record<
  AccountType,
  { readonly label: string; readonly color: BadgeColor }
> = {
  ASSET: { label: "Aset", color: "primary" },
  LIABILITY: { label: "Liabilitas", color: "warning" },
  NET_ASSET: { label: "Aset Neto", color: "info" },
  REVENUE: { label: "Penghasilan", color: "success" },
  EXPENSE: { label: "Beban", color: "error" },
};

const TYPE_OPTIONS = [
  { label: "Semua Tipe Akun", value: "ALL" },
  { label: "Aset (ASSET)", value: "ASSET" },
  { label: "Liabilitas (LIABILITY)", value: "LIABILITY" },
  { label: "Aset Neto (NET_ASSET)", value: "NET_ASSET" },
  { label: "Penghasilan (REVENUE)", value: "REVENUE" },
  { label: "Beban (EXPENSE)", value: "EXPENSE" },
];

export function AccountTableView({
  items,
  funds,
  isLoading = false,
  canManage,
  search,
  typeFilter,
  fundFilter,
  onSearchChange,
  onTypeFilterChange,
  onFundFilterChange,
  onRequestDeactivate,
}: AccountTableViewProps) {
  const fundMap = new Map(funds.map((f) => [f.id, f.name]));
  const fundOptions = [
    { label: "Semua Dana ISAK 35", value: "ALL" },
    ...funds.map((f) => ({ label: `${f.code} · ${f.name}`, value: f.id })),
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-5">
          <TextField
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari kode atau nama akun COA..."
            leftIcon={Search}
            aria-label="Cari akun"
          />
        </div>
        <div className="md:col-span-4">
          <SelectField
            value={typeFilter}
            onChange={(val) => onTypeFilterChange(String(val))}
            options={TYPE_OPTIONS}
            placeholder="Filter tipe akun"
          />
        </div>
        <div className="md:col-span-3">
          <SelectField
            value={fundFilter}
            onChange={(val) => onFundFilterChange(String(val))}
            options={fundOptions}
            placeholder="Filter dana"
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
          title="Belum ada akun COA"
          description="Daftar akun Chart of Accounts akan tampil setelah data ledger masjid tersedia."
        />
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Kode</TableHeaderCell>
                <TableHeaderCell>Nama Akun</TableHeaderCell>
                <TableHeaderCell>Tipe</TableHeaderCell>
                <TableHeaderCell>Saldo Normal</TableHeaderCell>
                <TableHeaderCell>Pos Dana</TableHeaderCell>
                <TableHeaderCell className="text-center">
                  Status
                </TableHeaderCell>
                {canManage ? (
                  <TableHeaderCell className="text-right">Aksi</TableHeaderCell>
                ) : null}
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((row) => {
                const typeMeta = ACCOUNT_TYPE_META[row.accountType] ?? {
                  label: row.accountType,
                  color: "secondary" as BadgeColor,
                };
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-semibold text-slate-700">
                        {row.code}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {row.name}
                        </span>
                        {row.isSystem ? (
                          <Badge variant="soft" color="secondary">
                            Sistem
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="soft" color={typeMeta.color}>
                        {typeMeta.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs text-slate-600">
                        {row.normalBalance}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-slate-600">
                        {fundMap.get(row.fundId) ?? "-"}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusPill
                        label={row.isActive ? "Aktif" : "Nonaktif"}
                        tone={row.isActive ? "emerald" : "slate"}
                      />
                    </TableCell>
                    {canManage ? (
                      <TableCell className="text-right">
                        {row.isActive && !row.isSystem ? (
                          <Button
                            type="button"
                            variant="outline"
                            color="secondary"
                            size="sm"
                            leftIcon={<Ban className="h-3.5 w-3.5" />}
                            onClick={() => onRequestDeactivate(row)}
                            className="min-h-9"
                          >
                            Nonaktifkan
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {row.isSystem ? "Terkunci" : "Nonaktif"}
                          </span>
                        )}
                      </TableCell>
                    ) : null}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
