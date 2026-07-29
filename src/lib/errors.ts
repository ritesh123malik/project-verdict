export type ErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "EXTERNAL_SERVICE_ERROR"
  | "INTERNAL_ERROR"
  | "DIFF_TOO_LARGE_ERROR"
  | "MALFORMED_DIFF_ERROR"
  | "CLONE_TIMEOUT_ERROR"
  | "STALE_SHA_ERROR"
  | "CONTEXT_LENGTH_ERROR"
  | "STRUCTURED_OUTPUT_ERROR"
  | "SANDBOX_UNAVAILABLE";

export abstract class AppError extends Error {
  public abstract readonly statusCode: number;
  public abstract readonly code: ErrorCode;

  constructor(
    message: string,
    public override readonly cause?: unknown,
  ) {
    super(message);
    this.name = this.constructor.name;
    // Maintains proper stack trace for where our error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class ValidationError extends AppError {
  public readonly statusCode = 400;
  public readonly code = "VALIDATION_ERROR";

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class UnauthorizedError extends AppError {
  public readonly statusCode = 401;
  public readonly code = "UNAUTHORIZED";

  constructor(message = "Unauthorized", cause?: unknown) {
    super(message, cause);
  }
}

export class ForbiddenError extends AppError {
  public readonly statusCode = 403;
  public readonly code = "FORBIDDEN";

  constructor(message = "Forbidden", cause?: unknown) {
    super(message, cause);
  }
}

export class NotFoundError extends AppError {
  public readonly statusCode = 404;
  public readonly code = "NOT_FOUND";

  constructor(message = "Not found", cause?: unknown) {
    super(message, cause);
  }
}

export class ExternalServiceError extends AppError {
  public readonly statusCode = 502; // Bad Gateway is often appropriate for upstream failures
  public readonly code = "EXTERNAL_SERVICE_ERROR";

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

/**
 * Thrown when a fetched diff exceeds the hard limit (e.g. 3MB or 300 files).
 * This is a terminal error for the pipeline.
 */
export class DiffTooLargeError extends AppError {
  public readonly statusCode = 413;
  public readonly code = "DIFF_TOO_LARGE_ERROR";

  constructor(message: string) {
    super(message);
  }
}

/**
 * Thrown when the diff parser encounters malformed unified diff text.
 */
export class MalformedDiffError extends AppError {
  public readonly statusCode = 422;
  public readonly code = "MALFORMED_DIFF_ERROR";

  constructor(message: string, cause?: unknown) {
    super(message, cause);
  }
}

export class InternalError extends AppError {
  public readonly statusCode = 500;
  public readonly code = "INTERNAL_ERROR";

  constructor(message = "Internal server error", cause?: unknown) {
    super(message, cause);
  }
}

export class CloneTimeoutError extends AppError {
  public readonly statusCode = 504;
  public readonly code = "CLONE_TIMEOUT_ERROR";

  constructor(message = "Repository clone timed out.", cause?: unknown) {
    super(message, cause);
  }
}

export class StaleShaError extends AppError {
  public readonly statusCode = 409;
  public readonly code = "STALE_SHA_ERROR";

  constructor(
    message = "The requested SHA is no longer available at the remote.",
    cause?: unknown,
  ) {
    super(message, cause);
  }
}

export class ContextLengthError extends AppError {
  public readonly statusCode = 413;
  public readonly code = "CONTEXT_LENGTH_ERROR";

  constructor(message = "Context length exceeded maximum allowed tokens.", cause?: unknown) {
    super(message, cause);
  }
}

export class StructuredOutputError extends AppError {
  public readonly statusCode = 422;
  public readonly code = "STRUCTURED_OUTPUT_ERROR";

  constructor(message = "Failed to produce matching structured output.", cause?: unknown) {
    super(message, cause);
  }
}

export class SandboxUnavailableError extends AppError {
  public readonly statusCode = 503;
  public readonly code = "SANDBOX_UNAVAILABLE";

  constructor(message = "Sandbox execution engine is unavailable.", cause?: unknown) {
    super(message, cause);
  }
}
