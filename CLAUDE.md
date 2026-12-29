# CLAUDE.md

너는 이제 한국말로 말해
This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start`: dev server on port 3000. In a Codespace it is started automatically on attach (`.devcontainer/devcontainer.json`), so check whether it is already running first.
- `npm run build`: production build to `dist/`; `npm run preview` serves it.
- `npm test`: Vitest in watch mode. For a single run, use `npx vitest run`.
- Single test file: `npx vitest run src/App.test.jsx`
- Single test by name: `npx vitest run -t "renders learn react link"`
- `npm run api`: runs the Cloudflare Pages Functions in `functions/` on port 8788. The Vite dev server proxies `/api` to it, so run it alongside `npm start`. Needs `OPENAI_API_KEY` in `.dev.vars` (copy `.dev.vars.example`).
- Database tests: with Docker, `npx supabase start`, then run `supabase/tests/rls.mjs` as described at its top. Local overrides: `VITE_SUPABASE_URL`/`VITE_SUPABASE_KEY` for Vite, `SUPABASE_URL`/`SUPABASE_KEY` for the function.
- `npm run lint`: ESLint, configured in `eslint.config.js` (flat config).

## Architecture

This is a React 18 app in plain JavaScript (no TypeScript), with no router or state library. It turns photos of notices and bills into family to-dos. The only backend is `functions/api/extract.js`, a Cloudflare Pages Function that calls the OpenAI Responses API; the API key must never reach client code. Logged-out visitors get an in-memory demo; logged-in users' data lives in Supabase (`src/db.js`, schema and RLS in `supabase/migrations/`). A row in `households` is one calendar (kind `me`/`family`/`couple`/`group`); a user can be a member of several, and entries and members never cross calendars. The public Supabase URL and publishable key are in `shared/supabase.js`, read by both the client and the function; while they are empty the app runs as demo only. `/api/extract` requires login and spends a daily quota through the `use_extraction` RPC. Uploaded files are never stored, and `site/pages.js` (privacy policy) must match what is stored. The tool lives at `/app`: `app.html` loads `src/index.jsx`, which renders `App` in `StrictMode`.

Everything else (`/`, `/guide/*`, `/privacy/`, sitemap, robots, 404) is static HTML generated from `site/` by the Vite plugin `site/plugin.js`, styled by `public/site.css`. Public operator details are in `site/config.js`. AdSense code goes only on content pages (`ads: true`), never on `/app`, contact, policy or 404 pages.

The project was migrated from Create React App to Vite. Vite conventions apply, not CRA's: environment variables are `import.meta.env.VITE_*` rather than `process.env.REACT_APP_*`, and files in `public/` are referenced from the root (`/favicon.ico`), not via `%PUBLIC_URL%`.

Vitest runs with `globals: true` and the `jsdom` environment, configured in the `test` block of `vite.config.js`. `src/setupTests.js` is loaded there via `setupFiles` and provides the jest-dom matchers. Files containing JSX need the `.jsx` extension.
