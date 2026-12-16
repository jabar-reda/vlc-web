# VLC Web

<p align="center">
  <a href="https://jabar-reda.github.io/vlc-web/">
    <img src="assets/vlc512x512.png" alt="VLC Web" width="128">
  </a>
</p>

<p align="center">A minimalist, black-and-white web media player inspired by VLC.</p>

<p align="center">
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-blue?style=flat-square"></a>
  <a href="https://jabar-reda.github.io/vlc-web/"><img alt="Live demo" src="https://img.shields.io/website?url=https%3A%2F%2Fjabar-reda.github.io%2Fvlc-web%2F&label=live%20demo&style=flat-square"></a>
  <a href="src/js/main.js"><img alt="JS: vanilla" src="https://img.shields.io/badge/JS-vanilla%20ES%20modules-yellow?style=flat-square"></a>
</p>

[![VLC Web screenshot](assets/screenshot.png)](https://jabar-reda.github.io/vlc-web/)

---

## How to use

### Online (GitHub Pages)

Open **https://jabar-reda.github.io/vlc-web/** in any browser. That's it - works over HTTPS from anywhere.

### Local (HTTP server)

The app uses ES modules, so it must be served over HTTP (opening `index.html` directly via `file://` will not work).

From the project root:

```bash
python -m http.server 8000
```

Then open: `http://localhost:8000/`

No runtime dependencies. Source runs as static ES modules (no build step). `npm install` is only needed for development tools (lint/tests/build).

## Build (standalone file)

To generate a single-file version that works by opening it directly (`file://`):

```bash
npm install
npm run build
```

This creates `app.html` in the project root (JS/CSS inlined, assets still referenced from `./assets/`).

## Tests

Run the built-in Node tests from the project root:

```bash
npm test
```

## Lint

ESLint, Prettier, and Stylelint are dev-only dependencies (`eslint.config.js`, `prettier.config.js`, `stylelint.config.js`). `node_modules/` is git-ignored, so install once, then run:

```bash
npm install
npm run lint        # ESLint on src/js and tests
npm run lint:css    # Stylelint on src/css
npm run format      # Prettier --write (src, tests, root js/json)
npm run format:check
```

Uses npm only — no `npx` needed. Tests still use the built-in Node test runner (`npm test`).

## Features

| Feature | Description |
| --- | --- |
| Video / Audio | HTML5 playback of common web formats (MP4, WebM, MP3, WAV, OGG, and more), with a dedicated audio view |
| Images | View PNG, JPG, GIF, WebP, SVG, and more |
| Text | Read TXT, MD, CSV, JSON, logs, and more |
| Subtitles | Attach a `.vtt` or `.srt` file to the video that is playing |
| Playlists | Open `.m3u` / `.m3u8` / `.pls` files (local and remote URLs) |
| Remote streams | Drop or load an HTTP(S) link and stream it directly (http/https, supported file extension required), from the header button on touch devices |
| Drag & drop | Drop any number of files anywhere in the window |
| Playlist | Click any item to play, auto-advance, clear with one button, collapses on small screens |
| Shuffle / Loop | Random order, or loop one item / the whole playlist |
| Transport | Play / pause, stop, previous / next, ?10s seeking |
| Volume | Volume slider with mute toggle; the level is remembered |
| Resume | The playback position is remembered for each item |
| Fullscreen | One-click fullscreen with an auto-updating icon |

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `` / `` | Rewind / forward 10s |
| `` / `` | Volume up / down |
| `N` / `P` | Next / previous |
| `M` | Mute / unmute |
| `F` | Toggle fullscreen |
| `S` | Stop |

## Supported formats

Everything the browser's media stack supports is accepted by the file picker and the drop zone:

- **Video**: MP4 (H.264), WebM (VP8/VP9), MKV, AVI, MOV, OGV, MPEG, M2TS, TS, FLV, WMV, 3GP and more.
- **Audio**: MP3, WAV, M4A, AAC, FLAC, OGG, OPUS, WMA, AIFF, MIDI, AMR and more.
- **Images**: PNG, JPG, GIF, WebP, SVG, BMP, ICO, AVIF, TIFF, JXL.
- **Text / data**: TXT, MD, CSV, JSON, XML, log files, and any extension - unknown files open as text.
- **Subtitles**: VTT and SRT, attached to the video that is playing (SRT is converted in memory).
- **Playlists**: M3U, M3U8, PLS.

> **Note**: The browser can only play what it supports natively. Rare containers such as MKV, AVI or FLAC are added to the playlist but may not decode without a codec plugin. For those, use the desktop VLC application. Dropping a link directly accepts `http(s)` only, and the URL path must end with a supported media or text extension (for example `.mp4`, `.mp3`, `.png`, `.txt`); other protocols or unknown extensions are rejected with a message. Playlist entries that are not `http(s)` are skipped and reported with a count.

## Design

- Pure black & white palette with subtle grey for secondary elements.
- Monospace typography for a technical, terminal-like feel.
- **Lucide** line icons (https://lucide.dev) ? stroke-based SVGs inlined in `index.html` that use `currentColor`, so they adapt automatically to the white-on-black theme, including inverted active states.

## Architecture

The source app runs as a static ES module project (zero runtime npm dependencies). `index.html` loads `src/js/main.js` as the module entry point, and `main.js` acts as the composition root that wires services, DOM events, and UI callbacks. An optional build (`npm run build`, esbuild) bundles the source into a standalone `app.html` for direct file opening.

- `PlayerService` holds playback/playlist state and behavior.
- `ui.js` owns DOM references and rendering/sync helpers.
- `drag-drop-service.js` and `keyboard-service.js` handle input.
- Pure helpers are split into `constants.js`, `utils.js`, `playlist.js`, and `storage.js`.

UI state is updated from media events (`timeupdate`, `play`/`pause`, `loadedmetadata`/`durationchange`, `volumechange`), the playlist re-renders when its contents or the current item change, and files are loaded through `URL.createObjectURL` with object URLs revoked on unload.

## Project structure

```text
vlc-web/
��� index.html                # source page (ES modules, served over HTTP)
├── app.html                  # built standalone page (generated; open directly via file://)
��� src/
�   ��� css/
�   �   ��� main.css          # CSS entry point (@import order)
�   �   ��� base/             # reset, global
�   �   ��� design-system/    # tokens (colors, font, spacing steps)
�   �   ��� layout/           # header, main grid, sidebar
�   �   ��� components/       # link-form, dropzone, media views, status, controls, playlist
�   �   ��� utilities/        # scrollbars, responsive overrides
�   ��� js/
�       ��� main.js           # entry point / composition root
�       ��� player-service.js # playback + playlist logic
�       ��� ui.js             # DOM references and UI rendering/sync
�       ��� drag-drop-service.js  # drag & drop input
�       ��� keyboard-service.js    # keyboard shortcuts
�       ��� constants.js      # shared constants
�       ��� utils.js          # pure helpers
�       ��� playlist.js       # M3U/PLS/SRT-VTT helpers
�       ��� storage.js        # localStorage helpers
��� scripts/
���    └── build.mjs             # esbuild bundler -> app.html
��� tests/                    # Node built-in tests (node:test)
��� assets/                   # logo, favicon, screenshot
��� eslint.config.js          # ESLint flat config (browser: src/js, Node: tests)
��� prettier.config.js        # Prettier (single quotes, printWidth 100)
��� stylelint.config.js       # Stylelint (standard, tuned for existing names)
��� package.json              # npm scripts: test, lint (devDependencies: ESLint)
��� node_modules/             # installed dev tools, git-ignored
```

