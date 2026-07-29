export interface CoverageResult {
  filesCovered: string[];
  percentageByFile: Record<string, number>;
}
