"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtNumber } from "@/core/format";
import { cn } from "@/lib/utils";

export type Column<T> = {
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  /** Makes the column sortable. Return a string or number. */
  sortValue?: (row: T) => string | number;
  align?: "right";
  /** Tailwind classes for cells and header, e.g. "hidden @3xl/main:table-cell" to hide when the container is narrow. */
  className?: string;
};

const SIZES = { "10": "10 / page", "20": "20 / page", "50": "50 / page", "100": "100 / page" };

/** Sortable, paginated table. Rows stay light: only the current page is rendered. */
export function DataTable<T>({ rows, columns, rowKey, onRowClick, initialSort, pageSize = 20, label }: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  initialSort?: { id: string; dir: "asc" | "desc" };
  pageSize?: number;
  /** Accessible name of the table. */
  label: string;
}) {
  const [sort, setSort] = useState(initialSort);
  const [size, setSize] = useState(String(pageSize));
  // The page resets whenever the data set, page size or sort changes (derived, no effect needed).
  const [pageState, setPageState] = useState({ key: "", page: 0 });

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.id === sort?.id);
    if (!col?.sortValue || !sort) return rows;
    const get = col.sortValue;
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = get(a), y = get(b);
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "fr", { numeric: true })) * dir;
    });
  }, [rows, columns, sort]);

  const per = Number(size);
  const pages = Math.max(1, Math.ceil(sorted.length / per));
  const resetKey = `${rows.length}|${size}|${sort?.id ?? ""}|${sort?.dir ?? ""}`;
  const current = pageState.key === resetKey ? Math.min(pageState.page, pages - 1) : 0;
  const setPage = (page: number) => setPageState({ key: resetKey, page });
  const slice = sorted.slice(current * per, current * per + per);

  const toggle = (id: string) =>
    setSort((s) => (s?.id !== id ? { id, dir: "asc" } : s.dir === "asc" ? { id, dir: "desc" } : undefined));

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-lg border">
        <Table aria-label={label}>
          <TableHeader>
            <TableRow>
              {columns.map((c) => {
                const active = sort?.id === c.id;
                return (
                  <TableHead key={c.id} className={cn(c.align === "right" && "text-right", c.className)} aria-sort={active ? (sort!.dir === "asc" ? "ascending" : "descending") : undefined}>
                    {c.sortValue ? (
                      <button type="button" onClick={() => toggle(c.id)} className={cn("-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:bg-muted", c.align === "right" && "flex-row-reverse")}>
                        {c.header}
                        {active ? (sort!.dir === "asc" ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />) : <ChevronsUpDown className="size-3 opacity-40" aria-hidden />}
                      </button>
                    ) : c.header}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {slice.map((row) => (
              <TableRow
                key={rowKey(row)}
                className={cn(onRowClick && "cursor-pointer")}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={onRowClick ? (e) => { if (e.key === "Enter") onRowClick(row); } : undefined}
                tabIndex={onRowClick ? 0 : undefined}
              >
                {columns.map((c) => (
                  <TableCell key={c.id} className={cn(c.align === "right" && "tabular text-right", c.className)}>{c.cell(row)}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="tabular">
          {sorted.length ? `${fmtNumber(current * per + 1)}–${fmtNumber(Math.min(sorted.length, current * per + per))} sur ${fmtNumber(sorted.length)}` : "0 résultat"}
        </span>
        <div className="flex items-center gap-1">
          <Select value={size} onValueChange={(v) => setSize(String(v))} items={SIZES}>
            <SelectTrigger size="sm" className="w-28" aria-label="Lignes par page"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(SIZES).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
          </Select>
          <Button variant="outline" size="icon-sm" aria-label="Page précédente" disabled={current === 0} onClick={() => setPage(current - 1)}><ChevronLeft /></Button>
          <span className="tabular px-1">{current + 1} / {pages}</span>
          <Button variant="outline" size="icon-sm" aria-label="Page suivante" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}><ChevronRight /></Button>
        </div>
      </div>
    </div>
  );
}
