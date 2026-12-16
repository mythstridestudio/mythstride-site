# MythStride website

Official static website for MythStride: a dark-fantasy running RPG available
on iOS and Android.

The launch site supports Brazilian Portuguese, English and Spanish at stable,
server-rendered routes:

- `/pt-BR/`
- `/en/`
- `/es/`

The root route is an accessible language chooser for all three public locales.

## Stack

- Next.js 16 with App Router and static export
- React 19 and TypeScript
- Tailwind CSS 4 plus the MythStride design system
- Framer Motion for existing authenticated interfaces
- GitHub Pages deployment from `main`

## Local development

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. To inspect the exact static artifact:

```bash
npm run build
npm run preview:static
```

The static preview is available at `http://127.0.0.1:4173`.

## Quality commands

```bash
npm audit --omit=dev
npm run lint
npm run typecheck
npm test
npm run validate:content
npm run build
npm run validate:build
npm run validate:links
```

`npm run assets:optimize` regenerates runtime WebP assets from the masters in
`assets/source/`. Source masters are deliberately outside `public/` so they are
not shipped in the static artifact.

## Content and legal safety

Keep product availability, integrations, purchases and eligibility descriptions
consistent with the released app and approved public terms. Internal routes
must retain their indexing restrictions. Do not publish unverified claims.

## Search and AI discovery

`public/llms.txt` and `public/llms-full.txt` are exported at the site root.
Keep their store links, availability and event conditions synchronized with
visible public content. The existing robots and sitemap routes control crawling
and discovery; llms.txt is an optional reference, not a ranking guarantee.
After deployment, verify the two text files return HTTP 200, inspect the three
localized home and FAQ URLs in Google Search Console, and resubmit the sitemap
in Google and Bing webmaster tools. Do not change training crawler policy or
add IndexNow keys without a deliberate owner decision.

See:

- `WEBSITE_ARCHITECTURE.md`
- `WEBSITE_CONTENT_STATUS.md`
- `WEBSITE_LEGAL_PLACEHOLDERS.md`
- `WEBSITE_SCREENSHOT_REQUIREMENTS.md`
- `WEBSITE_RELEASE_CHECKLIST.md`
- `WEBSITE_IMPLEMENTATION_REPORT.md`
