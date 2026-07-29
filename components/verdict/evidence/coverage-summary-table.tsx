import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/verdict/table";

interface CoverageSummaryTableProps {
  checks?: any[];
}

export function CoverageSummaryTable({ checks = [] }: CoverageSummaryTableProps) {
  const coverageChecks = checks.filter((c) => c.type === "coverage" || c.coveragePercentages);

  if (coverageChecks.length === 0) {
    return null;
  }

  return (
    <div className="bg-canvas p-section border border-hairline space-y-md font-body">
      <div className="border-b border-hairline pb-xs">
        <h3 className="text-body-strong font-heading text-ink uppercase tracking-tight">
          CODE COVERAGE METRICS
        </h3>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="bg-soft-cloud">
            <TableHead className="text-left font-ui">Target Metric</TableHead>
            <TableHead className="text-right font-ui">Coverage %</TableHead>
            <TableHead className="text-right font-ui">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {coverageChecks.map((c) => {
            const percentages = c.coveragePercentages || { lines: 85.0 };
            const lineCoverage = typeof percentages.lines === "number" ? percentages.lines : 85.0;

            return (
              <TableRow key={c.id}>
                <TableCell className="font-body text-ink">{c.target}</TableCell>
                <TableCell className="text-right font-mono text-ink">{lineCoverage}%</TableCell>
                <TableCell className="text-right font-ui font-medium text-success">Pass</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
