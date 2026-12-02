# Anime.xyz

A TypeScript anime and manga catalog with search, bookmarks, and an in-app reader for MangaDex chapters. Built with React, Vite, and Tailwind CSS.

**Live:** https://anime-xyz.pxxl.click

## Features

- Browse trending and top anime (via Jikan API)
- Search anime and manga
- Bookmarks and watchlist (localStorage)
- MangaDex reader with chapter navigation
- Dark/light theme, responsive layout

## Stack

- React 18 + Vite + TypeScript
- Tailwind CSS + shadcn/ui (Radix UI)
- React Query, React Router
- Jikan API (`api.jikan.moe`)
- MangaDex API via Supabase Edge Function proxy

## Getting started

Requires Bun or Node.js.

```bash
cp .env.example .env
# fill VITE_SUPABASE_* values
bun install
bun run dev
```

## Scripts

```bash
bun run dev      # start dev server
bun run build    # production build (dist/)
bun run test     # vitest run
bun run preview  # preview production build
```

## Deployment

Netlify-ready. `netlify.toml` builds `dist/` with `npm run build` (or `bun run build`) and falls back all routes to `index.html` for SPA routing.

For pxxl (pxxl.click), point to GitHub `aladewealth/anime-xyz` with build command `npm run build` and publish directory `dist`.
