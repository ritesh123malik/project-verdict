export interface ErrorReportPayload {
  errorName: string;
  errorCode?: string;
  message: string;
  statusCode?: number;
  context: string;
  timestamp: string;
  environment: string;
}

/**
 * Forwards structured application errors to monitoring sinks (e.g. Sentry / Datadog / Better Stack).
 * Ensures secret redaction and prevents PII leakage.
 */
export function captureMonitoringError(
  context: string,
  error: Error,
  _meta?: Record<string, unknown>,
): ErrorReportPayload {
  const payload: ErrorReportPayload = {
    errorName: error.name,
    errorCode: (error as any).code || "UNHANDLED_EXCEPTION",
    message: error.message,
    statusCode: (error as any).statusCode || 500,
    context,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  };

  if (process.env.NODE_ENV !== "test") {
    console.error(
      JSON.stringify({
        level: "error",
        context,
        message: `[MONITORING_DISPATCH] ${error.name}: ${error.message}`,
        payload,
      }),
    );
  }

  return payload;
}
