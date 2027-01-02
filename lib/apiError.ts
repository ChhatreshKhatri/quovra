import { NextResponse } from "next/server";

interface ErrorLike {
  status?: number;
  code?: string | number;
  name?: string;
  message?: string;
}

/**
 * Maps internal / upstream provider errors to safe, user-friendly HTTP responses
 * without leaking stack traces or API keys.
 */
export function toApiErrorResponse(
  error: unknown,
  fallbackMessage = "Something went wrong. Please try again.",
  logLabel = "API error"
): NextResponse {
  console.error(`${logLabel}:`, error);

  const err = (error ?? {}) as ErrorLike;
  const msg = String(err.message ?? "").toLowerCase();
  const status = typeof err.status === "number" ? err.status : 0;

  if (err instanceof SyntaxError || msg.includes("unexpected end of json")) {
    return NextResponse.json({ message: "Invalid request payload." }, { status: 400 });
  }

  if (
    status === 429 ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("quota")
  ) {
    return NextResponse.json(
      { message: "The service is receiving too many requests right now. Please wait a moment and try again." },
      { status: 429 }
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    msg.includes("api_key_invalid") ||
    msg.includes("permission_denied")
  ) {
    return NextResponse.json(
      { message: "This feature is currently unavailable due to a configuration issue. Please contact the administrator." },
      { status: 503 }
    );
  }

  if (
    status === 503 ||
    status === 504 ||
    msg.includes("overloaded") ||
    msg.includes("unavailable") ||
    msg.includes("timeout") ||
    msg.includes("timed out") ||
    msg.includes("econnrefused") ||
    msg.includes("enotfound") ||
    err.name === "AbortError" ||
    err.name === "MongooseServerSelectionError"
  ) {
    return NextResponse.json(
      { message: "The service is temporarily unavailable. Please try again in a few seconds." },
      { status: 503 }
    );
  }

  if (status === 404 || msg.includes("not found") || msg.includes("no longer available")) {
    return NextResponse.json(
      { message: "The AI model is temporarily unavailable. Please try again later." },
      { status: 503 }
    );
  }

  return NextResponse.json({ message: fallbackMessage }, { status: 500 });
}
