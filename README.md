<p align="center">
  <img src="./app/icon.svg" alt="Quovra logo" width="64" height="64" />
</p>

<h1 align="center">Quovra</h1>

<p align="center">
  <strong>Discover. Discuss. Connect.</strong> — <em>Where human curiosity meets AI intelligence.</em>
</p>

<p align="center">
  <a href="https://quovra.chhatreshkhatri.com"><strong>Live Demo ↗</strong></a> ·
  <a href="#preview">Preview</a> ·
  <a href="#features">Features</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="./docs/ARCHITECTURE.md">Architecture Guide</a> ·
  <a href="#local-setup">Local Setup</a>
</p>

---

Quovra is a modern, full-stack **AI-enhanced community and content-sharing platform** built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **MongoDB (Mongoose)**, and **Google Gemini (`@google/genai`)**.

It brings together the best parts of community Q&A, long-form publishing, discussions, guides, reviews, and creative writing — with contextual Gemini AI assistance that helps creators and readers without replacing human voices.

> **Q**uestions · **U**nderstanding · **O**pinions · **V**oices · **R**easoning · **A**I

## Preview

<p align="center">
  <img src="./docs/screenshots/home.webp" alt="Quovra home feed showing the grouped sidebar, + Create menu, welcome banner, Start here guides, and community feed" width="100%" />
</p>

| Explore Topics | Post Detail, Translate & Quovra AI |
| --- | --- |
| ![Explore topics directory](./docs/screenshots/topics.webp) | ![Post detail with translation bar, Vote/Save/Share actions, and Quovra AI](./docs/screenshots/post.webp) |

## Features

### Multi-Type Publishing
- Unified content model supporting **Questions**, **Discussions**, **Articles**, **Guides**, **Reviews**, and **Creative Writing**
- Dedicated browse pages: `/questions`, `/discussions`, `/articles`, `/guides`, `/reviews`, and `/creative`
- Global **`+ Create`** menu opening the composer with the chosen type pre-selected (`/ask?type=...`)
- Reading time estimates on non-question posts, preserved line breaks for creative writing, and draft autosaving

### Contextual Gemini AI (`gemini-3.5-flash-lite`)
- **Streaming AI Answers** — Real-time token streaming (`ReadableStream`) grounded in post context, kept visually separate from human replies
- **Discussion Summaries** — Structured streaming summaries highlighting key takeaways, perspectives, disagreements, and helpful replies
- **Full-Context Writing Polish** — Inline **`Voice` + `Polish with AI`** toolbar on titles, post details, replies, and profile bios (sends title, details, and topics as context; always review-first before applying)
- **On-Demand Translation** — Translate posts between English, Hindi, Spanish, French, German, Portuguese, Japanese, and Arabic while preserving Markdown, code blocks, and poetic line breaks (toggle `Original` ↔ `Translated`)
- **Topic Suggestions** — Recommends existing Quovra topics instead of inventing fragmented tags

### Discovery & Navigation
- Keyboard-first **Quick Search** (`Ctrl`/`⌘` + `K`) with relevance ranking and `#topic` filtering; pressing `Enter` opens full results at `/search?q=...`
- Curated **Topics** directory (`/topics`) with descriptions, contributor counts, sorting (`Popular` / `A–Z`), and dedicated landing pages (`/topics/[slug]`)
- **Saved** posts (`/saved`) synced across the Sidebar, profile dropdown, and owner-only profile tab
- Modern responsive UX (down to `320px`) with a persistent **`app/(main)/layout.tsx`** shell (zero layout shift across routes), a **floating bottom navigation bar** on mobile, independent scrollbar-free Sidebars/Right Rail, and **infinite scroll** lazy loading (`useInfiniteScroll` + `FeedFooter`)
- Visibility-aware **live background refresh** so new posts, replies, and votes appear automatically across tabs and devices

