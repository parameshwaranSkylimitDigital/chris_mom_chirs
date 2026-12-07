/**
 * Extract a clean, human-readable message from Convex or browser errors,
 * stripping internal prefixes like "[CONVEX M(...)] [Request ID: ...] Uncaught Error:"
 * and trailing stack traces ("at async handler (...) Called by client").
 */
export function formatErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (!(err instanceof Error) || !err.message) {
    return fallback;
  }

  let msg = err.message;
  // Strip Convex wrapper prefix up to "Uncaught Error:" or "Server Error"
  const uncaughtIdx = msg.indexOf("Uncaught Error:");
  if (uncaughtIdx !== -1) {
    msg = msg.slice(uncaughtIdx + "Uncaught Error:".length);
  } else {
    msg = msg.replace(/^\[CONVEX[^\]]*\]\s*/i, "");
    msg = msg.replace(/^\[Request ID:[^\]]*\]\s*/i, "");
    msg = msg.replace(/^Server Error\s*/i, "");
  }

  // Strip trailing stack location added by Convex
  const atHandlerIdx = msg.indexOf(" at ");
  if (atHandlerIdx !== -1 && msg.includes("Called by client")) {
    msg = msg.slice(0, atHandlerIdx);
  }

  msg = msg.replace(/\s*Called by client\s*$/i, "").trim();
  return msg || fallback;
}
