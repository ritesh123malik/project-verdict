import { PipelineRunCard, PipelineRunItem } from "./pipeline-run-card";

interface RecentActivityListProps {
  runs: PipelineRunItem[];
}

export function RecentActivityList({ runs }: RecentActivityListProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-section">
      {runs.map((run) => (
        <PipelineRunCard key={run.id} run={run} />
      ))}
    </div>
  );
}
