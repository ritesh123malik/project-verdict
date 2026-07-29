export interface ExecutionCommand {
  /** The raw shell command to execute */
  command: string;
  /** Maximum time this specific command is allowed to run before being killed */
  timeoutMs: number;
}

export interface ExecutionPlan {
  commands: ExecutionCommand[];
  /** Memory limit in Megabytes */
  memoryLimitMb: number;
}

export interface ExecutionResult {
  status: "success" | "failure" | "timeout";
  exitCode: number;
  stdoutSummary: string;
  stderrSummary: string;
  durationMs: number;
}
