import { CodeBlock } from "@/components/verdict/shared/code-block";
import { EmptyState } from "@/components/verdict/shared/empty-state";

interface CodexDiffViewerProps {
  diffProduced: string;
  roundNumber: number;
  githubUrl?: string;
}

export function CodexDiffViewer({ diffProduced, roundNumber, githubUrl }: CodexDiffViewerProps) {
  if (!diffProduced) {
    return (
      <EmptyState
        icon="📦"
        heading="No Codex Diff Produced"
        body="No unified diff patch was produced by Codex for this retry round."
      />
    );
  }

  // Format diff lines with text-color syntax highlighting
  const lines = diffProduced.split("\n");
  const formattedLines = lines.map((line) => {
    if (line.startsWith("+") && !line.startsWith("+++")) {
      return line; // Will be rendered with text-success color in viewer
    }
    if (line.startsWith("-") && !line.startsWith("---")) {
      return line; // Will be rendered with text-sale color in viewer
    }
    return line;
  });

  return (
    <div
      tabIndex={0}
      aria-label={`Code changes proposed by Codex for round ${roundNumber}`}
      className="space-y-xs focus:outline-none focus:ring-1 focus:ring-ink"
    >
      <div className="text-caption-sm text-mute uppercase font-ui">
        UNIFIED CODE DIFF PATCH PRODUCED BY CODEX (ROUND #{roundNumber})
      </div>
      <CodeBlock content={formattedLines.join("\n")} githubUrl={githubUrl} maxLines={30} />
    </div>
  );
}
