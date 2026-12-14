import { LOOP_LABELS, RAIL_MEDIA_QUERY } from './constants.js';
import { shortName, typeLabel, formatTime } from './utils.js';

// عنصر التطبيق الجذر (يُستخدم لحالات CSS مثل rail-collapsed/is-dragging).
export const appEl = document.getElementById('app');

// مراجع عناصر DOM المستخدمة عبر التطبيق.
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

// طي/فتح لوحة القائمة الجانبية وتحديث حالة زر الوصولية.
export function setRailCollapsed(isCollapsed) {
  appEl.classList.toggle('rail-collapsed', isCollapsed);
  elements.railToggle.setAttribute('aria-expanded', String(!isCollapsed));
}

// عرض رسالة حالة/خطأ داخل منطقة العرض.
export function showStatus({ title, detail = '', actionLabel = '', onAction = null, tone = 'error' }) {
  elements.status.hidden = false;
  elements.status.dataset.tone = tone;
  elements.statusTitle.textContent = title;
  elements.statusDetail.textContent = detail;
  elements.statusDetail.hidden = !detail;
  elements.statusAction.hidden = !actionLabel;
  elements.statusAction.textContent = actionLabel;
  elements.statusAction.onclick = actionLabel && onAction ? onAction : null;
}

// إخفاء رسالة الحالة الحالية.
export function hideStatus() {
  elements.status.hidden = true;
  elements.statusAction.onclick = null;
}

// مزامنة واجهة المدة الزمنية مع بيانات الفيديو.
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

// تحديث شريط التقدم (النسبة المئوية) حسب موضع seek الحالي.
export function syncSeekProgress() {
  const max = parseFloat(elements.seekbar.max);
  const value = parseFloat(elements.seekbar.value);
  const percent = max > 0 && isFinite(value) ? (value / max) * 100 : 0;
  elements.seekbar.style.setProperty('--progress', `${percent}%`);
}

// تحديث حالة كتم الصوت في الواجهة.
export function updateMuteState(playerService) {
  const muted = playerService.getIsMuted();
  elements.volumeBtn.classList.toggle('is-muted', muted);
  elements.volumeBar.classList.toggle('is-muted', muted);
}

// مزامنة أزرار التشغيل/الصوت/التكرار/الخلط مع حالة المشغل.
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

// إعادة بناء قائمة التشغيل في DOM وفق حالة PlayerService الحالية.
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
      // على الشاشات الصغيرة نُغلق القائمة بعد الاختيار.
      if (window.matchMedia(RAIL_MEDIA_QUERY).matches) setRailCollapsed(true);
    });
    li.appendChild(row);
    elements.playlistEl.appendChild(li);
  });
  elements.count.textContent = String(playerService.items.length);
}
