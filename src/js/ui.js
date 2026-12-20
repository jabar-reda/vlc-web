import { LOOP_LABELS, RAIL_MEDIA_QUERY } from './constants.js';
import { shortName, typeLabel, formatTime, formatPlaybackRate } from './utils.js';

// Root app element (used for CSS state classes like rail-collapsed/is-dragging).
export const appEl = document.getElementById('app');

// Cached DOM references used by the UI and composition root.
export const elements = {
  stage: document.querySelector('.stage'),
  video: document.getElementById('video'),
  imageView: document.getElementById('imageView'),
  textView: document.getElementById('textView'),
  audioView: document.getElementById('audioView'),
  audioTitle: document.getElementById('audioTitle'),
  dropzone: document.getElementById('dropzone'),
  placeholder: document.querySelector('.placeholder'),
  playlistEl: document.getElementById('playlist'),
  seekbar: document.getElementById('seekbar'),
  currentTime: document.getElementById('currentTime'),
  totalTime: document.getElementById('totalTime'),
  nowPlaying: document.getElementById('nowPlaying'),
  status: document.getElementById('status'),
  statusTitle: document.getElementById('statusTitle'),
  statusDetail: document.getElementById('statusDetail'),
  statusAction: document.getElementById('statusAction'),
  statusDismiss: document.getElementById('statusDismiss'),
  hud: document.getElementById('hud'),
  hudLabel: document.getElementById('hudLabel'),
  hudValue: document.getElementById('hudValue'),
  playBtn: document.getElementById('playBtn'),
  prevBtn: document.getElementById('prevBtn'),
  nextBtn: document.getElementById('nextBtn'),
  stopBtn: document.getElementById('stopBtn'),
  rewindBtn: document.getElementById('rewindBtn'),
  forwardBtn: document.getElementById('forwardBtn'),
  fullscreenBtn: document.getElementById('fullscreenBtn'),
  shuffleBtn: document.getElementById('shuffleBtn'),
  loopBtn: document.getElementById('loopBtn'),
  speedBtn: document.getElementById('speedBtn'),
  speedMenu: document.getElementById('speedMenu'),
  speedOptions: Array.from(document.querySelectorAll('.speed-option')),
  volumeBar: document.getElementById('volumeBar'),
  volumeBtn: document.getElementById('volumeBtn'),
  railToggle: document.getElementById('railToggle'),
  linkForm: document.getElementById('linkForm'),
  linkInput: document.getElementById('linkInput'),
  linkError: document.getElementById('linkError'),
  addLinkBtn: document.getElementById('addLinkBtn'),
  openBtn: document.getElementById('openBtn'),
  fileInput: document.getElementById('fileInput'),
  clearAll: document.getElementById('clearAll'),
  count: document.getElementById('count'),
  controls: document.getElementById('controls'),
  textStatusBar: document.getElementById('textStatusBar'),
  textStatusType: document.getElementById('textStatusType'),
  textStatusName: document.getElementById('textStatusName'),
  textStatusMeta: document.getElementById('textStatusMeta'),
};

// Collapse/expand the playlist rail (mobile layout).
export function setRailCollapsed(isCollapsed) {
  appEl.classList.toggle('rail-collapsed', isCollapsed);
  elements.railToggle.setAttribute('aria-expanded', String(!isCollapsed));
}

// Open/close the playback speed menu.
export function setSpeedMenuOpen(isOpen) {
  if (elements.speedBtn.disabled && isOpen) return;
  elements.speedMenu.hidden = !isOpen;
  elements.speedBtn.setAttribute('aria-expanded', String(isOpen));
}

export function closeSpeedMenu() {
  setSpeedMenuOpen(false);
}

// Update the "Now playing" label.
export function setNowPlaying(item) {
  elements.nowPlaying.textContent = '';
  if (!item) {
    elements.nowPlaying.textContent = 'No file loaded';
    return;
  }

  const typeSpan = document.createElement('span');
  typeSpan.className = 't';
  typeSpan.textContent = typeLabel(item.type);
  elements.nowPlaying.appendChild(typeSpan);
  elements.nowPlaying.appendChild(document.createTextNode(` \u2013 ${item.name}`));
}

// Switch bottom bar mode: full controls for media, compact controls for image, thin status bar for text.
export function syncViewMode(item) {
  const type = item && item.type ? item.type : 'empty';
  const view =
    type === 'text'
      ? 'text'
      : type === 'image'
        ? 'image'
        : type === 'video' || type === 'audio'
          ? 'media'
          : 'empty';
  const isText = view === 'text';

  elements.stage.dataset.view = view;
  elements.controls.hidden = isText;
  elements.textStatusBar.hidden = !isText;

  if (isText) {
    elements.textStatusType.textContent = typeLabel(item.type);
    elements.textStatusName.textContent = item.name;
    elements.textStatusName.title = item.name;
    elements.textStatusMeta.textContent = 'Loading…';
  } else {
    elements.textStatusType.textContent = 'TEXT';
    elements.textStatusName.textContent = '';
    elements.textStatusName.removeAttribute('title');
    elements.textStatusMeta.textContent = '—';
  }
}

