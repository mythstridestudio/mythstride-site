export interface CommerceFailure {
  status: number;
  reason?: string;
  field?: string;
  orderId?: string;
}

/**
 * The API's machine-readable refusal. The identifiers travel in `args`, and the
 * body may arrive as text because it is `application/problem+json`. Works on the
 * shape of the error so it can be tested without the fetch client.
 */
export function readCommerceFailure(error: unknown): CommerceFailure {
  const { status, body } = (error ?? {}) as { status?: unknown; body?: unknown };
  if (typeof status !== "number") return { status: 0 };

  let problem = body;
  if (typeof body === "string") {
    try {
      problem = JSON.parse(body);
    } catch {
      problem = null;
    }
  }

  const args = ((problem ?? {}) as { args?: Record<string, unknown> | null }).args ?? {};
  const text = (key: string) => (typeof args[key] === "string" ? (args[key] as string) : undefined);
  return { status, reason: text("reason"), field: text("field"), orderId: text("orderId") };
}
