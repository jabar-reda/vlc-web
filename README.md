# VLC Web

A minimalist, black-and-white web media player inspired by VLC.  
Runs in the browser with vanilla JavaScript (ES modules) and zero runtime dependencies.

<p align="center">
  <a href="https://jabar-reda.github.io/vlc-web/">
    <img src="assets/vlc512x512.png" alt="VLC Web logo" width="128">
  </a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue?style=flat-square"></a>
  <a href="https://jabar-reda.github.io/vlc-web/"><img alt="Live demo" src="https://img.shields.io/website?url=https%3A%2F%2Fjabar-reda.github.io%2Fvlc-web%2F&label=live%20demo&style=flat-square"></a>
  <img alt="JavaScript: vanilla ES modules" src="https://img.shields.io/badge/JS-vanilla%20ES%20modules-yellow?style=flat-square">
</p>

<p align="center">
  <a href="https://jabar-reda.github.io/vlc-web/">Live demo</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#development">Development</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

## Overview

VLC Web is a static web app for playing local media files and supported remote links in a clean VLC-inspired interface. It supports video, audio, images, text files, subtitles, and playlists.

- **Live demo:** https://jabar-reda.github.io/vlc-web/
- **Tech:** HTML, CSS, vanilla JavaScript (ES modules)
- **Runtime dependencies:** none

## Features

| Feature | Details |
| --- | --- |
| Media playback | HTML5 playback for common video/audio formats your browser can decode |
| Image & text viewer | View images and common text/data files in the same player |
| Playlists | Open `.m3u` / `.m3u8` / `.pls` files (local and remote `http(s)` entries) |
| Subtitles | Attach `.vtt` or `.srt` subtitles to the current video (`.srt` is converted in memory) |
| Drag & drop | Drop files anywhere in the window |
| Remote links | Add a direct `http(s)` media/text URL from the header link button |
| Playback controls | Play/pause, stop, previous/next, 10s seek, volume/mute, fullscreen |
| Modes | Shuffle, loop one / loop all |
| Persistence | Remembers volume and playback position per item |

## Quick start

### Use online

Open the live demo: **https://jabar-reda.github.io/vlc-web/**

### Run locally (source)

The source app uses ES modules, so it must be served over HTTP. Opening `index.html` directly via `file://` will not work.

From the project root, run a static server (example):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`.

> Any simple static HTTP server works. Use the command that fits your environment.

### Run as a standalone file (build)

To generate a single-file version that can be opened directly:

```bash
npm install
npm run build
```

This creates `app.html` in the project root (JS/CSS inlined; assets are still referenced from `./assets/`).

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / pause |
| `←` / `→` | Rewind / forward 10s |
| `↑` / `↓` | Volume up / down |
| `N` / `P` | Next / previous |
| `M` | Mute / unmute |
| `F` | Toggle fullscreen |
| `S` | Stop |

## Supported formats

The file picker and drop zone accept files by extension. Actual playback depends on what your browser can decode.

- **Video:** MP4, WebM, OGG/OGV, MOV, MKV, AVI, M4V, 3GP
- **Audio:** MP3, WAV, FLAC, AAC, M4A, OGG/OGA, OPUS, WMA, WebA
- **Images:** JPG/JPEG, PNG, GIF, WebP, BMP, SVG, AVIF, ICO, TIFF
- **Text / data:** TXT, MD, CSV, JSON, XML, HTML, CSS, JS, TS, PY, SH, YAML/YML, INI, CONF, TOML, LOG, and more (unknown extensions open in the text viewer)
- **Subtitles:** VTT, SRT (attached to the current video)
- **Playlists:** M3U, M3U8, PLS

## Known limitations

- Browser support depends on local codecs. Some containers (for example MKV/AVI/FLAC) may be listed but fail to decode in some browsers.
- Remote links added directly must use `http(s)` and end with a supported media/text extension (for example `.mp4`, `.mp3`, `.png`, `.txt`).
- Playlist entries that are not `http(s)` are skipped and reported.

## Development

### Requirements

- Node.js (for dev tools: tests/lint/format/build)
- npm (this project uses npm scripts; no `npx` needed)

### Install

```bash
npm install
```

### Useful commands

```bash
npm test            # Run Node built-in tests (node:test)
npm run lint        # ESLint on src/js and tests
npm run lint:css    # Stylelint on src/css
npm run format      # Prettier --write
npm run format:check
npm run build       # Build standalone app.html
```

## Project structure

```text
vlc-web/
├── index.html                 # Source page (loads ES modules)
├── app.html                   # Generated standalone build (npm run build)
├── src/
│   ├── js/                    # App logic (entry: main.js)
│   └── css/                   # Styles (entry: main.css)
├── tests/                     # Node built-in tests (*.test.mjs)
├── scripts/build.mjs          # Build script (esbuild -> app.html)
├── assets/                    # Icons and images
└── package.json               # npm scripts and devDependencies
```

### Architecture (short)

- `src/js/main.js` is the composition root (wires services, DOM, events).
- `src/js/player-service.js` manages playback/playlist state.
- `src/js/ui.js` handles DOM references and rendering.
- `src/js/drag-drop-service.js` and `src/js/keyboard-service.js` handle input.
- Pure helpers live in `constants.js`, `utils.js`, `playlist.js`, and `storage.js`.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Support

- Open an issue for bugs or feature requests.
- For security concerns, avoid posting sensitive details publicly.

## License

[MIT](LICENSE)
