import { LOOP_LABELS, RAIL_MEDIA_QUERY } from './constants.js';
import { shortName, typeLabel, formatTime } from './utils.js';

// Root app element (used for CSS state classes like rail-collapsed/is-dragging).
export const appEl = document.getElementById('app');

// Cached DOM references used by the UI and composition root.
export const elements = {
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
  playBtn: document.getElementById('playBtn'),
  prevBtn: document.getElementById('prevBtn'),
  nextBtn: document.getElementById('nextBtn'),
  stopBtn: document.getElementById('stopBtn'),
  rewindBtn: document.getElementById('rewindBtn'),
  forwardBtn: document.getElementById('forwardBtn'),
  fullscreenBtn: document.getElementById('fullscreenBtn'),
  shuffleBtn: document.getElementById('shuffleBtn'),
  loopBtn: document.getElementById('loopBtn'),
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
};

// Collapse/expand the playlist rail (mobile layout).
export function setRailCollapsed(isCollapsed) {
  appEl.classList.toggle('rail-collapsed', isCollapsed);
  elements.railToggle.setAttribute('aria-expanded', String(!isCollapsed));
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

// Show a status/error message with an optional action button.
export function showStatus({
  title,
  detail = '',
  actionLabel = '',
  onAction = null,
  tone = 'error',
}) {
  elements.status.hidden = false;
  elements.status.dataset.tone = tone;
  elements.statusTitle.textContent = title;
  elements.statusDetail.textContent = detail;
  elements.statusDetail.hidden = !detail;
  elements.statusAction.hidden = !actionLabel;
  elements.statusAction.textContent = actionLabel;
  elements.statusAction.onclick = actionLabel && onAction ? onAction : null;
}

// Hide the status message.
export function hideStatus() {
  elements.status.hidden = true;
  elements.statusAction.onclick = null;
}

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
    row.className = 'row';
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
    li.appendChild(row);
    elements.playlistEl.appendChild(li);
  });
  elements.count.textContent = String(playerService.items.length);
}
