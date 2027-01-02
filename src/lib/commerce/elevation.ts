/**
 * The short ticket that unlocks sensitive admin routes. Memory only: closing or
 * reloading the page locks them again. The server checks who it belongs to.
 */
let ticket: { token: string; expiresAt: number } | null = null;

export function keepElevation(token: string, expiresAtUtc: string) {
  const expiresAt = Date.parse(expiresAtUtc);
  ticket = Number.isNaN(expiresAt) ? null : { token, expiresAt };
}

export const elevationHeader = (now = Date.now()) => (ticket && ticket.expiresAt > now ? ticket.token : null);

export const elevationExpiresAt = () => (elevationHeader() ? ticket!.expiresAt : null);
