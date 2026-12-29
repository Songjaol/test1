# CLAUDE.md

너는 이제 한국말로 말해
This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start`: dev server on port 3000. In a Codespace it is started automatically on attach (`.devcontainer/devcontainer.json`), so check whether it is already running first.
- `npm run build`: production build to `dist/`; `npm run preview` serves it.
- `npm test`: Vitest in watch mode. For a single run, use `npx vitest run`.
- Single test file: `npx vitest run src/App.test.jsx`
- Single test by name: `npx vitest run -t "renders learn react link"`
- `npm run lint`: ESLint, configured in `eslint.config.js` (flat config).

## Architecture

This is the GitHub Codespaces React starter: a client-only React 18 app in plain JavaScript (no TypeScript), with no router, state library or backend. The root `index.html` loads `src/index.jsx`, which renders `App` in `StrictMode`.

The project was migrated from Create React App to Vite. Vite conventions apply, not CRA's: environment variables are `import.meta.env.VITE_*` rather than `process.env.REACT_APP_*`, and files in `public/` are referenced from the root (`/favicon.ico`), not via `%PUBLIC_URL%`.

Vitest runs with `globals: true` and the `jsdom` environment, configured in the `test` block of `vite.config.js`. `src/setupTests.js` is loaded there via `setupFiles` and provides the jest-dom matchers. Files containing JSX need the `.jsx` extension.
