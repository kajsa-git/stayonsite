# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev          # Start dev server on port 8080
pnpm build        # Production build (Next.js static export)
pnpm lint         # Next.js ESLint
pnpm test         # Vitest (jsdom, globals enabled)
```

Always use `pnpm`, not npm/yarn.

## Architecture

React 18 SSG (Static Site Generation) built with **Next.js App Router** (`output: 'export'`), deployed to Vercel at **stayonsite.se**.

All pages are pre-rendered to static HTML at build time. Output goes to `out/`.

### Routing (Next.js App Router)

Three language variants with parallel route structures:

| Swedish (default) | English | Polish |
|---|---|---|
| `/` | — | — |
| `/stad/:citySlug` | `/en/corporate-housing/:citySlug` | `/pl/zakwaterowanie/:citySlug` |
| `/for-husagare` | `/en/corporate-housing-sweden` | `/pl/zakwaterowanie-firmowe` |
| `/om-oss` | — | — |
| `/blogg` | — | — |
| `/lp/husagare` | — | — |

Routes defined in `app/` directory. Dynamic routes use `generateStaticParams()`. Layout + providers in `app/layout.tsx` and `app/providers.tsx`.

**Important:** In Next.js 15+, `params` is a Promise. Dynamic page components must use `async function Page({ params }: { params: Promise<{ slug: string }> })` and `await params`.

### Page Structure

Each `app/*/page.tsx` is a thin wrapper that:
1. Exports `metadata` (static) or `generateMetadata()` (dynamic) via `buildMetadata()` from `src/lib/metadata.ts`
2. Renders the actual page component from `src/views/`

Page components live in `src/views/` (NOT `src/pages/` — renamed to avoid Next.js Pages Router detection).

### Language System

- `src/contexts/LanguageContext.tsx` — React Context holding current locale (`sv`/`en`/`pl`), auto-detects from URL path
- `src/hooks/use-translation.ts` — `useTranslation()` hook returns `t(key)` function
- `src/data/translations.ts` — All UI strings keyed by `TranslationKey`
- `src/lib/utils.ts` — `normalizeLocale()`, `getLocalizedText()`, `getLocalizedKeywords()`
- `src/types/localized.ts` — `Locale`, `LocalizedString`, `LocalizedKeywords` types

When adding new UI text: add the key to `translations.ts` with all three languages + add to `TranslationKey` type union, then use `t('key')`.

### City Data

`src/data/cities.ts` (~2800 lines) contains all city entries with localized names, descriptions, FAQ, projects, neighborhoods, testimonials, and SEO metadata. City pages are rendered by `src/views/CityPage.tsx` receiving `citySlug` and `locale` as props. Adding a city here + rebuilding auto-generates the sitemap entry with hreflangs.

Create the hero image in the same change as each new city. Choose a named place locals would recognise, such as a bridge, square or distinctive waterfront. Verify the viewpoint against a reference from the municipality, visitor centre or an identified photographer. For an AI illustration, use the reference when composing the scene and compare the landmark and surroundings at desktop and mobile crops.

Register the city slug in `src/data/city-image-briefs.json` with `motif` (the named place and viewpoint) and `reference` (the HTTPS source page). Generate the image with ImageGen or use a photo cleared for publication and include any required credit. Run `node scripts/prepare-city-images.mjs <slug> <local-image-file>` to prepare the WebP. The optional `imageUrl` is a direct URL to a cleared, publishable image that the build can fetch if the local image is missing. Commit the image and brief with the page. `pnpm city:images` checks all published cities, and `pnpm build` runs the same check.

### Blog System

- Articles are full TSX components in `src/views/blogg/` using `BlogLayout` wrapper
- Metadata in `src/data/blog-posts.ts` (BlogPost interface)
- Import map in `app/blogg/[slug]/page.tsx` maps slugs to components
- **Auto-generation:** `scripts/generate-article.mjs` calls Codex API with web search
- **Weekly cron:** `.github/workflows/article.yml` — every Wednesday 09:00 CET, commits and pushes automatically

**Adding a new article requires updating 3 files:**
1. Create TSX component in `src/views/blogg/`
2. Add metadata to `src/data/blog-posts.ts`
3. Add import + mapping to `app/blogg/[slug]/page.tsx`

(Sitemap auto-generates from `blog-posts.ts` via `app/sitemap.ts`)

### Landing Pages

- **Routes:** `/lp/husagare` (renders the full `PropertyIntakeForm`), `/lp/korttidsboende`, `/lp/corporate-housing` — isolated pages without Header/Footer/navigation
- **Components:** `src/components/lp/` (LpKorttidsboendeForm, LpCorporateForm)
- **Tracking:** UTM capture (`src/hooks/use-utm-capture.ts`) + Facebook Pixel (`src/hooks/use-facebook-pixel.ts`, loaded via `NEXT_PUBLIC_FB_PIXEL_ID` env var)
- **SEO protection:** noindex meta + `robots.txt Disallow: /lp/` + no internal links

### SEO & GEO

- **Metadata:** `src/lib/metadata.ts` — `buildMetadata()` helper generates Next.js Metadata objects. Used in all `page.tsx` files.
- **JSON-LD:** `src/components/SEO.tsx` — Compatibility wrapper that only renders `<script type="application/ld+json">`. Used inside page components for structured data.
- **Sitemap:** `app/sitemap.ts` — Auto-generates from cities + blog-posts data at build time
- `public/llms.txt` — AI-readable company info for LLM crawlers (ChatGPT, Perplexity, Codex)
- `public/robots.txt` — Allows all bots including AI crawlers

**Important:** Do NOT use `motion.h1` or `motion.h2` for headings — Framer Motion's `initial={{ opacity: 0 }}` renders `style="opacity:0"` in SSG output, making headings invisible to crawlers. Use plain `<h1>`/`<h2>` elements instead.

### UI Stack

- **shadcn/ui** components in `src/components/ui/` (configured via `components.json`)
- **Tailwind CSS** with custom Nordic color palette (`nordic-100` through `nordic-900`), accent `#ff6300`
- **Fonts:** Inter (sans), Montserrat (heading), Playfair Display (display) — loaded via `next/font/google`
- **Radix UI** primitives underneath shadcn
- **Framer Motion** for animations (but NOT on h1/h2 — see SEO note above)
- **Sonner** for toasts
- `cn()` from `src/lib/utils.ts` for merging Tailwind classes

All client-side components must have `'use client'` directive at the top.

### Forms

React Hook Form + Zod validation. Forms POST to FormSubmit.co (`https://formsubmit.co/ajax/kajsa@stayonsite.se`). See `src/components/inquiry/` and `src/components/homeowner/` for patterns.

### State Management

- **React Query** (`@tanstack/react-query`) for async/server state
- **React Context** for language only
- No global state library

### Path Alias

`@/*` maps to `src/*` (configured in tsconfig).

### Environment Variables

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_FB_PIXEL_ID` | Vercel | Facebook Pixel for landing pages |
| `ANTHROPIC_API_KEY` | GitHub Secret | Article auto-generation |
| `NOTION_TOKEN` | `.env` + GitHub Secret | CRM reads/writes |
| `NOTION_STANDUPS_PAGE_ID` | `.env` + GitHub Secret | Standup Notion page |
| `CRM_AGENT_TOKEN` | `.env.local` + Vercel | Mac-agenten (iMessage) mot `/api/crm/*/agent` |
| `CRM_MCP_TOKEN` | `.env.local` + Vercel | MCP-servern `/api/mcp` — läsverktyg (se `docs/mcp.md`) |
| `CRM_MCP_WRITE_TOKEN` | `.env.local` + Vercel | MCP-servern — läs + icke-destruktiva skrivverktyg |
| `BING_WEBMASTER_API_KEY` | `.env.local` | Bing Webmaster API — statistik via `node --env-file=.env.local scripts/bing-stats.mjs` |

## Team & Operations

- **`/standup`** — Veckovis team-standup: laser CRM (compact), kor 3 agenter parallellt, ger Kajsa en att-gora-lista
- **`TEAM.md`** — Komplett teamstruktur, kanaler, budget och automationsplan
- **`standups/`** — Veckoprotokoll sparas har automatiskt
- **CRM-script:** `scripts/read-notion-context.mjs` (`--compact` for ~2KB sammanfattning, utan flagga for full JSON)
- **Notion-push:** `scripts/push-to-notion.mjs` (markdown -> Notion page)

### CRM-statusregel for Codex

- Nar Kajsa ber Codex lasa eller andra nagot i CRM ska Codex alltid redovisa vilka poster som berors och foresla konkreta status-/uppfoljningsandringar for dem.
- Efter att Codex har hjalpt till att svara en uthyrare som registrerat sin bostad ska Codex alltid fraga Kajsa om den oppna uthyrarkontakten ska klarmarkeras (`bekraftad`/avslutad), ligga kvar i dialog eller fa ett nytt uppfoljningsdatum.
- Samma regel galler befintliga SMS-tradar: om Codex ser att Kajsa har svarat en CRM-kontakt ska Codex lyfta den berorda uppfoljningen och fraga om den ska stangas, ligga kvar i dialog eller planeras om.
- Codex far inte tyst klarmarkera eller ta bort poster ur en CRM-ko. Be om Kajsas klartecken innan statusen andras, om hon inte redan uttryckligen har bett om just den statusandringen i samma uppdrag.

## SEO Intelligence

Senast uppdaterad: 2026-02-07. Kalla: Sem-projektet (SEO keyword pipeline).

### Affarkontext

Kajsas fokus ar **projekt utanfor storstaderna** — bast marginal i mindre stader. Storstadssokord (Stockholm, Goteborg) ar bra for trovardighet men de mindre staderna (Boden, Oskarshamn, Saffle, Gavle, Lulea) ar affarskritiska.

All text pa sajten maste vara **trovarding och professionell** — inga generiska AI-formuleringar, inga overdrifter, ingen skojarton.

### Konkurrenter

- **forenom.com**: 965 sokord, snittpos 30 (dominant, lagenhetshotell-profil)
- **guestit.se**: 835 sokord, snittpos 42 (stark bloggstrategi)
- **foretagsbostader.se**: 344 sokord, snittpos 50 (ager "foretagsbostader")
- **corporate-apartments.se**: 128 sokord, snittpos 51 (bygg & entreprenad, direkt konkurrent)
- **rentaborg.com**: 97 sokord, snittpos 49 (corporate housing)

### Gap-sokord (topp-prioritet)

**Affarskritiska stader:** Boden ("boende boden" 320/man), Lulea ("boende lulea" 880/man), Oskarshamn ("boende oskarshamn" 480/man)

**Statiska sidor:** `/for-foretag` -> "foretagsbostader" (590/man), "projektboende" (70/man). `/for-husagare` -> "hyra ut hus till foretag" (260/man)

### Bing & IndexNow

- Bing-profilen (2026-08-03): positionerna är bra (topp 1–9) men visningarna få — gapet är inlänkar/auktoritet, inte on-page. Regel-/lagändringsinnehåll (privatuthyrningslagen, blockhyra) driver ~43 % av Bing-synligheten.
- IndexNow pingas automatiskt: `.github/workflows/indexnow.yml` (push till main) + eget steg i `article.yml` (dess `GITHUB_TOKEN`-push triggar inte andra workflows). Manuellt: `pnpm indexnow`.
- Bing-statistik: `node --env-file=.env.local scripts/bing-stats.mjs` (BWT-webben är inte åtkomlig från Chrome-kontot — gå via API:t).

### Textriktlinjer

- Anvand sokord **naturligt** i text, inte stuffat
- Skriv som ett seriest B2B-bolag, inte en annons
- Konkreta siffror > vaga loften ("svar inom 24h" > "snabb service")
- Namn specifika projekt/industrier per stad for trovardighet

## Deployment

- **Vercel project:** `stayonsite` (NOT `stayonsite-quick-lodgings-finder`)
- **GitHub repo:** `kajsa-git/stayonsite`
- Auto-deploys on push to `main`. Security headers in `vercel.json`.
- Domain: **stayonsite.se** (redirects to www.stayonsite.se)
- `npx vercel --prod` deploys to a separate project — always use `git push` for production deploys.
