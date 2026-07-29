import { NextResponse } from "next/server";

import { logger } from "./logger";
import { AppError } from "./errors";

type ApiHandler<TContext = unknown> = (
  req: Request,
  context: TContext,
) => Promise<NextResponse> | NextResponse;

interface ErrorResponse {
  error: {
    code: string;
    message: string;
  };
}

/**
 * Wraps a Next.js App Router API handler to catch errors, log them,
 * and return a consistent JSON response shape.
 *
 * @param contextName A string identifying the API route for the logger (e.g. "api-webhook", "api-users")
 * @param handler The asynchronous API route handler
 */
export function withErrorHandler<TContext = unknown>(
  contextName: string,
  handler: ApiHandler<TContext>,
): ApiHandler<TContext> {
  return async (req: Request, context: TContext) => {
    try {
      return await handler(req, context);
    } catch (error: unknown) {
      if (error instanceof AppError) {
        // Known application error
        logger.error(contextName, `AppError: ${error.message}`, error);

        const responseBody: ErrorResponse = {
          error: {
            code: error.code,
            message: error.message,
          },
        };
        return NextResponse.json(responseBody, { status: error.statusCode });
      }

      // Unexpected / unknown error
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error(contextName, "Unhandled API exception", err);

      // Sanitized response for client
      const responseBody: ErrorResponse = {
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected error occurred",
        },
      };
      return NextResponse.json(responseBody, { status: 500 });
    }
  };
}
