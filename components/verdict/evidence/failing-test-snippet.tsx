interface FailingTestSnippetProps {
  failingTestNames?: string[] | any;
  stdoutSummary?: string | null;
}

export function FailingTestSnippet({ failingTestNames, stdoutSummary }: FailingTestSnippetProps) {
  const testsList = Array.isArray(failingTestNames) ? failingTestNames : [];

  if (testsList.length === 0 && !stdoutSummary) {
    return null;
  }

  return (
    <div className="bg-canvas border border-hairline p-lg space-y-md font-body">
      {testsList.length > 0 && (
        <div className="space-y-xs">
          <div className="text-body-strong text-sale uppercase font-ui">
            Failing Test Cases ({testsList.length})
          </div>
          <ul className="list-disc pl-md text-caption-md font-mono text-sale space-y-[2px]">
            {testsList.map((testName, i) => (
              <li key={i}>{testName}</li>
            ))}
          </ul>
        </div>
      )}

      {stdoutSummary && (
        <div className="space-y-xs">
          <div className="text-caption-sm text-mute uppercase font-ui">
            Raw Execution Output Log
          </div>
          <div className="bg-ink text-on-primary font-mono text-caption-sm p-md rounded-none overflow-x-auto max-h-[240px]">
            <pre>{stdoutSummary}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
