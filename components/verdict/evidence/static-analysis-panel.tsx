import { StaticAnalysisEvidence } from "@/src/types/evidence-bundle";
import { Badge } from "@/components/verdict/badge";
import { EmptyState } from "@/components/verdict/shared/empty-state";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/verdict/table";

interface StaticAnalysisPanelProps {
  staticAnalysisEvidence?: StaticAnalysisEvidence[];
}

export function StaticAnalysisPanel({ staticAnalysisEvidence = [] }: StaticAnalysisPanelProps) {
  const allIssues = staticAnalysisEvidence.flatMap((s) => s.issues || []);

  if (allIssues.length === 0) {
    return (
      <div id="panel-static-analysis" role="tabpanel" aria-labelledby="tab-static-analysis">
        <EmptyState
          icon="✨"
          heading="Clean Static Analysis Pass"
          body="No linter issues or type errors were reported across analyzed source files."
        />
      </div>
    );
  }

  return (
    <div
      id="panel-static-analysis"
      role="tabpanel"
      aria-labelledby="tab-static-analysis"
      className="space-y-md font-body"
    >
      <Table>
        <TableHeader>
          <TableRow className="bg-soft-cloud">
            <TableHead className="text-left font-ui">File Location</TableHead>
            <TableHead className="text-left font-ui">Rule / ID</TableHead>
            <TableHead className="text-right font-ui">Severity</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {allIssues.map((issue, i) => (
            <TableRow key={i}>
              <TableCell className="font-mono text-ink">
                {issue.file}:{issue.line}
              </TableCell>
              <TableCell className="font-body text-charcoal">{issue.rule}</TableCell>
              <TableCell className="text-right font-ui">
                <Badge
                  variant={issue.severity === "error" ? "sale" : "outline"}
                  className="uppercase text-[11px]"
                >
                  {issue.severity}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
