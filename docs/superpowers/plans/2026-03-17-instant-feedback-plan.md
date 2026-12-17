# Instant Feedback Effects Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add immediate, visible feedback across the VLC Web player so every key user action (click, toggle, keyboard shortcut, drag/drop, add/load/remove) confirms what happened without changing the existing monochrome design.

**Architecture:** Keep the solution vanilla (existing HTML/CSS/JS modules, no dependencies). Use CSS for press/state/transition feedback and a tiny JS feedback helper for transient on-screen messages (HUD + timed notices). Reuse the existing `status` component for actionable/important notices and add a separate non-blocking HUD overlay for quick action feedback (volume/seek/play/mute/next/prev).

**Tech Stack:** Static HTML, CSS (imported modules under `src/css`), ES modules (`src/js`), browser DOM APIs.

**Spec:** User request (2026-03-17): "إضافة تأثيرات التغذية الراجعة الفورية في الموقع" + chosen scope **C — شامل** (A+B + loading/drag-count/list motion).

## Global Constraints

- KISS/YAGNI: no new libraries, no framework, no rewrite of player architecture.
- Preserve existing look (monochrome, `--mono`, current tokens) and behavior; feedback must feel native to current UI.
- Respect `prefers-reduced-motion` (already in `src/css/base/global.css`): no motion/animation when reduced motion is requested.
- Keep changes small and local: `index.html`, `src/css/*`, `src/js/*` only as needed; no unrelated refactors.
- No local web server and no browser launch by the agent. Verification is by static checks + user-run manual steps.
- Windows/PowerShell 5.1 safe commands only; do not use `&&` or `||`.
- Do not touch unrelated dirty/user files; do not delete files.

## Review Focus

- Rapid repeated actions (volume/seek keys held, fast clicks) must not stack unreadable HUD/status messages or leave stale timers.
- Reduced-motion mode must still give instant feedback (state/text/visibility) even when animations are disabled.
- Feedback must not block playback controls or capture pointer/keyboard focus (HUD/status overlays must not steal input).
- Errors and success notices must not conflict: a new error should remain visible; transient success notices must not hide an active error.
- Playlist add/remove feedback must keep correct indexes/selection after DOM updates (no off-by-one after removal animation).

---

### Task 1: Feedback foundation (CSS)

**Files:**
- Modify: `src/css/design-system/tokens.css`
- Modify: `src/css/base/global.css`
- Modify: `src/css/components/controls.css`
- Modify: `src/css/components/status.css`
- Modify: `src/css/components/link-form.css`

**Interfaces:**
- Consumes: existing class/state hooks (`.is-playing`, `.active`, `.is-muted`, `.dragover`, `.is-dragging`, `#status[data-tone]`).
- Produces: reusable feedback primitives (timing/easing tokens, press feedback, visible focus/active consistency, status show/hide transition classes) used by JS tasks.

- [ ] **Step 1: Add small motion tokens**
  Add tokens in `src/css/design-system/tokens.css` (names fixed): `--ease-out`, `--dur-fast`, `--dur-mid` with conservative values (e.g. `cubic-bezier(0.2, 0.8, 0.2, 1)`, `120ms`, `180ms`).

- [ ] **Step 2: Add global press feedback**
  In `src/css/base/global.css`, give clickable controls instant tactile feedback: `button:active:not(:disabled)` / `.row-main:active` / `.row-remove:active` may include a subtle `transform: scale(0.97)` (or equivalent) and existing background change; keep disabled unchanged. Ensure transition uses the new tokens and is suppressed by existing reduced-motion rule.

- [ ] **Step 3: Make state changes feel immediate**
  In `src/css/components/controls.css`, add short transitions for stateful controls (`#playBtn`, toggle buttons, volume/seek thumb or fill) so play/mute/shuffle/loop/volume changes read as an intentional response (not a jump) while remaining instant (<200ms).

- [ ] **Step 4: Add status enter/exit styling hooks**
  In `src/css/components/status.css`, add classes for animated presence, e.g. `.status.is-visible` / `.status.is-hiding` (or `data-visible`) with opacity/translate transition; default hidden remains `display: none` via `[hidden]`. Keep `.status[data-tone='notice']` readable and non-blocking.

- [ ] **Step 5: Add link-form feedback states**
  In `src/css/components/link-form.css`, add styles for success/error feedback hooks used later: e.g. input success/focus confirmation border and `.link-error` visibility transition; do not alter layout.

- [ ] **Step 6: Manual visual check (user)**
  Run: user opens `index.html` locally (double-click / existing local workflow) and clicks buttons, toggles, opens link form.
  Expected: every press shows immediate visual response; no layout shift; with OS "Reduce motion" enabled, motion is removed but state changes remain obvious.

- [ ] **Step 7: Commit**
  ```bash
  git add src/css/design-system/tokens.css src/css/base/global.css src/css/components/controls.css src/css/components/status.css src/css/components/link-form.css
  git commit -m "style: add instant feedback motion primitives"
  ```

### Task 2: Action confirmations and status behavior

**Files:**
- Modify: `index.html`
- Modify: `src/js/ui.js`
- Modify: `src/js/main.js`
- Modify: `src/js/player-service.js`

