/**
 * Represents a single hunk of changes in a file diff.
 */
export interface Hunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  content: string; // The raw lines of the hunk
}

/**
 * Represents the diff for a single file.
 */
export interface FileDiff {
  path: string;
  previousPath?: string; // Set if status === "renamed"
  status: "added" | "modified" | "deleted" | "renamed" | "binary";
  additions: number;
  deletions: number;
  hunks: Hunk[];
}

/**
 * The structured array of file differences parsed from a unified diff string.
 */
export type ParsedDiff = FileDiff[];
