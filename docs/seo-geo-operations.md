# SEO/GEO operations

## Release checks

- Confirm that the deployment succeeded and that /robots.txt, /sitemap.xml,
  /llms.txt and /llms-full.txt return HTTP 200 at playmythstride.com.
- Check the localized homes, FAQs and guides for correct canonical URLs,
  hreflang and visible product availability.
- In verified Google Search Console and Bing Webmaster Tools properties,
  submit https://playmythstride.com/sitemap.xml and inspect representative URLs.
- IndexNow is optional. Configure a site-owned public verification key only
  after checking current provider requirements and confirming ownership;
  submit only added, updated or deleted canonical URLs after deployment.

## Editorial and external discovery

Publish useful guides only when they answer a distinct user question. Keep
translations equivalent and link each guide to relevant product and event
information. Do not generate doorway pages, fabricated reviews, unsupported
comparisons or bulk link spam. Seek genuine coverage from running clubs,
fitness publications, event organizers and relevant communities.

## Public event pages — next implementation

The website uses static export. Do not crawl authenticated event endpoints or
publish participant data. Before implementing automatic event pages, define a
public, read-only event contract with the API and verify the current routes.
Expose only approved public events with stable slugs, public title, localized
description, distances, activity eligibility, start/end and timezone, public
medal artwork, registration URL, and confirmed pricing/shipping conditions.
Do not expose private, unpublished or restricted events.

Use an explicit publishing flag, canonical URLs and real translations (omit
unavailable translations rather than inventing them). Generate pages during
static build; retain the last valid approved manifest on transient API failure
or fail safely rather than publishing incorrect details. For cancelled or
changed events, update their visible status and avoid misleading offers.
Validate links, sitemap membership and unpublished-event exclusion. Do not
emit Event rich-result markup unless the event qualifies under applicable
search-engine policies.

## Measurement

Record a baseline before interpreting changes: index coverage, impressions,
clicks, referring domains and store referrals where available. Sample a
consistent set of non-branded discovery queries in search-enabled assistants
in PT-BR, EN and ES. Record date, product/model, whether search was enabled,
whether MythStride was cited, and cited URLs. Do not treat a single response
as a ranking or infer causality from the llms.txt files.
