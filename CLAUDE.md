# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

너는 이제 한국말로 말해

UI text, error messages, code comments and test names are in Korean; commit messages are in English. The app (`/app`) is also shown in English. `README.md` is the unmodified Codespaces template and says nothing about this app.

## Commands

- `npm start`: dev server on port 3000. In a Codespace it is started automatically on attach (`.devcontainer/devcontainer.json`), so check whether it is already running first.
- `npm run build`: production build to `dist/`; `npm run preview` serves it.
- `npm test`: Vitest in watch mode. For a single run, use `npx vitest run`.
- Single test file: `npx vitest run src/App.test.jsx`
- Single test by name: `npx vitest run -t "할 일을 수정하고 삭제한다"`. Tests are in `src/App.test.jsx` and `tests/`.
- `npm run api`: runs the Cloudflare Pages Functions in `functions/` on port 8788. The Vite dev server proxies `/api` to it (`API_PORT` changes the target port), so run it alongside `npm start`. Needs `OPENAI_API_KEY` in `.dev.vars` (copy `.dev.vars.example`); `/api/notify` and the database tests also need `VAPID_PRIVATE_KEY` there.
- Database tests: with Docker, `npx supabase start`, then run `supabase/tests/rls.mjs` as described at its top. `npm test` does not run it, so run it after changing a migration or policy. Local overrides: `VITE_SUPABASE_URL`/`VITE_SUPABASE_KEY` for Vite, `SUPABASE_URL`/`SUPABASE_KEY` for the function.
- `npm run lint`: ESLint, configured in `eslint.config.js` (flat config).
- Deploy: Cloudflare Pages builds every push to `main` and publishes it to https://gajokcal.com, so a push to `main` is a production release. Nothing in the repo applies `supabase/migrations/` to the live database; that is a separate step.

## Architecture

This is a React 18 app in plain JavaScript (no TypeScript), with no router or state library. It turns photos of notices and bills into family to-dos. The backend is two Cloudflare Pages Functions: `functions/api/extract.js` calls the OpenAI Responses API and `functions/api/notify.js` sends deadline reminders; the API key must never reach client code. Logged-out visitors get an in-memory demo; logged-in users' data lives in Supabase (`src/db.js`, schema and RLS in `supabase/migrations/`). A row in `households` is one calendar (kind `me`/`family`/`couple`/`group`); a user can be a member of several, and entries and members never cross calendars. The public Supabase URL and publishable key are in `shared/supabase.js`, read by both the client and the function; if they are emptied, `supabase` is `null` and the app runs as demo only (`src/App.test.jsx` mocks it that way). `/api/extract` requires login and spends a daily quota through the `use_extraction` RPC. Uploaded files are never stored, and `site/pages.js` (privacy policy) must match what is stored. The tool lives at `/app`: `app.html` loads `src/index.jsx`, which renders `App` in `StrictMode`.

`App.jsx` picks the screen (demo, login, onboarding, workspace). `Workspace.jsx` holds all calendar state and serves both modes: without a `store` prop it is the in-memory demo, with one every change also goes through `persist()`, which on failure shows a toast and reloads from the server. There is no realtime sync; other members' changes are fetched when the tab becomes visible again.

The app has two languages, Korean and English, aimed at foreigners living in Korea (amounts stay in won, dates in Korean time). `src/i18n.js` picks the language once per page load: `?lang=en`, then the saved choice, then the browser language (search bots get Korean); switching reloads the page. Write UI text as `t('한국어 문장')` with a literal single-quoted string, or `tx()` when it contains elements, and add the English to `src/en.js` under that same sentence. The error sentences in `functions/api/extract.js` are keys too. `tests/i18n.test.js` fails on missing or unused translations and on Korean text outside `t()`. The client sends `lang` to `/api/extract`, which then writes tasks and supplies in English and keeps `evidence` in the original Korean. Entries are stored in the uploader's language only. The static pages and the reminder push text are still Korean only.

An entry is visible only to the members listed in its `shared` array, and RLS enforces this, not just the UI. Members without an account (`user_id` null) are seats that a one-time invite link (`/app#invite=<code>`) attaches an account to. Joining, leaving and account deletion go through `security definer` RPCs. Their exception names (e.g. `invite_invalid`) are mapped to user-facing messages in `src/db.js`, so add new ones there too. A new entry field needs a migration plus `COLUMNS` in `src/db.js`; a field that is extracted also needs `schema()` and `cleanItem` in `functions/api/extract.js`.

Deadline reminders are web push: pg_cron calls `/api/notify` every minute from 08:00 to 08:59 KST, the function gets up to 20 devices from the `take_reminders` RPC (which enforces the time window and once-a-day limit, so the endpoint needs no login) and sends through `shared/webpush.js` to `public/sw.js`. `VAPID_PRIVATE_KEY` must match `PUSH_KEY` in `shared/push.js` and the token hash in the migration; replacing it breaks every existing subscription. Logging out turns reminders off on that device.

pdf.js is not bundled: `vite.config.js` copies it to `/pdfjs/` and `src/pdf.js` imports it from that unhashed URL, so tabs left open across a deploy keep working. Do not turn it into a normal import.

Everything else (`/`, `/guide/*`, `/privacy/`, sitemap, robots, 404) is static HTML generated from `site/` by the Vite plugin `site/plugin.js`, styled by `public/site.css`. The dev server reads `site/` once at startup, so restart it to see changes there. `public/site.css` and the app's `src/App.css`/`src/index.css` share a look (colours, cards, buttons) but no code, so carry design changes across by hand. `site.css` has an unhashed URL, so returning visitors can have an old copy for a few hours after a deploy. Public operator details are in `site/config.js`. AdSense code goes only on content pages (`ads: true`), never on `/app`, contact, policy or 404 pages. The Google tag (GTM container in `site/config.js`, which loads Google Analytics) goes on every page; `site/plugin.js` also injects it into `app.html`, where it is skipped when the URL hash may hold an invite code or login token and otherwise loads one second after the page's `load` event. That delay, the non-blocking font link and the loading text inside `#root` in `app.html` keep the first load of `/app` fast. Microsoft Clarity records the screen, so it goes on the static pages only, never on `/app`.

The project was migrated from Create React App to Vite. Vite conventions apply, not CRA's: environment variables are `import.meta.env.VITE_*` rather than `process.env.REACT_APP_*`, and files in `public/` are referenced from the root (`/favicon.ico`), not via `%PUBLIC_URL%`.

Vitest runs with `globals: true` and the `jsdom` environment, configured in the `test` block of `vite.config.js`. `src/setupTests.js` is loaded there via `setupFiles` and provides the jest-dom matchers. Files containing JSX need the `.jsx` extension.