**Interfaces:**
- Consumes: `showStatus/hideStatus` from `src/js/ui.js`; player callbacks `onStatus/onHideStatus`.
- Produces: `showStatus({..., duration, tone})` supports transient notices; `flashStatus`/equivalent helper (name fixed in code) used for success confirmations; status dismiss is animated-safe.

- [ ] **Step 1: Extend status API for transient notices**
  In `src/js/ui.js`, extend `showStatus` to accept optional `duration` (ms). For transient notices (`tone === 'notice'` and `duration > 0`), auto-hide after duration; clear any previous timer before showing a new status. Ensure `hideStatus()` cancels pending timer and is safe to call repeatedly.

- [ ] **Step 2: Add non-error success confirmations**
  In `src/js/player-service.js`, emit confirmations for successful actions (use `tone: 'notice'`, short duration): files added (`Added N file(s)`), remote link added, subtitle attached (`Subtitle attached: <name>`), playlist cleared (optional only when it actually cleared items), skipped playlist entries already use notice (keep). Do not emit noisy notices for routine play/pause/seek.

- [ ] **Step 3: Confirm link-add success in UI**
  In `src/js/main.js`, after successful `playerService.addUrl(...)` and after file input adds, show a brief notice via status helper (or rely on service notice) and keep existing focus behavior. On invalid link, keep current error text behavior; optionally clear invalid state when user types.

- [ ] **Step 4: Wire dismiss animation without breaking hidden state**
  In `src/js/ui.js`, make dismiss/button hide work with the CSS visibility classes from Task 1: set visible class on show, remove after transition end or immediately when reduced motion / no transition.

- [ ] **Step 5: Manual check (user)**
  Run: user adds local files, adds a valid https link, adds an invalid link, drops an `.srt` while a video plays.
  Expected: success shows a brief notice; invalid link still shows inline/form error; subtitle attach confirms; no stale notice remains after a later error.

- [ ] **Step 6: Commit**
  ```bash
  git add index.html src/js/ui.js src/js/main.js src/js/player-service.js
  git commit -m "feat: add instant action confirmations"
  ```

### Task 3: On-screen HUD for shortcuts and quick actions

**Files:**
- Modify: `index.html`
- Create: `src/css/components/hud.css`
- Modify: `src/css/main.css`
- Create: `src/js/hud.js`
- Modify: `src/js/main.js`
- Modify: `src/js/keyboard-service.js`
- Modify: `src/js/ui.js` (only if wiring needs shared hook)

**Interfaces:**
- Consumes: player state (`getVolume`, `getIsMuted`, current time/duration) and action events.
- Produces: `showHud({ icon?, label, value?, duration })` (or equivalent fixed-name export) that renders a small non-blocking overlay inside `#dropzone` / stage and auto-hides.

- [ ] **Step 1: Add HUD markup**
  In `index.html`, add a HUD container near `#status` inside `#dropzone`:
  ```html
  <div id="hud" class="hud" role="status" aria-live="polite" aria-atomic="true" hidden>
    <p class="hud-label" id="hudLabel"></p>
    <p class="hud-value" id="hudValue"></p>
  </div>
  ```
  (Exact child structure may vary, but ids `hud`, `hudLabel`, `hudValue` must exist.)

- [ ] **Step 2: Style HUD**
  Create `src/css/components/hud.css` for a compact centered/bottom overlay: pointer-events none, monochrome panel, subtle enter/exit, readable over video/image; hidden by `[hidden]`. Import it from `src/css/main.css` in components section.

- [ ] **Step 3: Implement HUD helper**
  Create `src/js/hud.js` exporting `initHud(elements)`/`showHud(message, opts)` (fixed names chosen during implementation, documented in file). It must coalesce rapid updates (one timer, latest value wins) and cancel timer on hide.

- [ ] **Step 4: Trigger HUD for keyboard actions**
  In `src/js/keyboard-service.js`, call HUD for: play/pause, rewind/forward (`-10s` / `+10s`), volume up/down (`Volume NN%`), mute toggle, next/prev, fullscreen toggle, stop. Keep key handling behavior unchanged.

- [ ] **Step 5: Trigger HUD for pointer actions where useful**
  In `src/js/main.js` (or UI wiring), show HUD for volume slider changes and seek jumps (optional but recommended for consistency) without duplicating notices. Avoid firing HUD on every `timeupdate`.

- [ ] **Step 6: Manual check (user)**
  Run: user presses Space, arrows, M, N/P, F, S; drags volume/seek.
  Expected: HUD appears instantly with correct value, updates smoothly during repeats, disappears automatically, never blocks clicks.

- [ ] **Step 7: Commit**
  ```bash
  git add index.html src/css/components/hud.css src/css/main.css src/js/hud.js src/js/main.js src/js/keyboard-service.js src/js/ui.js
  git commit -m "feat: add instant HUD feedback for player actions"
  ```

### Task 4: Drag/drop and loading feedback

**Files:**
- Modify: `src/js/drag-drop-service.js`
- Modify: `src/js/player-service.js`
- Modify: `src/css/components/dropzone.css`
- Modify: `index.html` (only if a small loading indicator element is needed)

