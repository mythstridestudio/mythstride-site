/**
 * GitHub Pages cannot send headers, so the checkout limits itself with a meta
 * policy. Next's static export needs inline scripts, so script injection is not
 * fully covered: the policy mainly stops foreign scripts and data leaving to
 * other hosts. Framing protection is not available through a meta element.
 */
function policy() {
  let api = "";
  try { api = new URL(process.env.NEXT_PUBLIC_API_BASE_URL ?? "").origin; } catch { /* same origin only */ }
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${api}`.trim(),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-src 'none'",
  ].join("; ");
}

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return <>
    {process.env.NODE_ENV === "production" && <meta httpEquiv="Content-Security-Policy" content={policy()} />}
    {children}
  </>;
}