### Security, Moderation & Reliability
- **Two-Layer Profanity & Vulgarity Moderation** — Fast local filter + contextual Gemini check on display names, emails, bios, topics, posts, and replies
- **Auth Hardening & Login-Gated AI** — bcrypt password hashing, JWT tokens with `HttpOnly` / `SameSite=Lax` / `Secure` cookies, cross-tab `BroadcastChannel` sign-in/sign-out, server-side `POST /api/user/logout`, IP rate limiting, generic login errors, and auth enforcement on all AI endpoints
- **Graceful API Failure Handling** — Centralized error mapping (`lib/apiError.ts`) with safe HTTP status codes and mid-stream recovery hints

### SEO & Polish
- **Per-Type Canonical URLs** — `/questions/[id]/[slug]`, `/discussions/[id]/[slug]`, `/articles/[id]/[slug]`, `/guides/[id]/[slug]`, `/reviews/[id]/[slug]`, and `/creative/[id]/[slug]` with per-post SSR `generateMetadata`
- **Topic-Specific Sitemap Index** — `/sitemap.xml` lists `/sitemaps/pages.xml`, `/sitemaps/topics.xml`, and one `/sitemaps/topics/[slug].xml` per topic
- Dynamic Open Graph image (`app/opengraph-image.tsx`), `robots.ts`, `manifest.ts`, self-referencing canonical URLs, `noindex` on private/utility pages, and JSON-LD `WebSite` schema
- `lucide-react` icons throughout and `<BrandLogo />` (`next/image`) — zero inline `<svg>` elements in UI code
- Zero-dependency Markdown renderer (`components/MarkdownText.tsx`) for headings, bold text, lists, code blocks, and safe links

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| **Styling & Icons** | Tailwind CSS v4, `lucide-react` |
| **Database** | MongoDB with Mongoose 8 |
| **AI** | Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite`) |
| **Auth** | JWT (`jsonwebtoken`), `bcryptjs`, `HttpOnly` cookies |
| **Hosting** | Vercel (App) + Cloudflare (DNS) |

## Key Routes

| Route | Purpose |
| --- | --- |
| `/` | Unified community feed with `Start here` guides & trending topics |
| `/search` | Full search & explore page with type tabs, sorting, and URL filters |
| `/questions`, `/discussions`, `/articles`, `/guides`, `/reviews`, `/creative` | Dedicated browse pages for each content type |
| `/topics`, `/topics/[slug]` | Curated topic directory and topic-specific feeds |
| `/ask?type=...` | Unified composer with `Type`, `Language`, `Voice`, and AI polish |
| `/questions/[id]/[slug]` *(and matching paths for each type)* | Post detail, voting, Save, Share, Translate, AI answer, summary & replies |
| `/saved` | Saved posts bookmarked in the browser |
| `/users/[id]` | Member profile (`Posts`, `Replies`, owner-only `Saved`) with inline section editing |
| `/auth` | Focused Sign In & Registration experience |
| `/how-it-works`, `/terms`, `/privacy` | Guide and legal pages |

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env`:
   ```env
   DATABASE_URL=mongodb+srv://<username>:<password>@<cluster-url>/quovra?retryWrites=true&w=majority
   DATABASE_NAME=quovra
   JWT_SECRET=<generate-a-long-random-secret>
   GEMINI_API_KEY=<your-google-ai-studio-api-key>
   GEMINI_MODEL=gemini-3.5-flash-lite
   NEXT_PUBLIC_SITE_URL=https://quovra.chhatreshkhatri.com
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```

## Scripts

```bash
npm run dev        # Start dev server (Turbopack)
npm run typecheck  # TypeScript check
npm run lint       # ESLint check
npm run build      # Production build
```

## Documentation

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Complete engineering guide covering the database schema, all 16 API routes, auth & cross-tab sync, Gemini AI pipeline, SEO/sitemaps, and scale readiness.

## Screenshot Layout

Screenshots are stored directly in [`docs/screenshots/`](./docs/screenshots/) as compressed WebP files to keep the repository lightweight. Add new captures (for example `create.webp`, `post.webp`, or `topics.webp`) there and reference them with relative paths.

---

<p align="center">Built with curiosity by <a href="https://chhatreshkhatri.com">Chhatresh Khatri</a></p>
