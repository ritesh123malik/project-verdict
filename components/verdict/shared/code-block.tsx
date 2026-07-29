interface CodeBlockProps {
  content: string;
  githubUrl?: string;
  maxLines?: number;
  className?: string;
}

export function CodeBlock({ content, githubUrl, maxLines = 25, className = "" }: CodeBlockProps) {
  const lines = content.split("\n");
  const isTruncated = lines.length > maxLines;
  const displayContent = isTruncated ? lines.slice(0, maxLines).join("\n") : content;

  return (
    <div
      className={`bg-soft-cloud border border-hairline p-md rounded-none font-mono text-caption-sm text-ink space-y-sm ${className}`}
    >
      <div className="overflow-x-auto max-h-[360px]">
        <pre className="whitespace-pre">{displayContent}</pre>
      </div>

      {isTruncated && (
        <div className="border-t border-hairline pt-xs flex items-center justify-between text-caption-sm font-ui">
          <span className="text-mute font-body italic">
            Excerpt capped at {maxLines} lines to maintain page performance.
          </span>
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink hover:underline font-bold"
            >
              View Full Diff on GitHub &rarr;
            </a>
          )}
        </div>
      )}
    </div>
  );
}
