<h1 align="center">
  <img src="./app/icon.svg" alt="Quovra logo" width="38" height="38" align="absmiddle" />
  &nbsp;Quovra
</h1>

<p align="center">
  <strong>Discover. Discuss. Connect.</strong><br />
  A community for questions, ideas, guides, reviews, and creative writing — enhanced with AI.
</p>

<p align="center">
  <a href="https://quovra.chhatreshkhatri.com"><strong>Live demo</strong></a> ·
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="./docs/ARCHITECTURE.md">Architecture</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white" alt="MongoDB with Mongoose" />
  <img src="https://img.shields.io/badge/AI-Google_Gemini-4285F4?logo=google&logoColor=white" alt="Google Gemini AI" />
</p>

![Quovra homepage and community feed](docs/screenshots/home.webp)

## Features

- **Ask, discuss, and publish** — six content formats in one feed: Questions, Discussions, Articles, Guides, Reviews, and Creative Writing.
- **AI-assisted insights** — streamed Gemini answers, discussion summaries, inline writing polish, topic suggestions, and on-demand translation — always labeled and separated from human replies.
- **Topic-based discovery** — follow `#topics`, browse `/explore` and `/topics`, search instantly with `Ctrl/⌘ + K`, and sync saved posts across devices.
- **Account & security** — sign in with email or unique `@username`, 6-digit OTP email verification, dual-OTP email changes (30-day cooldown), password reset/update, rate limiting, and two-layer content moderation.

## Screenshots

<table width="100%">
  <thead>
    <tr>
      <th width="50%" align="left">Create a post</th>
      <th width="50%" align="left">Quick search (<code>Ctrl/⌘ + K</code>)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td width="50%">
        <img src="./docs/screenshots/create.webp" alt="Quovra post composer with Type selector, Voice & Polish with AI, Similar discussions, and Markdown toolbar" width="100%" />
      </td>
      <td width="50%">
        <img src="./docs/screenshots/search.webp" alt="Quovra quick search command palette" width="100%" />
      </td>
    </tr>
  </tbody>
</table>

### Community replies and Quovra AI

<p align="center">
  <img src="./docs/screenshots/post.webp" alt="Post detail with translation bar, Vote/Save/Share actions, and Quovra AI" width="100%" />
</p>

<table width="100%">
  <thead>
    <tr>
      <th width="50%" align="left">Explore topics</th>
      <th width="50%" align="left">Dynamic type feeds</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td width="50%">
        <img src="./docs/screenshots/topics.webp" alt="Quovra topics directory" width="100%" />
      </td>
      <td width="50%">
        <img src="./docs/screenshots/articles.webp" alt="Quovra Articles feed with dynamic type-specific right rail" width="100%" />
      </td>
    </tr>
  </tbody>
</table>

<table width="100%">
  <thead>
    <tr>
      <th width="50%" align="left">Profile &amp; account settings</th>
      <th width="50%" align="left">Authentication</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td width="50%">
        <img src="./docs/screenshots/profile.webp" alt="Quovra logged-in profile settings with 2-column layout, dual-OTP email change, password update, and delete account" width="100%" />
      </td>
      <td width="50%">
        <img src="./docs/screenshots/auth.webp" alt="Quovra sign in page supporting email or username" width="100%" />
      </td>
    </tr>
  </tbody>
</table>

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS 4, `lucide-react` |
| Backend | Next.js Route Handlers (Node.js runtime) |
| Database | MongoDB Atlas with Mongoose 8 |
| Auth & Email | JWT (`HttpOnly` cookies), `bcryptjs`, Resend (primary) + Cloudflare Email Sending (fallback) |
| AI | Google Gemini (`@google/genai`, `gemini-3.5-flash-lite`) |
| Hosting | Vercel + Cloudflare DNS |

## Architecture

```mermaid
flowchart LR
  UI["React + Tailwind UI"] --> APP["Next.js App Router"]
  APP --> API["Route handlers"]
  API --> DB[("MongoDB Atlas")]
  API --> AI["Google Gemini API"]
  API --> MAIL["Resend / Cloudflare Email"]
```

- **Unified content model:** All six post formats share the `posts` MongoDB collection, distinguished by `postType`.
- **Persistent shell:** Shared `app/(main)/layout.tsx` keeps navigation steady with zero layout shift across routes.
- **Protected writes & AI:** Authenticated endpoints enforce ownership checks, input limits, rate limiting, and moderation.
- **SEO & discovery:** Canonical per-type URLs, SSR metadata, Open Graph images, and topic-specific sitemap index.

For full API routes, database schemas, auth/session hardening, and engineering decisions, see [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

## Run locally

### 1. Clone and install

```bash
git clone https://github.com/ChhatreshKhatri/quovra.git
cd quovra
npm ci
```

### 2. Configure environment

Copy `.env.example` to `.env` (never commit `.env`):

```dotenv
DATABASE_URL=your_mongodb_connection_string
DATABASE_NAME=quovra
JWT_SECRET=your_long_random_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# Optional email OTP providers (Resend primary, Cloudflare fallback)
RESEND_API_KEY=
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_EMAIL_API_TOKEN=
```

### 3. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Verify

```bash
npm run typecheck
npm run lint
npm run build
```

## Project structure

```text
app/
  (main)/         # Home, feeds, /explore, /search, /topics, /saved, /ask, /users/[id]
  api/            # Auth, posts, replies, saved posts, email OTP, and Gemini AI routes
  auth/           # Sign in, sign up, email verification, and password reset
components/       # Shared UI, composer, quick search, skeletons, AI panels
lib/              # DB connection, auth, models, rate limiting, moderation, email
docs/
  ARCHITECTURE.md # Detailed engineering guide
  screenshots/    # Optimized WebP screenshots
```

## Security & privacy

Never commit `.env`, API keys, JWT secrets, or user data. Review AI-generated output before relying on it. This README is a project overview, not a formal security audit.

---

<p align="center">Built with curiosity by <a href="https://chhatreshkhatri.com">Chhatresh Khatri</a></p>
