# Quovra — To Do

Track upcoming improvements and next-phase features here.

## Live Sync & Saved Posts
- [ ] Add visibility-aware live refresh (`useLiveRefresh`) to `/search` and `/users/[id]`
- [ ] Sync **Saved** posts across devices by storing `savedIds` on the MongoDB `User` document (currently scoped per account in `localStorage`)

## SEO & SSR Enhancements
- [ ] Add SSR initial `<h1>` content on client-wrapped `<Suspense>` pages (`/`, `/questions`, `/discussions`, `/articles`, `/guides`, `/reviews`, `/creative`, `/search`)
- [ ] Add dynamic `generateMetadata` for `/topics/[slug]` and `/users/[id]`

## Authentication & Security
- [ ] Connect transactional email provider (Resend or Cloudflare Email Sending) for email verification
- [ ] Implement one-time expiring password reset links on `/auth`

## Multilingual & Discovery
- [ ] Add Hindi (`hi`) interface localization (`next-intl`) and separate UI language vs. content language preferences
- [ ] Add on-demand Gemini translation for replies/comments
- [ ] Add cross-language semantic search once content volume justifies it

## Community & Topics
- [ ] Add topic following and related-topic recommendations on `/topics` and `/topics/[slug]`
- [ ] Add username editing inside account settings
- [ ] Add content-specific publishing fields (e.g., review ratings/pros & cons, article cover images)
