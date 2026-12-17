# Contributing to VLC Web

Thanks for your interest in improving VLC Web. This guide explains how to report issues, propose changes, and submit pull requests.

## Before you start

- Check existing issues before opening a new one (to avoid duplicates).
- For small fixes (typos, small UI tweaks, docs), you can open a PR directly.
- For larger changes, open an issue first so the approach can be discussed.

## Reporting bugs

Please include:

- What you expected to happen
- What actually happened
- Steps to reproduce
- Browser and OS version
- A sample file type/URL (if the issue is media-specific)
- Console errors or screenshots (if available)

## Suggesting features

Open an issue describing:

- The problem you want to solve
- Your proposed solution
- Any alternatives you considered
- Possible UX impact (keyboard, mobile, accessibility)

## Local setup

This project is a static web app (vanilla JS ES modules, no runtime dependencies).

1. Fork and clone the repository.
2. Install dev tools:

```bash
npm install
```

3. Run a local static server from the project root (ES modules require HTTP):

```bash
python -m http.server 8000
```

4. Open `http://localhost:8000/`.

> You can use any static HTTP server. The command above is just an example.

## Development workflow

- Keep changes small and focused.
- Prefer fixing the root cause over adding quick patches.
- Match the existing project structure and naming.
- Avoid adding dependencies unless there is a clear reason.

### Useful commands

```bash
npm test             # Run tests (Node built-in test runner)
npm run lint         # Lint JS (src/js, tests)
npm run lint:css     # Lint CSS (src/css)
npm run format       # Format code with Prettier
npm run format:check # Check formatting
npm run build        # Build standalone app.html
```

Notes:
- Use **npm** scripts (no `npx` required).
- If you change source files, run the relevant checks before opening a PR.
- If you change the build/output behavior, also run `npm run build`.

## Project structure (quick map)

- `src/js/main.js` — app entry point / composition root
- `src/js/player-service.js` — playback and playlist logic
- `src/js/ui.js` — DOM rendering/sync
- `src/js/drag-drop-service.js` — drag & drop handling
- `src/js/keyboard-service.js` — keyboard shortcuts
- `src/css/main.css` — CSS entry point
- `tests/` — Node tests (`*.test.mjs`)

## Commit messages

Use clear commit messages. Conventional Commits are preferred, for example:

- `fix: handle invalid playlist entries`
- `feat: add subtitle format support`
- `docs: improve README setup section`
- `test: add playlist parser coverage`

## Pull request checklist

Before submitting a PR, please make sure:

- [ ] The change is focused and easy to review
- [ ] You tested the change locally
- [ ] `npm test` passes (when relevant)
- [ ] `npm run lint` / `npm run lint:css` pass (when relevant)
- [ ] `npm run format:check` passes (or you ran `npm run format`)
- [ ] Docs were updated (if behavior/commands changed)

In the PR description, include:

- **What** changed
- **Why** it changed
- **How** you tested it
- Screenshots/GIFs for UI changes (if applicable)

## Code style

- JavaScript: vanilla ES modules, readable names, small functions.
- CSS: follow the existing `src/css/` structure.
- Keep the UI consistent with the project's minimalist black-and-white style.
- Prefer simple solutions (KISS) and avoid unnecessary refactors.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
