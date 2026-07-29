import { LoadingState } from "@/components/verdict/shared/loading-state";

export default function Loading() {
  return (
    <div className="px-[48px] py-section max-w-[1440px] mx-auto w-full space-y-section">
      <LoadingState variant="text" rows={8} label="Loading execution logs…" />
    </div>
  );
}