// Update the thin text status bar metadata (e.g. "120 lines  4.2 KB").
export function setTextStatusMeta(meta) {
  elements.textStatusMeta.textContent = meta || '—';
}

let statusHideTimer = 0;
let statusDismissTimer = 0;
let statusReturnFocus = null;

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clearStatusTimers() {
  if (statusHideTimer) {
    window.clearTimeout(statusHideTimer);
    statusHideTimer = 0;
  }
  if (statusDismissTimer) {
    window.clearTimeout(statusDismissTimer);
    statusDismissTimer = 0;
  }
}

function finishStatusHide() {
  elements.status.hidden = true;
  elements.status.classList.remove('is-visible');
  elements.statusAction.onclick = null;
  if (statusReturnFocus) {
    const target =
      statusReturnFocus !== document.body && document.contains(statusReturnFocus)
        ? statusReturnFocus
        : elements.openBtn;
    target.focus();
    statusReturnFocus = null;
  }
}

// Show a status/error message with an optional action button.
export function showStatus({
  title,
  detail = '',
  actionLabel = '',
  onAction = null,
  tone = 'error',
  duration = 0,
}) {
  clearStatusTimers();
  const isBlocking = tone === 'error';
  const hasAction = Boolean(actionLabel && onAction);
  elements.status.setAttribute('role', isBlocking ? 'alert' : 'status');
  elements.status.setAttribute('aria-live', isBlocking ? 'assertive' : 'polite');
  elements.status.setAttribute('aria-atomic', 'true');
  if (isBlocking && !statusReturnFocus) {
    statusReturnFocus = document.activeElement;
  }
  elements.status.hidden = false;
  elements.status.dataset.tone = tone;
  elements.statusTitle.textContent = title;
  elements.statusDetail.textContent = detail;
  elements.statusDetail.hidden = !detail;
  elements.statusAction.hidden = !hasAction;
  elements.statusAction.textContent = actionLabel;
  elements.statusAction.onclick = hasAction ? onAction : null;

  // Make the transition visible even when status was previously hidden.
  elements.status.classList.remove('is-visible');
  if (prefersReducedMotion()) {
    elements.status.classList.add('is-visible');
  } else {
    window.requestAnimationFrame(() => {
      elements.status.classList.add('is-visible');
    });
  }

  if (isBlocking) {
    (hasAction ? elements.statusAction : elements.statusDismiss).focus();
  }

  if (duration > 0 && tone === 'notice') {
    statusHideTimer = window.setTimeout(() => {
      statusHideTimer = 0;
      hideStatus();
    }, duration);
  }
}

// Hide the status message.
export function hideStatus() {
  clearStatusTimers();
  if (elements.status.hidden) return;

  if (prefersReducedMotion()) {
    finishStatusHide();
    return;
  }

  elements.status.classList.remove('is-visible');
  statusDismissTimer = window.setTimeout(() => {
    statusDismissTimer = 0;
    finishStatusHide();
  }, 180);
}

elements.statusDismiss.addEventListener('click', hideStatus);

// Sync seekbar bounds and total time with the current media duration.
export function syncDurationUI() {
  const duration = elements.video.duration;
  const isKnown = isFinite(duration) && duration > 0;
  elements.seekbar.disabled = !isKnown;
  if (!isKnown) {
    if (elements.totalTime.textContent !== '--:--') {
      elements.totalTime.textContent = '--:--';
    }
    elements.seekbar.style.setProperty('--progress', '0%');
    return;
  }
  const max = String(duration);
  if (elements.seekbar.max !== max) {
    elements.seekbar.max = max;
    elements.totalTime.textContent = formatTime(duration);
  }
  syncSeekProgress();
}

// Update the seekbar progress fill based on the current value.
export function syncSeekProgress() {
  const max = parseFloat(elements.seekbar.max);
  const value = parseFloat(elements.seekbar.value);
  const percent = max > 0 && isFinite(value) ? (value / max) * 100 : 0;
  elements.seekbar.style.setProperty('--progress', `${percent}%`);
}

// Update the mute button/icon state.
export function updateMuteState(playerService) {
  const muted = playerService.getIsMuted();
  elements.volumeBtn.classList.toggle('is-muted', muted);
  elements.volumeBar.classList.toggle('is-muted', muted);
  const label = muted ? 'Unmute' : 'Mute';
  elements.volumeBtn.setAttribute('aria-label', label);
  elements.volumeBtn.title = `${label} (M)`;
}

