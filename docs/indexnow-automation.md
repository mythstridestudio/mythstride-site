# IndexNow automatic submission

The standalone workflow runs after successful production deploys, once daily for recovery, and via manual dispatch on main. It uses the public root key already registered through OpenSEO and calls the official IndexNow endpoint directly; no OpenSEO credits or new credentials are needed.

Only localized canonical public HTML pages listed in the live sitemap are eligible. The first successful run records a baseline rather than bulk-submitting existing pages. Later runs compare normalized rendered HTML fingerprints and send added, changed, and removed URLs. Runtime JavaScript and generated Next.js styles/preloads are excluded to reduce false positives. Structured data and visible HTML are retained.

The prior successful snapshot is stored in the GitHub Actions cache. Failed fetches, invalid sitemaps, canonical mismatches, and rejected submissions do not advance it. A later run retries the outstanding differences. If the cache is evicted, the next run records a fresh baseline without resubmitting all pages. HTTP 200 and 202 are accepted by the protocol; neither guarantees indexing. The daily run also recovers from transient failures or deployment propagation delays.

New public event, medal, and article pages must be statically published and included in the sitemap. Changes exclusively inside client-side data, referenced image bytes at an unchanged URL, or private app/API routes are not detected. The workflow does not create pages or expose private event data.

Run unit tests: node --test tests/indexnow.test.mjs. Inspect the IndexNow automatic submission workflow logs for submitted URLs and responses. The first production run should show a successful baseline, and a subsequent changed public page should trigger submission.

Protocol: https://www.indexnow.org/documentation
