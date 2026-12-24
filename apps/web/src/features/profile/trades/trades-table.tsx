import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { m } from "@/paraglide/messages";

export function TradesTable({ children }: { children: ReactNode }) {
  return (
    <div data-overflow-ok className="bg-card overflow-hidden rounded-lg border">
      <Table className="min-w-168 table-fixed">
        <TableHeader>
          <TableRow className="bg-secondary/60 hover:bg-secondary/60 text-xs tracking-wide uppercase">
            <TableHead className="h-9 w-48 px-3.5">{m.trades_table_headers_date()}</TableHead>
            <TableHead className="h-9 w-2/5 px-3.5">{m.trades_table_headers_objekt()}</TableHead>
            <TableHead className="h-9 w-28 px-3.5">{m.trades_table_headers_action()}</TableHead>
            <TableHead className="h-9 px-3.5">{m.trades_table_headers_user()}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}

export function TradesSkeleton() {
  return (
    <>
      <Skeleton className="h-4 w-20" />
      <TradesTable>
        {Array.from({ length: 12 }, (_, index) => (
          <TableRow key={index} aria-hidden className="h-11 *:px-3.5 *:py-0">
            <TableCell>
              <Skeleton className="h-3 w-32" />
            </TableCell>
            <TableCell>
              <Skeleton className="h-3.5 w-40" />
            </TableCell>
            <TableCell>
              <Skeleton className="h-4.5 w-20" />
            </TableCell>
            <TableCell>
              <Skeleton className="h-3.5 w-24" />
            </TableCell>
          </TableRow>
        ))}
      </TradesTable>
    </>
  );
}
