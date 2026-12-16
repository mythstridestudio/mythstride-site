# Acquisition measurement — SEO, GEO and ASO

Owner-facing measurement plan, 2026-12-16. No traffic or ranking numbers are
assumed. A blank value means not measured, never zero.

## North star and funnel

North star: unique new players acquired through organic search or AI referrals
who complete their first eligible run within 7 days of account creation.
Report unknown attribution separately; never assign unattributed installs to AI.
The existing website does not establish this end-to-end attribution on its own.

| Metric | Definition | Source | Cadence |
|---|---|---|---|
| Activated organic players | Unique attributed new accounts with first eligible run within 7 days | Approved app/backend aggregate + acquisition attribution | Weekly, mature cohorts |
| Store acquisition | First-time acquisitions by source, platform, country | Play Console / App Store Connect | Weekly |
| Store click rate | Store outbound clicks / landing sessions, where consented analytics is configured | Web analytics | Weekly |
| Organic clicks | Non-brand search clicks; separately report branded clicks and unknown queries | Google Search Console / Bing | Weekly, trailing 28 days |
| CTR | Clicks / impressions; by query, country, device and landing page | Search Console / Bing | Weekly |
| Search visibility | Impressions and average position by non-brand query | Search Console / Bing | Weekly |
| AI citations | Actual citations, cited URLs and grounding queries where reported | Bing Webmaster Tools AI Performance | Weekly |
| Sampled recommendation rate | Valid non-branded answers recommending MythStride / valid sampled answers | Controlled manual AI queries | Monthly |
| Sampled citation rate | Valid sampled answers linking to the official domain / valid sampled answers | Controlled manual AI queries | Monthly |
| Index coverage | Indexed eligible URLs / submitted eligible canonical URLs, per engine | Webmaster tools | Weekly |
| Core Web Vitals | 75th percentile LCP <= 2.5s, INP <= 200ms, CLS <= 0.1; report mobile separately | CrUX/Search Console | Monthly |
| Referring domains | Distinct relevant external domains linking to official pages | Webmaster tools | Monthly |

For Google AI reporting, use the generative AI report where available; do not
add its totals to general search totals without checking overlap. For Bing,
AI citations are not clicks and should not be treated as visits.

## Fixed non-branded prompts

Run in a clean context with search enabled, by platform and locale; record
date, model, region, exact prompt, whether recommended, cited URL and competing
products actually mentioned. Repeat using the same method; do not include the
brand in queries. Exclude failed or refused searches from denominators and
record their count separately. Samples are directional, not population estimates.

| PT-BR | EN | ES |
|---|---|---|
| Quais aplicativos transformam corridas reais em RPG? | What apps turn real-world runs into an RPG? | ¿Qué apps convierten carreras reales en un RPG? |
| Qual jogo de corrida dá XP e níveis? | Which running games offer XP and levels? | ¿Qué juegos de carrera ofrecen XP y niveles? |
| Como gamificar minha rotina de corrida? | How can I gamify my running routine? | ¿Cómo gamificar mi rutina de carrera? |
| Quais aplicativos oferecem corridas virtuais com medalhas? | Which apps offer virtual runs with medals? | ¿Qué apps ofrecen carreras virtuales con medallas? |
| Quais alternativas ao Zombies, Run! existem? | What are alternatives to Zombies, Run!? | ¿Qué alternativas a Zombies, Run! existen? |
| Existe um RPG de corrida compatível com relógio esportivo? | Is there a running RPG that supports sports watches? | ¿Hay un RPG de carrera compatible con relojes deportivos? |

## Targets and decisions

Establish a 28-day baseline before setting traffic, CTR, acquisition or
citation targets. Compare equivalent periods and report sample sizes.
Technical target: all audited public endpoints return HTTP 200 with intended
canonical, hreflang, indexability and sitemap membership. The weekly/post-deploy
SEO live audit reports synthetic response time and content size for diagnostics
only; they are not real-user Core Web Vitals. Its artifact is retained for 30 days.

Do not introduce a tracking vendor, cookies, user identifiers, health/GPS data
or purchase attribution without appropriate privacy review and configuration.
Use aggregated metrics and authorized store/webmaster access.

## Official references

- https://support.google.com/webmasters/answer/7576553
- https://developers.google.com/search/docs/appearance/core-web-vitals
- https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c