// Sync control availability based on the current playlist/item.
export function syncControlsAvailability(playerService) {
  const item = playerService.items[playerService.currentIndex];
  const hasItems = playerService.items.length > 0;
  const isTimeMedia = Boolean(item && (item.type === 'video' || item.type === 'audio'));
  const hasMultiple = playerService.items.length > 1;
  const hasKnownDuration = isFinite(elements.video.duration) && elements.video.duration > 0;

  elements.playBtn.disabled = !isTimeMedia;
  elements.stopBtn.disabled = !isTimeMedia;
  elements.rewindBtn.disabled = !isTimeMedia;
  elements.forwardBtn.disabled = !isTimeMedia;
  elements.seekbar.disabled = !isTimeMedia || !hasKnownDuration;
  elements.prevBtn.disabled = !hasMultiple;
  elements.nextBtn.disabled = !hasMultiple;
  elements.shuffleBtn.disabled = !hasItems;
  elements.loopBtn.disabled = !hasItems;
  elements.speedBtn.disabled = !isTimeMedia;
  elements.clearAll.disabled = !hasItems;
}

// Sync transport buttons and toggles with the current player state.
export function syncTransportUI(playerService) {
  const isPlaying = !elements.video.paused;
  elements.playBtn.classList.toggle('is-playing', isPlaying);
  elements.playBtn.setAttribute('aria-pressed', String(isPlaying));
  elements.audioView.classList.toggle('is-playing', isPlaying);

  const volumePercent = Math.round(playerService.getVolume() * 100);
  elements.volumeBar.value = String(volumePercent);
  elements.volumeBar.style.setProperty('--vol', `${volumePercent}%`);
  updateMuteState(playerService);

  elements.fullscreenBtn.classList.toggle('is-fullscreen', !!document.fullscreenElement);
  elements.shuffleBtn.classList.toggle('active', playerService.isShuffled);
  elements.shuffleBtn.setAttribute('aria-pressed', String(playerService.isShuffled));

  const isLooped = playerService.loopMode !== 'off';
  elements.loopBtn.classList.toggle('active', isLooped);
  elements.loopBtn.setAttribute('aria-pressed', String(isLooped));
  elements.loopBtn.dataset.mode = playerService.loopMode;
  elements.loopBtn.setAttribute('aria-label', LOOP_LABELS[playerService.loopMode]);
  elements.loopBtn.title = LOOP_LABELS[playerService.loopMode];

  const speedLabel = formatPlaybackRate(playerService.getPlaybackRate());
  elements.speedBtn.textContent = speedLabel;
  elements.speedBtn.title = `Playback speed ${speedLabel}`;
  elements.speedBtn.setAttribute('aria-label', `Playback speed ${speedLabel}`);
  elements.speedOptions.forEach((option) => {
    const value = Number(option.dataset.speed);
    const selected = value === playerService.getPlaybackRate();
    option.classList.toggle('is-selected', selected);
    option.setAttribute('aria-selected', String(selected));
  });

  syncControlsAvailability(playerService);
  if (elements.speedBtn.disabled) {
    closeSpeedMenu();
  }
}

// Render the playlist and wire item selection.
export function renderPlaylist(playerService) {
  elements.playlistEl.textContent = '';
  playerService.items.forEach((item, index) => {
    const li = document.createElement('li');
    if (index === playerService.currentIndex) {
      li.className = 'active';
      li.setAttribute('aria-current', 'true');
    }

    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'row-main';
    row.dataset.index = String(index);
    row.title = `${item.name} \u2013 ${item.type}`;

    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = String(index + 1).padStart(2, '0');

    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = shortName(item.name);

    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = typeLabel(item.type);

    row.appendChild(num);
    row.appendChild(label);
    row.appendChild(tag);
    row.addEventListener('click', () => {
      playerService.loadItem(index);
      // Auto-collapse the rail on small screens after selection.
      if (window.matchMedia(RAIL_MEDIA_QUERY).matches) setRailCollapsed(true);
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'row-remove';
    removeBtn.dataset.index = String(index);
    removeBtn.setAttribute('aria-label', `Remove ${item.name}`);
    removeBtn.title = 'Remove from playlist';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (removeBtn.disabled) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        playerService.removeItem(index);
        return;
      }
      removeBtn.disabled = true;
      li.classList.add('is-removing');
      window.setTimeout(() => playerService.removeItem(index), 120);
    });

    const rowWrap = document.createElement('div');
    rowWrap.className = 'row';
    rowWrap.appendChild(row);
    rowWrap.appendChild(removeBtn);

    li.appendChild(rowWrap);
    elements.playlistEl.appendChild(li);
  });
  elements.count.textContent = String(playerService.items.length);
  syncControlsAvailability(playerService);
}
