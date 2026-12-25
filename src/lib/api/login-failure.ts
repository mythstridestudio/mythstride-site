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
  | { kind: "serverError" };

type ErrorShape = { name?: unknown; status?: unknown; body?: unknown };

export function describeLoginFailure(error: unknown): LoginFailure {
  const { name, status, body } = (error ?? {}) as ErrorShape;

  if (name === "ApiNetworkError") return { kind: "unreachable" };
  if (status === 429) return { kind: "rateLimited", retryAfterSeconds: readRetryAfterSeconds(body) };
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
  let problem = body;
  if (typeof body === "string") {
    try {
      problem = JSON.parse(body);
    } catch {
      return null;
    }
  }

  const { args, retryAfterSeconds } = (problem ?? {}) as {
    args?: { retryAfterSeconds?: unknown } | null;
    retryAfterSeconds?: unknown;
  };
  const seconds = args?.retryAfterSeconds ?? retryAfterSeconds;
  return typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0 ? seconds : null;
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
