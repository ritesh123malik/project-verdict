import { env } from "./env";

type LogLevel = "debug" | "info" | "warn" | "error";

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel = LOG_LEVELS[env.LOG_LEVEL as LogLevel] ?? 1;

/**
 * Redacts common secrets from log objects before printing.
 */
function redactSecrets(obj: unknown): unknown {
  if (!obj) return obj;
  if (typeof obj !== "object") return obj;

  if (Array.isArray(obj)) {
    return obj.map(redactSecrets);
  }

  const redacted = { ...(obj as Record<string, unknown>) };
  const secretKeys = ["password", "token", "secret", "key", "authorization", "session"];

  for (const key of Object.keys(redacted)) {
    if (secretKeys.some((sk) => key.toLowerCase().includes(sk))) {
      redacted[key] = "[REDACTED]";
    } else if (typeof redacted[key] === "object") {
      redacted[key] = redactSecrets(redacted[key]);
    }
  }
  return redacted;
}

function formatLog(level: LogLevel, context: string, message: string, meta?: unknown, err?: Error) {
  if (LOG_LEVELS[level] < currentLevel) return;

  const timestamp = new Date().toISOString();

  let formattedMeta = meta;
  let formattedError = undefined;

  if (err) {
    formattedError = {
      message: err.message,
      stack: err.stack,
      name: err.name,
    };
  } else if (meta instanceof Error) {
    formattedError = {
      message: meta.message,
      stack: meta.stack,
      name: meta.name,
    };
    formattedMeta = undefined;
  }

  formattedMeta = redactSecrets(formattedMeta);

  if (env.NODE_ENV === "production") {
    // Structured JSON logging in production
    const logObj = {
      timestamp,
      level,
      context,
      message,
      ...(formattedMeta ? { meta: formattedMeta } : {}),
      ...(formattedError ? { error: formattedError } : {}),
    };
    console[level](JSON.stringify(logObj));
  } else {
    // Human-readable logging in development
    const levelColors = {
      debug: "\x1b[34m", // blue
      info: "\x1b[32m", // green
      warn: "\x1b[33m", // yellow
      error: "\x1b[31m", // red
    };
    const resetColor = "\x1b[0m";
    const color = levelColors[level];

    let out = `${color}[${level.toUpperCase()}]${resetColor} [${context}] ${message}`;
    if (formattedMeta) {
      out += `\n  Meta: ${JSON.stringify(formattedMeta, null, 2).replace(/\n/g, "\n  ")}`;
    }
    if (formattedError) {
      out += `\n  Error: ${formattedError.message}\n  Stack: ${formattedError.stack?.replace(/\n/g, "\n  ")}`;
    }

    console[level](out);
  }
}

export const logger = {
  debug: (context: string, message: string, meta?: unknown) =>
    formatLog("debug", context, message, meta),
  info: (context: string, message: string, meta?: unknown) =>
    formatLog("info", context, message, meta),
  warn: (context: string, message: string, meta?: unknown) =>
    formatLog("warn", context, message, meta),
  error: (context: string, messageOrError: string | Error, metaOrError?: unknown) => {
    let message = "";
    let meta = undefined;
    let err: Error | undefined = undefined;

    if (messageOrError instanceof Error) {
      message = messageOrError.message;
      err = messageOrError;
      meta = metaOrError;
    } else {
      message = messageOrError;
      if (metaOrError instanceof Error) {
        err = metaOrError;
      } else {
        meta = metaOrError;
      }
    }

    formatLog("error", context, message, meta, err);
  },
};
