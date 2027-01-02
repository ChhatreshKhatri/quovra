# Quovra — Complete Architecture & Engineering Guide

> **Q**uestions · **U**nderstanding · **O**pinions · **V**oices · **R**easoning · **A**I  
> **Tagline:** *Discover. Discuss. Connect.* — *Where human curiosity meets AI intelligence.*  
> **Live:** `https://quovra.chhatreshkhatri.com` · **Repo:** `D:\Code\Projects\quovra`

---

## Table of Contents

1. [High-Level Architecture](#1-high-level-architecture)
2. [Tech Stack & Environment Variables](#2-tech-stack--environment-variables)
3. [Naming Convention (Types vs. Topics)](#3-naming-convention-types-vs-topics)
4. [Folder & Route Structure](#4-folder--route-structure)
5. [Database Layer (MongoDB + Mongoose)](#5-database-layer-mongodb--mongoose)
6. [API Reference (16 Endpoints)](#6-api-reference-16-endpoints)
7. [Authentication, Cookies & Cross-Tab Sync](#7-authentication-cookies--cross-tab-sync)
8. [Gemini AI System](#8-gemini-ai-system)
9. [Content Moderation & Safety](#9-content-moderation--safety)
10. [UI Components & Layout Architecture](#10-ui-components--layout-architecture)
11. [Infinite Scroll, Live Refresh & Saved Posts](#11-infinite-scroll-live-refresh--saved-posts)
12. [SEO, Metadata & Topic-Specific Sitemaps](#12-seo-metadata--topic-specific-sitemaps)
13. [Error Handling & Rate Limiting](#13-error-handling--rate-limiting)
14. [Will This Platform Work? Honest Readiness Review](#14-will-this-platform-work-honest-readiness-review)

---

## 1. High-Level Architecture

Quovra is a single Next.js 16 (App Router) full-stack application using **Turbopack**, **MongoDB Atlas (Mongoose 8)**, and **Google Gemini (`@google/genai`)** with streaming responses.

```mermaid
flowchart LR
  Browser["Browser (React 19 + Tailwind v4)"]
  AppRouter["Next.js 16 App Router<br/>app/(main) + standalone pages"]
  API["API Route Handlers<br/>/api/* (Node.js runtime)"]
  Mongo["MongoDB Atlas<br/>users & questions collections"]
  Gemini["Google Gemini API<br/>gemini-3.5-flash-lite"]
  LocalStorage["Browser localStorage<br/>Saved posts, draft, hero state"]

  Browser -->|SSR / Client Nav| AppRouter
  Browser -->|fetch / ReadableStream| API
  Browser <-->|BroadcastChannel + storage| LocalStorage
  API -->|Mongoose cached conn| Mongo
  API -->|generateContent / Stream| Gemini
```

### Core Design Principles
- **One unified content model:** Questions, Discussions, Articles, Guides, Reviews, and Creative writing all live in the same `posts` MongoDB collection differentiated by `postType`.
- **Persistent shell:** Every main page shares `app/(main)/layout.tsx` (`<Sidebar />` stays mounted across route changes with zero layout shift).
- **AI assists, never impersonates:** AI answers and summaries are clearly labeled and separated from human replies. Every AI endpoint requires a signed-in user.
- **Zero-migration evolution:** Existing MongoDB field names (`questionTags`, `questionTitle`, `questionBody`, `answer`) were preserved while evolving UI labels and canonical URLs.

---

## 2. Tech Stack & Environment Variables

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js `16.5.3` (App Router, Turbopack) |
| UI & Styling | React `19.3.1`, Tailwind CSS `4.3.5`, `lucide-react` |
| Language | TypeScript `5.9.3` (`npm run typecheck`) |
| Database | MongoDB Atlas via Mongoose `8.24.15` |
| Auth | `jsonwebtoken` (7-day JWT) + `bcryptjs` |
| AI | `@google/genai` (default model: `gemini-3.5-flash-lite`) |
| Hosting | Vercel (`https://quovra.chhatreshkhatri.com`) |

### Required Environment Variables (`.env`)
| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | MongoDB connection string |
| `DATABASE_NAME` | Optional DB name (defaults to `"quovra"`) |
| `JWT_SECRET` | Secret key used to sign/verify 7-day JWT tokens |
| `GEMINI_API_KEY` | Google Gemini API key for streaming answers, summaries, polish, and translation |
| `GEMINI_MODEL` | Optional override (defaults to `gemini-3.5-flash-lite`) |
| `NEXT_PUBLIC_SITE_URL` | Canonical public URL (`https://quovra.chhatreshkhatri.com`) |

> Never commit `.env` or echo secret values in logs or code.

---

## 3. Naming Convention (Types vs. Topics)

Quovra uses two clear, non-overlapping concepts:

| Concept | Meaning | Examples | Where It Lives |
| :--- | :--- | :--- | :--- |
| **Types** | *How* a post is formatted | `Questions`, `Discussions`, `Articles`, `Guides`, `Reviews`, `Creative` | `lib/postTypes.ts`, sidebar `BROWSE`, gradient filter pills |
| **Topics** | *What* a post is about | `#nextjs`, `#productivity`, `#ai-tools`, `#community`, `#apps` | `lib/topics.ts`, `/topics`, `/topics/[slug]`, black filter pills |

Internal DB fields (`questionTags`, `tags`) keep their original names so no database migration is needed.

---

## 4. Folder & Route Structure

```text
quovra/
├── app/
│   ├── (main)/                    # Route group WITH persistent <Sidebar />
│   │   ├── layout.tsx             # mx-auto flex max-w-7xl gap-6 px-3 py-4 sm:px-4 sm:py-6
│   │   ├── page.tsx               # / (Community feed + Hero + RightRail)
│   │   ├── questions/             # /questions, /questions/[id], /questions/[id]/[slug]
│   │   ├── discussions/           # /discussions, /discussions/[id], /discussions/[id]/[slug]
│   │   ├── articles/              # /articles, /articles/[id], /articles/[id]/[slug]
│   │   ├── guides/                # /guides, /guides/[id], /guides/[id]/[slug]
│   │   ├── reviews/               # /reviews, /reviews/[id], /reviews/[id]/[slug]
│   │   ├── creative/              # /creative, /creative/[id], /creative/[id]/[slug]
│   │   ├── topics/                # /topics & /topics/[slug] (+ layout.tsx metadata)
│   │   ├── explore/               # /explore (trending topics, featured guides, popular posts)
│   │   ├── search/                # /search (dedicated search results for Ctrl+K / Enter)
│   │   ├── saved/                 # /saved (auth-scoped local saved posts, noindex)
│   │   ├── ask/                   # /ask (unified Create editor, noindex)
│   │   ├── how-it-works/          # /how-it-works (platform guide)
│   │   └── users/[id]/            # /users/[id] (profile, bio, topics, activity)
│   ├── auth/                      # /auth (standalone sign-in/sign-up, no sidebar, noindex)
│   ├── privacy/                   # /privacy (standalone)
│   ├── terms/                     # /terms (standalone)
│   ├── not-found.tsx              # Branded light-mode 404 page (noindex)
│   ├── api/                       # 16 REST & streaming route handlers
│   ├── sitemap.xml/route.ts       # Dynamic sitemap index
│   ├── sitemaps/                  # pages.xml, topics.xml, topics/[slug]
│   ├── robots.ts                  # /robots.txt
│   ├── manifest.ts                # /manifest.webmanifest
│   ├── opengraph-image.tsx        # Dynamic OG preview image
│   ├── icon.svg                   # Standalone Quovra logo icon
│   ├── layout.tsx                 # Root HTML, Inter font, JSON-LD, AuthProvider, Navbar
│   └── globals.css                # Tailwind v4, theme tokens, .bg-qovra, .no-scrollbar, .scroll-fade-r
├── components/                    # 15 reusable UI components
├── lib/                           # DB, auth, AI/safety helpers, hooks, models, constants
├── docs/screenshots/              # README WebP screenshots
├── next.config.ts                 # Permanent redirects (/tags → /topics, /sitemap-index.xml → /sitemap.xml)
├── AGENTS.md                      # AI agent rules, brand guide, pre-push SEO review checklist
├── README.md                      # Public repo overview
└── TODO.md                        # Planned roadmap items
```

**Why `(main)` matters:** Next.js route groups wrapped in parentheses **do not affect URLs**. Every page inside `app/(main)/` shares the exact same mounted `<Sidebar />` and `<main>` container — zero remounting, zero scroll reset, zero horizontal/vertical shift when switching routes.

---

## 5. Database Layer (MongoDB + Mongoose)

Connection caching in [db.ts](file:///D:/Code/Projects/quovra/lib/db.ts) stores the Mongoose connection on `globalThis._quovraMongoose` so hot reloads and serverless invocations reuse connections instead of opening new pools.

```mermaid
erDiagram
  USERS {
    ObjectId _id
    string name
    string username "optional unique @handle (3-24 chars)"
    string email
    string password "bcrypt hash"
    string about
    string[] tags "interest topics (up to 8)"
    string[] savedPosts "private saved post IDs (up to 200)"
    Date joinedOn
  }

  QUESTIONS {
    ObjectId _id
    string questionTitle
    string questionBody
    string[] questionTags "post topics (up to 5)"
    number noOfAnswers
    string[] upVote "user IDs"
    string[] downVote "user IDs"
    string userPosted "author display name"
    string userId "author ObjectId string"
    Date askedOn
    boolean pinned "official Start Here guides"
    boolean isOfficial "Quovra Team badge"
    string postType "question|discussion|blog|guide|review|poem"
    string language "ISO code (default: en)"
    number rating "optional 1-5 rating for reviews"
    string coverImage "optional https cover URL for articles"
    Answer[] answer "embedded subdocuments"
  }

  ANSWERS {
    ObjectId _id
    string answerBody
    string userAnswered
    string userId
    Date answeredOn
  }

  USERS ||--o{ QUESTIONS : "authors"
  QUESTIONS ||--o{ ANSWERS : "embeds"
```

### Models
- **[Question.ts](file:///D:/Code/Projects/quovra/lib/models/Question.ts):** Unified collection `"questions"`. Replies are **embedded** inside `answer[]` for single-query thread reads.
- **[User.ts](file:///D:/Code/Projects/quovra/lib/models/User.ts):** Collection `"users"`. Public responses always pass through `toPublicUser()` in `lib/auth.ts`, which strips `password` and optionally omits `email`.

---

## 6. API Reference (16 Endpoints)

### Content & Threads (`/api/questions/*`)
| Method | Route | Auth | Purpose |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/questions/get` | Public | Returns all posts sorted by `askedOn` desc |
| `GET` | `/api/questions/[id]` | Public | Fetch single post with embedded replies |
| `POST` | `/api/questions/Ask` | **Yes** | Create a new post (validates `postType`, moderation, required topic) |
| `DELETE` | `/api/questions/delete/[id]` | **Owner** | Delete a post owned by the authenticated user |
| `PATCH` | `/api/questions/vote/[id]` | **Yes** | Toggle upvote / downvote for `userId` |

### Replies (`/api/answer/*`)
| Method | Route | Auth | Purpose |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/answer/post/[id]` | **Yes** | Append a reply and increment `noOfAnswers` |
| `DELETE` | `/api/answer/delete/[id]` | **Owner** | Remove a reply owned by the authenticated user |

### Users & Auth (`/api/user/*`)
| Method | Route | Auth | Purpose |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/user/signup` | Public* | Register account, bcrypt hash, moderation check, issue JWT + cookie |
| `POST` | `/api/user/login` | Public* | Verify email or `@username` credentials, issue 7-day JWT + `HttpOnly` cookie |
| `POST` | `/api/user/logout` | Public | Clear `HttpOnly` `quovra_token` cookie (`maxAge: 0`) |
| `GET` | `/api/user/getAllUsers` | Public | Return public user profiles (no password/email) |
| `GET` | `/api/user/me` | **Yes** | Verifies the signed-in account still exists in MongoDB; clears cookie & returns `401` if deleted |
| `PATCH` | `/api/user/update/[id]` | **Owner** | Update profile name, unique `@username`, bio, and interest topics |
| `PATCH` | `/api/user/change-password` | **Yes** | Verifies current password, updates bcrypt hash, invalidates old sessions, refreshes current JWT |
| `POST/PATCH` | `/api/user/change-email` | **Yes** | Sends 6-digit OTPs to **both** old & new emails, then swaps email (30-day cooldown) |
| `DELETE` | `/api/user/delete` | **Yes** | Password-confirmed permanent account deletion (rate-limited `3 / min`, clears cookie) |
| `GET` | `/api/user/saved` | **Yes** | Fetch saved post IDs (or `?full=1` for saved posts in newest-first order) |
| `PATCH` | `/api/user/saved` | **Yes** | Atomically toggle a post ID via `$addToSet` / `$pull` (max 200) |
| `DELETE` | `/api/user/saved` | **Yes** | Clear all saved posts for the authenticated user |
| `PATCH` | `/api/user/topics` | **Yes** | Atomically follow/unfollow a topic via `$addToSet` / `$pull` on `User.tags` (max 8) |
| `POST` | `/api/auth/forgot-password` | Public* | Sends 1-hour one-time password reset link via Resend (generic response prevents enumeration) |
| `POST` | `/api/auth/reset-password` | Public* | Consumes SHA-256 hashed one-time token & updates bcrypt password |
| `POST` | `/api/auth/verify-email` | Public | Consumes 24-hour SHA-256 hashed verification token |
| `POST` | `/api/auth/resend-verification` | **Yes*** | Sends fresh 24-hour verification link to signed-in user |

*\*Rate-limited via `lib/rateLimit.ts` (sliding window per IP).*

### AI Endpoints (`/api/ai/*`) — All Login-Gated (`401` if signed out)
| Method | Route | Response | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/answer` | `text/plain` stream | Generates streaming AI answer via `generateContentStream()` |
| `POST` | `/api/ai/summarize` | JSON | Summarizes community replies (key takeaways, perspectives, disagreements) |
| `POST` | `/api/ai/assist` | JSON | `improve_title`, `improve_clarity`, `suggest_topics`, and inline reply/bio polish |
| `POST` | `/api/ai/translate` | JSON | On-demand post translation while preserving original text |

---

## 7. Authentication, Cookies & Cross-Tab Sync

```mermaid
sequenceDiagram
  participant Tab1 as Tab 1
  participant Tab2 as Tab 2
  participant Auth as AuthProvider
  participant API as /api/user/*

  Tab1->>API: POST /api/user/login (or signup)
  API-->>Tab1: { result, token } + Set-Cookie: quovra_token (HttpOnly)
  Tab1->>Auth: Save session in localStorage
  Auth-->>Tab2: BroadcastChannel("quovra-auth") + storage event
  Tab2->>Auth: Immediately updates UI to signed-in

  Tab1->>API: POST /api/user/logout
  API-->>Tab1: Clears quovra_token cookie (maxAge: 0)
  Tab1->>Auth: Clears localStorage
  Auth-->>Tab2: BroadcastChannel("quovra-auth") → signed out everywhere
```

- **Dual server auth ([auth.ts](file:///D:/Code/Projects/quovra/lib/auth.ts)):** `getAuthUserId()` checks `Authorization: Bearer <token>` first, then falls back to the `HttpOnly` `quovra_token` cookie (`SameSite=Lax`, `Secure` in prod).
- **Cross-tab consistency ([AuthProvider.tsx](file:///D:/Code/Projects/quovra/components/AuthProvider.tsx)):** Signing in or out in one tab immediately updates every other open tab via `BroadcastChannel("quovra-auth")` plus the `storage` event fallback.
- **Transactional email (`lib/email.ts`):** Uses **Resend** (`https://api.resend.com/emails`) when `RESEND_API_KEY` is set (free tier: 3,000 emails/mo to any recipient) and automatically falls back to **Cloudflare Email Sending REST API** when only `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_EMAIL_API_TOKEN` are set. Sender: `noreply@quovra.chhatreshkhatri.com`. Tokens/OTPs are generated with `crypto` and stored as SHA-256 hashes (never plaintext).
- **No accidental guest AI usage:** All `/api/ai/*` routes reject unauthenticated calls with `401 Unauthorized`.

---

## 8. Gemini AI System

- **Default model:** `gemini-3.5-flash-lite` (fast, low-cost; overridable via `GEMINI_MODEL`).
- **Streaming answers ([AiAnswerPanel.tsx](file:///D:/Code/Projects/quovra/components/AiAnswerPanel.tsx)):** Uses `fetch()` + `response.body.getReader()` to render tokens incrementally inside a clearly labeled AI card separate from community replies.
- **Thread summaries ([ThreadSummary.tsx](file:///D:/Code/Projects/quovra/components/ThreadSummary.tsx)):** Summarizes human replies on demand with structured sections (key takeaways, perspectives, disagreements).
- **Inline writing polish ([SmartInput.tsx](file:///D:/Code/Projects/quovra/components/SmartInput.tsx), [SmartTextarea.tsx](file:///D:/Code/Projects/quovra/components/SmartTextarea.tsx)):** Offers non-destructive preview → *Apply / Try again / Dismiss*. Users always stay in control — inputs are never overwritten automatically.
- **Draft assistant (`/ask`):** Inline **`Suggest topics`** button directly under the Topics field recommends existing Quovra topics (`+ #topic` pills), matching inline **`Polish with AI`** on Title and Details. Similar-discussion lookup runs live under Title using local search matching.

---

## 9. Content Moderation & Safety

- **`lib/moderation.ts`:** Validates usernames, emails, titles, bodies, replies, and topics for profanity/vulgarity (English & Hindi awareness) before saving.
- **Ownership enforcement:** Delete/update routes compare JWT `userId` against document `userId` on the server — never trusting client IDs alone.
- **HTML safety:** User content renders through `MarkdownText.tsx` safely without raw HTML injection.

---

## 10. UI Components & Layout Architecture

| Component | Role |
| :--- | :--- |
| [Navbar.tsx](file:///D:/Code/Projects/quovra/components/Navbar.tsx) | Sticky header (`h-14 sm:h-16`), `Ctrl/Cmd+K` search trigger, desktop **`+ Create`** → `× Close` dropdown (`min-w-[92px]`, zero shift), profile avatar menu, floating 5-icon mobile dock with upward-opening **Create** sheet (shared `CreateMenuItems`, fits down to `320px`) |
| [Sidebar.tsx](file:///D:/Code/Projects/quovra/components/Sidebar.tsx) | Sticky desktop left navigation (`w-44`), primary links + Browse **Types**, hides `Saved` when signed out, independent scroll with `.no-scrollbar` |
| [RightRail.tsx](file:///D:/Code/Projects/quovra/components/RightRail.tsx) | Sticky desktop right rail on `/` (Trending topics, AI info card, guidelines), independent scroll with `.no-scrollbar` |
| [PostsFeed.tsx](file:///D:/Code/Projects/quovra/components/PostsFeed.tsx) | Reusable feed for `/`, `/questions`, `/discussions`, `/articles`, `/guides`, `/reviews`, `/creative`. Dynamic sort tabs (`Latest · Top · Unanswered / No replies / Most discussed`), gradient **Type** chips, black **Topic** chips, `.scroll-fade-r` mobile fade |
| [PostCard.tsx](file:///D:/Code/Projects/quovra/components/PostCard.tsx) | Stretched-link clickable card with author, `Official` badge, read time, Type badge, excerpt, topic chips, vote/reply counts |
| [PostDetailClient.tsx](file:///D:/Code/Projects/quovra/components/PostDetailClient.tsx) | Full thread view with voting, Save/Copy actions, canonical slug URL auto-sync (`window.history.replaceState`), AI Answer panel, Thread Summary, and reply editor |
| [CommandSearch.tsx](file:///D:/Code/Projects/quovra/components/CommandSearch.tsx) | `Ctrl/Cmd + K` quick search modal (`Enter` without highlighted row opens `/search?q=...`, `#topic` filters topics) |
| [FeedFooter.tsx](file:///D:/Code/Projects/quovra/components/FeedFooter.tsx) | Renders `"Load more (N remaining)"` or **`"You're all caught up"`** consistently across all feeds |
| [BrandLogo.tsx](file:///D:/Code/Projects/quovra/components/BrandLogo.tsx) | Renders `/icon.svg` via `next/image` (no inline `<svg>` in app code) |
| [MarkdownText.tsx](file:///D:/Code/Projects/quovra/components/MarkdownText.tsx) | Formats Markdown content and preserves line breaks for creative writing |
| [SmartInput.tsx](file:///D:/Code/Projects/quovra/components/SmartInput.tsx) / [SmartTextarea.tsx](file:///D:/Code/Projects/quovra/components/SmartTextarea.tsx) | Inputs with inline AI polish button and preview modal |
| [AiAnswerPanel.tsx](file:///D:/Code/Projects/quovra/components/AiAnswerPanel.tsx) / [ThreadSummary.tsx](file:///D:/Code/Projects/quovra/components/ThreadSummary.tsx) | Dedicated, clearly labeled AI panels |
| [AuthProvider.tsx](file:///D:/Code/Projects/quovra/components/AuthProvider.tsx) | Client auth context + cross-tab sync |

### Layout Stability Guarantees
- `html { scrollbar-gutter: stable; }` in [globals.css](file:///D:/Code/Projects/quovra/app/globals.css) prevents horizontal jumps between short and tall pages.
- Every route inside `app/(main)/` fills `min-w-0 flex-1` inside the single `max-w-7xl` container (`0px` shift verified in Chrome across `/`, `/questions`, `/search`, `/topics`).

---

## 11. Infinite Scroll, Live Refresh & Saved Posts

- **`useInfiniteScroll` ([useInfiniteScroll.ts](file:///D:/Code/Projects/quovra/lib/useInfiniteScroll.ts)):** Shared `IntersectionObserver` hook (`rootMargin: "240px"`), paired with [FeedFooter.tsx](file:///D:/Code/Projects/quovra/components/FeedFooter.tsx). Wired into `PostsFeed`, `/search` (posts + topics), `/topics/[slug]`, and `/saved`.
- **`useLiveRefresh` ([useLiveRefresh.ts](file:///D:/Code/Projects/quovra/lib/useLiveRefresh.ts)):** Periodically polls active views (e.g., 15s) and refreshes on tab focus so edits from other users/devices appear automatically.
- **DB-synced Saved posts ([saved.ts](file:///D:/Code/Projects/quovra/lib/saved.ts)):** Stored privately on `User.savedPosts` in MongoDB (atomic `$addToSet` / `$pull`, capped at `200`, never exposed in public profiles) with an optimistic `localStorage` cache (`quovra-saved:<userId>`) for instant UI feedback and rollback on error. `/saved` fetches only saved posts via `GET /api/user/saved?full=1`.

---

## 12. SEO, Metadata & Topic-Specific Sitemaps

- **Per-type canonical URLs ([slug.ts](file:///D:/Code/Projects/quovra/lib/slug.ts)):**
  - `/questions/[id]/[slug]`
  - `/discussions/[id]/[slug]`
  - `/articles/[id]/[slug]`
  - `/guides/[id]/[slug]`
  - `/reviews/[id]/[slug]`
  - `/creative/[id]/[slug]`
  - Missing/outdated slugs auto-update cleanly in the address bar without reloading.
- **SSR Metadata ([postMetadata.ts](file:///D:/Code/Projects/quovra/lib/postMetadata.ts)):** Every post detail route exports `generateMetadata()` for proper titles, descriptions, OG tags, and canonicals.
- **Topic-Specific Sitemap Index:**
  - `/sitemap.xml` → index pointing to:
    - `/sitemaps/pages.xml` (static core routes)
    - `/sitemaps/topics.xml` (topic landing pages)
    - `/sitemaps/topics/[slug]` (posts grouped by topic)
  - `/sitemap-index.xml` permanently redirects (`301`) to `/sitemap.xml`.
- **Robots & Privacy:**
  - `robots.txt` allows `/`, disallows `/api/`, `/auth`, `/saved`, and links `/sitemap.xml`.
  - `/saved`, `/ask`, and `/auth` explicitly emit `noindex, nofollow`.
- **Manifest & Structured Data:**
  - `/manifest.webmanifest` (`theme_color: #4f46e5`, `background_color: #f6f7fb`, icon `/icon.svg`).
  - Root `JSON-LD` `WebSite` schema with `SearchAction` pointing to `/search?q={search_term_string}`.

---

## 13. Validation Limits, Error Handling & Rate Limiting

- **Central limits (`lib/constants.ts`):** `maxTitleChars: 180`, `maxBodyChars: 10,000`, `maxReplyChars: 5,000`, `maxTopicChars: 40`, `maxPostTopics: 5`, `maxProfileTopics: 8`, `maxSlugChars: 70` — enforced on both client (native `maxLength` + live `X / max` counters) and server (`400 Bad Request`).
- **Graceful slugs (`lib/slug.ts`):** `slugify()` truncates at word boundaries (`-`) before `70` chars and falls back safely to `${base}/${id}` if a title contains no ASCII slug characters.
- **Shared constants:** `STARTER_TOPICS` lives in `lib/constants.ts` and is reused across `PostsFeed` and `RightRail`.
- **`lib/apiError.ts`:** Normalizes API errors into clean JSON messages without leaking stack traces or secrets.
- **`lib/rateLimit.ts`:** Per-instance IP/user sliding-window limiter (`429 Too Many Requests` + `Retry-After`) protecting **all 13 auth, AI, and write endpoints**: auth (`login` 10/m, `signup` 8/m, `forgot-password` 5/m, `reset-password` 8/m, `verify-email` 10/m, `resend-verification` 3/m), AI (`answer` 6/m, `summarize` 6/m, `assist` 15/m, `translate` 12/m), and writes (`Ask` 5/m, `answer/post` 12/m, `vote` 30/m).
- **Graceful UI states:** Loading skeletons, error banners, branded light-mode `app/not-found.tsx`, and empty states with clear CTAs across feeds, detail pages, and AI panels.

---

## 14. Will This Platform Work? Honest Readiness Review

### What Is Strong Right Now (MVP-Ready)
- **Clean, cohesive UX:** Persistent layout, responsive down to `320px`, keyboard-first `Ctrl+K` search, clear **Types + Topics** taxonomy, and consistent Saved/AI controls.
- **Thoughtful AI integration:** Streaming answers, structured summaries, non-destructive polish, login-gating, and low-cost `gemini-3.5-flash-lite`.
- **Strong SEO foundation:** Canonical slug URLs per type, SSR metadata, JSON-LD, topic-specific sitemap index, clean `robots.txt`, and `noindex` on private routes.
- **Good security hygiene:** `HttpOnly` JWT cookies, bcrypt hashing, server-side ownership checks, rate limiting on auth, moderation checks, and zero secrets in git.

### Real Gaps to Address When Growing (Scale & Retention)
1. **Server-side pagination:** `GET /api/questions/get` currently returns all posts in one flat array and fires multiple times per page load (each component fetches separately). Adding `?limit=&cursor=` + shared client caching (e.g., SWR/React Query or a tiny context cache) is the **#1 technical upgrade** once you pass ~100–200 posts.
2. **DB-synced Saved posts & Notifications:** Saved posts currently live in `localStorage` per browser, not in MongoDB (so they don't sync across phone/laptop yet).
3. **Real-time transport (optional):** Polling (`useLiveRefresh`) works great for MVP; WebSockets/SSE/Pusher only matter once traffic grows.
4. **In-memory rate limiting:** `lib/rateLimit.ts` is per-serverless-instance. Moving to Upstash Redis / Vercel KV makes rate limits global across regions.
5. **Product reality (harder than code):** A community platform succeeds on **seed content + repeat contributors + a clear niche**. The tech is already more than good enough to launch and gather real users — the next leverage point is publishing high-signal posts and seeing which **Types** (Questions vs. Guides vs. Reviews) users actually come back for.

---

### Quick Verification Commands
```powershell
Set-Location "D:\Code\Projects\quovra"
npm run typecheck
npm run lint
npm run build
```

> **Remember:** Never commit or push without explicit approval, and always run the Pre-Push Review checklist in [AGENTS.md](file:///D:/Code/Projects/quovra/AGENTS.md#L36-L46) before pushing.
