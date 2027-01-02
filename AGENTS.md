<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Quovra Project Guide

**Quovra** (*Questions. Understanding. Opinions. Voices. Reasoning. AI.*) is a Next.js 16 (App Router) full-stack community Q&A platform with MongoDB (Mongoose) and streaming Gemini AI replies.

### Brand Identity
- **Brand:** **Quovra** — memorable standalone product identity
- **Primary tagline:** **Discover. Discuss. Connect.** — community-first (what users do)
- **Brand statement:** **Where human curiosity meets AI intelligence.** — platform differentiator
- **Acronym:** **Q**uestions · **U**nderstanding · **O**pinions · **V**oices · **R**easoning · **A**I
- Keep UI messaging community-focused with AI as the helpful differentiator.

### Technical Stack & Conventions
- **Stack:** Next.js 16 (Turbopack), React 19, TypeScript, Tailwind CSS v4, Mongoose 8, `@google/genai`
- **Database:** `lib/db.ts` connects via `DATABASE_URL` and defaults `dbName` to `process.env.DATABASE_NAME || "quovra"`
- **Auth:** JWT (`JWT_SECRET`) via `lib/auth.ts` with bcrypt password hashing and server-side ownership checks on mutating routes
- **AI Streaming:** `POST /api/ai/answer` uses `generateContentStream()` over a `ReadableStream` (`Content-Type: text/plain; charset=utf-8`), paired with `components/AiAnswerPanel.tsx`
- **Theme:** Indigo-to-cyan gradient (`#4F46E5 → #0891B2`) via `.bg-qovra` / `.text-qovra` in `app/globals.css` and standalone logo at `app/icon.svg`
- **SEO:** `app/layout.tsx` (metadata + JSON-LD), `app/opengraph-image.tsx`, `app/robots.ts`, `app/sitemap.xml/route.ts` + `app/sitemaps/` (topic-specific sitemap index), `app/manifest.ts`
- **Checks:** run `npm run typecheck && npm run lint && npm run build` before committing
- **UI Change Review (Required):** after any UI or layout change, verify it visually in the live localhost UI (`http://localhost:3000`) on **both desktop (`1440×900`) and mobile (`375×812` + `320px` horizontal overflow check)** — checking alignment, spacing, wrapping, contrast, zero flash on reload, and console/hydration cleanliness — before finishing or asking to push.
- **Pre-Push Review (Required):** before asking to push or pushing any approved changes, inspect the **final built output** served to search engines and crawlers:
  - Built HTML in `.next/server/app/` (`<title>`, `<meta name="description">`, canonical URLs, Open Graph image, `theme-color`, JSON-LD, `noindex` on private routes like `/saved`, `/ask`, `/auth`)
  - `robots.txt` rules (disallowing `/api/`, `/auth`, `/saved` and linking the sitemap index)
  - Sitemap index (`/sitemap.xml`) and child sitemaps (`/sitemaps/pages.xml`, `/sitemaps/topics.xml`, `/sitemaps/topics/[slug]`)
  - `manifest.webmanifest`, favicon/OG image, and no broken internal links or stray console/build errors
  - Update `docs/ARCHITECTURE.md` whenever routes, limits, schemas, auth, AI flows, or major components change
- **Git Workflow:** **Do NOT commit or push until explicitly approved by the user.**
- **Naming Convention:** use **Types** for post formats (`Questions`, `Discussions`, `Articles`, `Guides`, `Reviews`, `Creative`) and **Topics** for `#hashtag` subjects (`/topics`, `/topics/[slug]`)
- **Icons & Images:** use `lucide-react` for UI icons (no inline `<svg>` in app/component code) and `<BrandLogo />` (`next/image`) for `/icon.svg`
- **Secrets:** never commit `.env` or echo secret values (`DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`)

