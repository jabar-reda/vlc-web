# AGENTS.md (vlc-web)

## Project
- Static VLC-inspired web media player (video/audio/image/text/subtitles/playlists). No runtime dependencies, no build step; deployed as a static site (GitHub Pages).
- Source entrypoints: `index.html` loads `src/css/main.css` and `src/js/main.js` (ES module). Opening `index.html` via `file://` will not work (ES modules require HTTP).
- `src/js/main.js` is the composition root (wires DOM + services + events). Core services: `player-service.js` (playback/playlist state), `ui.js` (DOM refs/rendering), `drag-drop-service.js`, `keyboard-service.js`, `hud.js`. Pure helpers: `constants.js`, `utils.js`, `playlist.js`, `storage.js`, `text-highlight.js`.
- CSS entry: `src/css/main.css` (imports `base/`, `design-system/`, `layout/`, `components/`, `utilities/`). `src/css/_legacy/style.css` is legacy/unused context; avoid reviving it.

## Commands (npm only, never `npx`)
Run from repo root (Windows PowerShell 5.1; do not use `&&` or `||`):
- `npm install` — install dev tools.
- `npm test` — Node built-in tests (`node --test tests/*.test.mjs`).
- `npm run lint` — ESLint for `src/js` and `tests` only (flat config: browser globals in `src/js/**/*.js`, node globals in `tests/**/*.mjs`).
- `npm run lint:css` — Stylelint for `src/css/**/*.css`.
- `npm run format` / `npm run format:check` — Prettier over `src/**/*.{js,css}`, `tests/**/*.mjs`, and root `*.{js,json}`.

## Verification / workflow
- After code changes, run the relevant checks (`npm run lint`; `npm run lint:css`; `npm run format:check`; `npm test`) before claiming done.
- Tests use `node:test`/`node:assert/strict` and import source modules directly from `../src/js/*.js`.
- Do not start a local web server or launch a browser. To verify UI locally, give the user the command (e.g. `python -m http.server 8000`) and have them open `http://localhost:8000/`.
- Keep changes minimal (KISS). Do not delete files/folders; move unneeded items to `_backup/` when removal is requested.
- Use Conventional Commits when asked to commit. Do not push unless explicitly asked.

## Repo-specific gotchas
- `apk/` is a separate Capacitor Android packaging subproject (`apk/package.json`, `apk/capacitor.config.json`, `webDir: "www"`); its deps/tooling are independent from the web app.
- Built-in demo items are seeded from `assets/default-demo.mp4`, `assets/default-image.svg`, `assets/default-text.txt` via `DEFAULT_ITEMS` in `src/js/constants.js`.
- `storage.js` persists volume/positions/speed in `localStorage` keys prefixed `vlcweb.`; saved positions are capped (`MAX_SAVED_POSITIONS`).
- Remote links/playlists: only `http(s)` sources are accepted for direct URL add / playlist entries; unsupported playlist entries are skipped and reported. Text fetches have a 2 MB limit and 10s timeout (`player-service.js`).
- Text viewer highlighting lives in `src/js/text-highlight.js` (dedicated module). Known code extensions use vendored highlight.js (`src/vendor/highlight/` loaded from `index.html`); plain/unknown text uses a safe escaped fallback (quotes/brackets + isolated punctuation). Keep third-party libs vendored locally (no npm runtime dep, no build); `/.prettierignore` excludes `src/vendor/`.
- `AGENT.md` exists as older Arabic project notes; keep `AGENTS.md` as the canonical agent instruction file.
