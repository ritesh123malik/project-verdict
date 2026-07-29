import * as React from "react";

import {
  Table as ShadcnTable,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <div className="relative w-full overflow-auto">
      <ShadcnTable
        ref={ref}
        className={cn("w-full caption-bottom text-body-md font-body text-ink bg-canvas", className)}
        {...props}
      />
    </div>
  ),
);
Table.displayName = "Table";

const VTableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <TableHeader
    ref={ref}
    className={cn("[&_tr]:border-b [&_tr]:border-hairline", className)}
    {...props}
  />
));
VTableHeader.displayName = "TableHeader";

const VTableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <TableBody ref={ref} className={cn("[&_tr:last-child]:border-0", className)} {...props} />
));
VTableBody.displayName = "TableBody";

const VTableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <TableFooter
    ref={ref}
    className={cn("border-t border-hairline bg-soft-cloud font-medium", className)}
    {...props}
  />
));
VTableFooter.displayName = "TableFooter";

const VTableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <TableRow
      ref={ref}
      className={cn("border-b border-hairline transition-colors hover:bg-soft-cloud", className)}
      {...props}
    />
  ),
);
VTableRow.displayName = "TableRow";

const VTableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <TableHead
    ref={ref}
    className={cn(
      "h-[48px] px-sm text-left align-middle text-body-strong font-ui text-mute",
      className,
    )}
    {...props}
  />
));
VTableHead.displayName = "TableHead";

const VTableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <TableCell ref={ref} className={cn("p-sm align-middle", className)} {...props} />
));
VTableCell.displayName = "TableCell";

const VTableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <TableCaption
    ref={ref}
    className={cn("mt-sm text-caption-md font-ui text-mute", className)}
    {...props}
  />
));
VTableCaption.displayName = "TableCaption";

export {
  Table,
  VTableHeader as TableHeader,
  VTableBody as TableBody,
  VTableFooter as TableFooter,
  VTableHead as TableHead,
  VTableRow as TableRow,
  VTableCell as TableCell,
  VTableCaption as TableCaption,
};
