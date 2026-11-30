# Certificates

`/certificates/?code=<code>` is a public static-export-compatible route. It
checks the API at request time, displays valid/revoked results, and offers the
backend PDF only for valid certificates. Unknown codes and unavailable service
are distinct errors. Certificate pages are marked noindex.

The existing admin event page has a Certificates tab for enabling issuance,
uploading a background through the API, displaying a watermarked PDF preview,
listing issuance history, and issuing/revoking/reissuing with a reason.
Admin tokens are sent only as authorization headers, never in preview URLs.

Configure `NEXT_PUBLIC_API_BASE_URL` normally. Deploy the certificate API and its
migration before using these screens. All eligibility, name snapshots and
authentication decisions remain in the backend. Enabling issuance also includes
previous eligible finishers whose athlete names are present.

Validation: production static build, TypeScript check and lint for changed
certificate files passed. All 61 existing site tests passed. A 390px Chromium test passed with mocked API responses for QR lookup, valid/revoked certificates, hidden revoked downloads, invalid code and horizontal overflow; the page was also visually inspected. Backend/app
integration must use the new API contract, including revoked and unavailable
states.

Valid certificates also offer "Baixar imagem para Instagram", downloading the
backend's immutable portrait PNG. Revoked certificates expose neither PDF nor
image download actions. The app handles the native Instagram share chooser;
the public website provides the downloadable image.