**Interfaces:**
- Consumes: drag events and `playerService.loadTextFile/addUrl/addFiles`.
- Produces: drag overlay shows item/count hint when available; text/remote loading shows a lightweight "Loading..." feedback and clears on success/failure.

- [ ] **Step 1: Improve drag-over feedback**
  In `src/js/drag-drop-service.js`, when dragging files, compute count from `dataTransfer.items/files` and expose it via a data attribute or callback (e.g. set `dropzone.dataset.dragCount` / update overlay text node). For URI drags keep generic "Drop to play".

- [ ] **Step 2: Reflect drag count in UI**
  In `src/css/components/dropzone.css` (and small HTML/JS hook if needed), display "Drop to play" plus count when `data-drag-count` is present (example: `Drop 3 files to play`). Keep existing dashed/corner highlight.

- [ ] **Step 3: Add loading feedback for text fetch**
  In `src/js/player-service.js` `loadTextFile`, show immediate loading state before fetch (e.g. `textView.textContent = 'Loading…'` and/or notice/HUD hook) and clear/replace on success or error. Ensure abort/timeout still surfaces existing errors.

- [ ] **Step 4: Add lightweight busy feedback for remote/link load start**
  In `src/js/player-service.js` `loadItem/addUrl`, provide immediate confirmation that loading started for remote/time media (notice or HUD "Loading link…"/"Opening…") without blocking; final state is confirmed by playback/UI.

- [ ] **Step 5: Manual check (user)**
  Run: user drags 1 and multiple files over the window; drops a remote https media link; opens a large/slow text URL if available.
  Expected: drag overlay shows count for files; loading state appears immediately; errors replace loading state.

- [ ] **Step 6: Commit**
  ```bash
  git add src/js/drag-drop-service.js src/js/player-service.js src/css/components/dropzone.css index.html
  git commit -m "feat: add drag and loading feedback"
  ```

### Task 5: Playlist item motion

**Files:**
- Modify: `src/css/components/playlist.css`
- Modify: `src/js/ui.js`
- Modify: `src/js/player-service.js` (only if state hooks needed)

**Interfaces:**
- Consumes: playlist render/update calls.
- Produces: subtle enter/highlight motion for newly added/active items and a short removal transition that does not break list indexing.

- [ ] **Step 1: Add CSS hooks for list motion**
  In `src/css/components/playlist.css`, add lightweight transitions for `.row-main/.row-remove` background/color and optional `.is-entering` / `.is-removing` classes (opacity/translate). Guard with reduced-motion behavior.

- [ ] **Step 2: Apply enter feedback on render**
  In `src/js/ui.js` `renderPlaylist`, mark newly rendered/current item for a brief enter class only when appropriate (avoid infinite re-animation on every timeupdate; no timeupdate calls render). Keep render idempotent.

- [ ] **Step 3: Animate removal safely**
  In `src/js/ui.js` or removal flow, add a small delay/class before `playerService.removeItem(index)` only when motion is enabled; otherwise remove immediately. Ensure the index used is captured at click time.

- [ ] **Step 4: Manual check (user)**
  Run: user adds several files, removes first/middle/last item, removes currently playing item.
  Expected: list updates feel responsive; correct item removed; active item/now playing stays consistent.

- [ ] **Step 5: Commit**
  ```bash
  git add src/css/components/playlist.css src/js/ui.js src/js/player-service.js
  git commit -m "style: add playlist feedback motion"
  ```

### Task 6: Verification and handoff

**Files:**
- Modify: none (unless fixes required)
- Test: `tests/*` (existing)

**Interfaces:**
- Produces: passing automated tests available in repo + a clear manual verification checklist for the user.

- [ ] **Step 1: Run automated tests**
  Run: `npm test`
  Expected: PASS (existing node tests).

- [ ] **Step 2: Run lint (if available/green in repo)**
  Run: `npm run lint`
  Expected: PASS, or report pre-existing issues separately (do not hide failures).

- [ ] **Step 3: Manual smoke checklist (user-run, no server)**
  User checks in browser by opening `index.html`:
  - Click Play/Pause/Stop/Next/Prev/Shuffle/Loop/Mute/Fullscreen: immediate visual response.
  - Press Space, Left/Right, Up/Down, M, N, P, S, F: HUD shows correct feedback.
  - Drag files over dropzone: overlay shows count and highlight.
  - Add valid/invalid link: success notice or inline error.
  - Open remote/text media: loading feedback appears then resolves.
  - Add/remove playlist items: list feedback is clear, no wrong item removed.
  - Enable OS reduced motion: no distracting animation, but feedback still visible.

- [ ] **Step 4: Commit verification note (optional, no code changes)**
  No commit unless code changed during fixes.

## Notes for Implementer

- Prefer one small helper module for HUD/timed notices over scattered timers.
- Do not add sounds/vibration; "instant feedback" here means visual/UI response.
- Keep labels short and language-neutral where possible (`+10s`, `-10s`, `Volume 60%`) because the app UI is currently English.
- If any feedback feels noisy during manual testing, reduce duration first (not more animation).
