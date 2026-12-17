// Files: src/shared-ui/components/Table.tsx

"use client";

import clsx from "clsx";
import type React from "react";
import { createContext, useContext } from "react";

//////////////////////////////////////////////////////////////
// VARIANT
//////////////////////////////////////////////////////////////

/**
 * - `default`: bordered card table with zebra rows.
 * - `plain`: only structural base styles; every visual style comes from the
 *   caller's `className`. Use it when a table needs a custom look, because
 *   the project has no class-merging utility and conflicting Tailwind classes
 *   would otherwise be resolved by stylesheet order, not by prop order.
 */
export type TableVariant = "default" | "plain";

const TableVariantContext = createContext<TableVariant>("default");

const useTableVariant = () => useContext(TableVariantContext);

//////////////////////////////////////////////////////////////
// TABLE CONTAINER
//////////////////////////////////////////////////////////////

type TableProps = {
  children: React.ReactNode;

  className?: string;

  wrapperClassName?: string;

  variant?: TableVariant;
};

export const Table = ({
  children,
  className,
  wrapperClassName,
  variant = "default",
}: TableProps) => (
  <TableVariantContext.Provider value={variant}>
    <div
      className={clsx(
        variant === "default"
          ? "overflow-x-auto rounded-lg border border-gray-200 bg-white"
          : "overflow-x-auto",
        wrapperClassName,
      )}
    >
      <table
        className={clsx(
          variant === "default"
            ? "w-full border-collapse text-sm text-gray-700"
            : "w-full border-collapse text-left text-sm",
          className,
        )}
      >
        {children}
      </table>
    </div>
  </TableVariantContext.Provider>
);

//////////////////////////////////////////////////////////////
// TABLE HEAD
//////////////////////////////////////////////////////////////

export const TableHead = ({
  children,
  className,
}: {
  children: React.ReactNode;

  className?: string;
}) => {
  const variant = useTableVariant();

  return (
    <thead
      className={clsx(
        variant === "default" &&
          "h-16 border-b border-gray-200 bg-gray-100 text-sm font-semibold text-gray-700",
        className,
      )}
    >
      {children}
    </thead>
  );
};

//////////////////////////////////////////////////////////////
// TABLE BODY
//////////////////////////////////////////////////////////////

export const TableBody = ({
  children,
  className,
}: {
  children: React.ReactNode;

  className?: string;
}) => {
  const variant = useTableVariant();

  return (
    <tbody
      className={clsx(
        variant === "default" && "divide-y divide-gray-200",
        className,
      )}
    >
      {children}
    </tbody>
  );
};

//////////////////////////////////////////////////////////////
// TABLE HEADER CELL
//////////////////////////////////////////////////////////////

export const TableHeaderCell = ({
  children,
  className,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement> & {
  children?: React.ReactNode;
}) => {
  const variant = useTableVariant();

  return (
    <th
      className={clsx(
        variant === "default" &&
          "whitespace-nowrap px-4 py-3 text-left font-medium tracking-wide",
        className,
      )}
      {...props}
    >
      {children}
    </th>
  );
};

//////////////////////////////////////////////////////////////
// TABLE ROW
//////////////////////////////////////////////////////////////

export const TableRow = ({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement> & {
  children: React.ReactNode;
}) => {
  const variant = useTableVariant();

  return (
    <tr
      className={clsx(
        variant === "default" && [
          "border-b border-gray-200 last:border-b-0",
          "even:bg-gray-50",
          "transition-colors duration-200 hover:bg-emerald-50/60",
        ],
        className,
      )}
      {...props}
    >
      {children}
    </tr>
  );
};

//////////////////////////////////////////////////////////////
// TABLE CELL
//////////////////////////////////////////////////////////////

export const TableCell = ({
  children,
  className,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement> & {
  children?: React.ReactNode;
}) => {
  const variant = useTableVariant();

  return (
    <td
      className={clsx(
        variant === "default" &&
          "align-middle whitespace-nowrap px-4 py-3 text-sm text-gray-700",
        className,
      )}
      {...props}
    >
      {children}
    </td>
  );
};
