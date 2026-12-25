/**
 * What went wrong when signing in, told apart so the page never blames the API
 * for a wait, nor the player for an outage.
 *
 * Works on the shape of the error, not its class, so it can be tested without
 * the fetch client.
 */
export type LoginFailure =
  | { kind: "invalidCredentials" }
  | { kind: "rateLimited"; retryAfterSeconds: number | null }
  | { kind: "unreachable" }
  | { kind: "socialFailed" }
  | { kind: "accountConflict" }
  | { kind: "appleEmailRequired" }
  | { kind: "serverError" };

type ErrorShape = { name?: unknown; status?: unknown; body?: unknown };

export function describeLoginFailure(error: unknown, provider: "email" | "google" | "apple" = "email"): LoginFailure {
  const { name, status, body } = (error ?? {}) as ErrorShape;

  if (name === "ApiNetworkError") return { kind: "unreachable" };
  if (status === 429) return { kind: "rateLimited", retryAfterSeconds: readRetryAfterSeconds(body) };
  if (provider !== "email") {
    if (status === 409) return { kind: "accountConflict" };
    if (readProblem(body).code === "auth.apple_email_required") return { kind: "appleEmailRequired" };
    if (status === 400 || status === 401 || status === 403) return { kind: "socialFailed" };
  }
  if (status === 400 || status === 401 || status === 403) return { kind: "invalidCredentials" };
  return { kind: "serverError" };
}

/**
 * The wait in the API's problem body. The body arrives as text, because the
 * client only parses `application/json` and this one is
 * `application/problem+json`. The Retry-After header is not readable from here
 * (the API does not expose it to other origins).
 */
export function readRetryAfterSeconds(body: unknown): number | null {
  const { args, retryAfterSeconds } = readProblem(body);
  const seconds = args?.retryAfterSeconds ?? retryAfterSeconds;
  return typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

type Problem = {
  code?: unknown;
  args?: { retryAfterSeconds?: unknown } | null;
  retryAfterSeconds?: unknown;
};

function readProblem(body: unknown): Problem {
  if (typeof body !== "string") return (body ?? {}) as Problem;
  try {
    return (JSON.parse(body) ?? {}) as Problem;
  } catch {
    return {};
  }
}

/** "30 segundos", "1 minuto", "15 minutos": rounded up, never too early. */
export function formatWait(seconds: number, locale: string): string {
  const inMinutes = seconds >= 60;
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: inMinutes ? "minute" : "second",
    unitDisplay: "long",
  }).format(Math.ceil(inMinutes ? seconds / 60 : seconds));
}
