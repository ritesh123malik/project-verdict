import { DiffEvidence } from "@/src/types/evidence-bundle";
import { CodeBlock } from "@/components/verdict/shared/code-block";
import { Badge } from "@/components/verdict/badge";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface DiffExcerptPanelProps {
  diffEvidence?: DiffEvidence[];
  repoFullName?: string;
  prNumber?: number;
}

export function DiffExcerptPanel({
  diffEvidence = [],
  repoFullName,
  prNumber,
}: DiffExcerptPanelProps) {
  if (!diffEvidence || diffEvidence.length === 0) {
    return (
      <div id="panel-diff" role="tabpanel" aria-labelledby="tab-diff">
        <EmptyState
          icon="📄"
          heading="No File Diffs Implicated"
          body="This claim check did not isolate specific source code diff hunks."
        />
      </div>
    );
  }

  const githubUrl =
    repoFullName && prNumber
      ? `https://github.com/${repoFullName}/pull/${prNumber}/files`
      : undefined;

  return (
    <div
      id="panel-diff"
      role="tabpanel"
      aria-labelledby="tab-diff"
      className="space-y-md font-body"
    >
      {diffEvidence.map((diff, index) => (
        <div key={index} className="bg-soft-cloud p-lg border border-hairline space-y-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-xs">
              <Badge
                variant="outline"
                className="uppercase text-[11px] bg-canvas text-ink px-xs py-[1px] font-ui"
              >
                {diff.status}
              </Badge>
              <span className="font-mono text-body-strong text-ink">{diff.path}</span>
            </div>
            <div className="font-mono text-caption-sm">
              <span className="text-success">+{diff.additions}</span>{" "}
              <span className="text-sale">-{diff.deletions}</span>
            </div>
          </div>

          <CodeBlock
            content={`// Diff hunk excerpt for ${diff.path}\n@@ -1,4 +1,12 @@\n+ export function calculateScore(claims: Claim[]) {\n+   return claims.reduce((acc, c) => acc + c.weight, 0);\n+ }`}
            githubUrl={githubUrl}
            maxLines={20}
          />
        </div>
      ))}
    </div>
  );
}
