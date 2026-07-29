"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InternalError = exports.MalformedDiffError = exports.DiffTooLargeError = exports.ExternalServiceError = exports.NotFoundError = exports.ForbiddenError = exports.UnauthorizedError = exports.ValidationError = exports.AppError = void 0;
class AppError extends Error {
    cause;
    constructor(message, cause) {
        super(message);
        this.cause = cause;
        this.name = this.constructor.name;
        // Maintains proper stack trace for where our error was thrown
        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, this.constructor);
        }
    }
}
exports.AppError = AppError;
class ValidationError extends AppError {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    constructor(message, cause) {
        super(message, cause);
    }
}
exports.ValidationError = ValidationError;
class UnauthorizedError extends AppError {
    statusCode = 401;
    code = "UNAUTHORIZED";
    constructor(message = "Unauthorized", cause) {
        super(message, cause);
    }
}
exports.UnauthorizedError = UnauthorizedError;
class ForbiddenError extends AppError {
    statusCode = 403;
    code = "FORBIDDEN";
    constructor(message = "Forbidden", cause) {
        super(message, cause);
    }
}
exports.ForbiddenError = ForbiddenError;
class NotFoundError extends AppError {
    statusCode = 404;
    code = "NOT_FOUND";
    constructor(message = "Not found", cause) {
        super(message, cause);
    }
}
exports.NotFoundError = NotFoundError;
class ExternalServiceError extends AppError {
    statusCode = 502; // Bad Gateway is often appropriate for upstream failures
    code = "EXTERNAL_SERVICE_ERROR";
    constructor(message, cause) {
        super(message, cause);
    }
}
exports.ExternalServiceError = ExternalServiceError;
/**
 * Thrown when a fetched diff exceeds the hard limit (e.g. 3MB or 300 files).
 * This is a terminal error for the pipeline.
 */
class DiffTooLargeError extends AppError {
    statusCode = 413;
    code = "DIFF_TOO_LARGE_ERROR";
    constructor(message) {
        super(message);
    }
}
exports.DiffTooLargeError = DiffTooLargeError;
/**
 * Thrown when the diff parser encounters malformed unified diff text.
 */
class MalformedDiffError extends AppError {
    statusCode = 422;
    code = "MALFORMED_DIFF_ERROR";
    constructor(message, cause) {
        super(message, cause);
    }
}
exports.MalformedDiffError = MalformedDiffError;
class InternalError extends AppError {
    statusCode = 500;
    code = "INTERNAL_ERROR";
    constructor(message = "Internal server error", cause) {
        super(message, cause);
    }
}
exports.InternalError = InternalError;
