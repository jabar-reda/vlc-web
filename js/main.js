import { formatTime } from './utils.js';
import { readSavedVolume, saveVolume } from './storage.js';
import { PlayerService } from './player-service.js';
import { DragDropService } from './drag-drop-service.js';
import { KeyboardService } from './keyboard-service.js';
import {
  appEl,
  elements,
  setRailCollapsed,
  showStatus,
  hideStatus,
  syncDurationUI,
  syncSeekProgress,
  syncTransportUI,
  updateMuteState,
  renderPlaylist,
} from './ui.js';

// حالة واجهة مشتركة بسيطة (تُمرَّر للخدمات عند الحاجة).
const uiState = {
  isSeeking: false, // منع تحديث شريط التقدم أثناء سحب المستخدم له
};

// إنشاء خدمة المشغل وربطها بعناصر DOM + callbacks للواجهة.
const playerService = new PlayerService(
  {
    video: elements.video,
    imageView: elements.imageView,
    textView: elements.textView,
    audioView: elements.audioView,
    audioTitle: elements.audioTitle,
    dropzone: elements.dropzone,
    placeholder: elements.placeholder,
    nowPlaying: elements.nowPlaying,
    seekbar: elements.seekbar,
    currentTime: elements.currentTime,
    totalTime: elements.totalTime,
  },
  uiState,
  {
    onPlaylistChange: () => renderPlaylist(playerService),
    onStatus: showStatus,
    onHideStatus: hideStatus,
    onDurationSync: syncDurationUI,
    onTransportSync: () => syncTransportUI(playerService),
  },
);

// استرجاع مستوى الصوت المحفوظ (إن وجد).
const savedVolume = readSavedVolume();
if (savedVolume !== null) {
  playerService.setVolume(savedVolume / 100);
}

// تفعيل خدمات السحب/الإفلات والاختصارات.
new DragDropService(elements.dropzone, playerService, appEl);
new KeyboardService(playerService);

// زر طي/فتح قائمة التشغيل.
elements.railToggle.addEventListener('click', () => {
  setRailCollapsed(!appEl.classList.contains('rail-collapsed'));
});

// فتح منتقي الملفات.
elements.openBtn.addEventListener('click', () => elements.fileInput.click());

// فتح/إغلاق نموذج إضافة الرابط مع تحديث حالة الوصولية.
function setLinkFormOpen(isOpen) {
  elements.linkForm.hidden = !isOpen;
  elements.addLinkBtn.setAttribute('aria-expanded', String(isOpen));
  elements.linkError.hidden = true;
  elements.linkInput.removeAttribute('aria-invalid');
  if (isOpen) {
    elements.linkInput.focus();
  } else {
    elements.addLinkBtn.focus();
  }
}

elements.addLinkBtn.addEventListener('click', () => {
  setLinkFormOpen(elements.linkForm.hidden);
});

// إضافة رابط وسائط من المستخدم.
elements.linkForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const value = elements.linkInput.value.trim();
  if (!value) {
    elements.linkInput.focus();
    return;
  }
  if (playerService.addUrl(value)) {
    elements.linkInput.value = '';
    setLinkFormOpen(false);
    return;
  }
  elements.linkInput.setAttribute('aria-invalid', 'true');
  elements.linkError.hidden = false;
  elements.linkError.textContent = 'Only http and https links can be opened.';
  elements.linkInput.focus();
});

// إغلاق نموذج الرابط بمفتاح Escape.
elements.linkForm.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  elements.linkInput.value = '';
  setLinkFormOpen(false);
});

// تحميل ملفات محلية مختارة من المستخدم.
elements.fileInput.addEventListener('change', async (e) => {
  const target = e.target;
  if (target.files && target.files.length) {
    await playerService.addFiles(target.files);
    target.value = ''; // السماح بإعادة اختيار نفس الملف لاحقًا
  }
});

// أزرار التحكم الأساسية.
elements.clearAll.addEventListener('click', () => playerService.clearPlaylist());
elements.prevBtn.addEventListener('click', () => playerService.prev());
elements.rewindBtn.addEventListener('click', () => playerService.rewind());
elements.playBtn.addEventListener('click', () => playerService.playPause());
elements.stopBtn.addEventListener('click', () => playerService.stop());
elements.forwardBtn.addEventListener('click', () => playerService.forward());
elements.nextBtn.addEventListener('click', () => playerService.next());

// تتبع سحب شريط التقدم لتجنب قفز المؤشر أثناء السحب.
elements.seekbar.addEventListener('pointerdown', (e) => {
  uiState.isSeeking = true;
  elements.seekbar.setPointerCapture(e.pointerId);
});
elements.seekbar.addEventListener('lostpointercapture', () => { uiState.isSeeking = false; });
elements.seekbar.addEventListener('pointercancel', () => { uiState.isSeeking = false; });
elements.seekbar.addEventListener('change', () => { uiState.isSeeking = false; });
window.addEventListener('pointerup', () => { uiState.isSeeking = false; });

// تحديث موضع التشغيل عند سحب/تغيير شريط التقدم.
elements.seekbar.addEventListener('input', () => {
  if (elements.video.duration && !isNaN(elements.video.duration)) {
    elements.video.currentTime = parseFloat(elements.seekbar.value);
  }
  syncSeekProgress();
});

// عدّاد خفيف لحفظ موضع التشغيل دوريًا أثناء التشغيل.
let positionTick = 0;

elements.video.addEventListener('timeupdate', () => {
  syncDurationUI();
  positionTick += 1;
  if (positionTick % 20 === 0) playerService.saveCurrentPosition();
  if (uiState.isSeeking || elements.seekbar.disabled) return;
  elements.seekbar.value = String(elements.video.currentTime);
  elements.currentTime.textContent = formatTime(elements.video.currentTime);
  syncSeekProgress();
});

// عند جاهزية بيانات الوسائط: تحديث المدة واسترجاع الموضع وعرض واجهة الصوت عند الحاجة.
elements.video.addEventListener('loadedmetadata', () => {
  syncDurationUI();
  playerService.restorePosition();
  playerService.showAudioIfNoPicture();
});
elements.video.addEventListener('durationchange', syncDurationUI);
elements.video.addEventListener('play', () => syncTransportUI(playerService));
elements.video.addEventListener('pause', () => {
  syncTransportUI(playerService);
  playerService.saveCurrentPosition();
});
elements.video.addEventListener('volumechange', () => {
  syncTransportUI(playerService);
  saveVolume(elements.video.volume * 100);
});

// التحكم بالصوت.
elements.volumeBar.addEventListener('input', () => {
  const volume = parseFloat(elements.volumeBar.value) / 100;
  elements.volumeBar.style.setProperty('--vol', `${elements.volumeBar.value}%`);
  playerService.setVolume(volume);
  updateMuteState(playerService);
});

elements.volumeBtn.addEventListener('click', () => {
  playerService.toggleMute();
  updateMuteState(playerService);
});

// ملء الشاشة.
elements.fullscreenBtn.addEventListener('click', () => {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    document.documentElement.requestFullscreen();
  }
});

document.addEventListener('fullscreenchange', () => {
  elements.fullscreenBtn.classList.toggle('is-fullscreen', !!document.fullscreenElement);
});

// أوضاع التشغيل (خلط/تكرار).
elements.shuffleBtn.addEventListener('click', () => {
  playerService.toggleShuffle();
  elements.shuffleBtn.classList.toggle('active', playerService.isShuffled);
});

elements.loopBtn.addEventListener('click', () => {
  playerService.cycleLoop();
  syncTransportUI(playerService);
});

// حفظ الحالة وتنظيف Object URLs قبل مغادرة الصفحة.
window.addEventListener('beforeunload', () => {
  playerService.saveCurrentPosition();
  saveVolume(elements.video.volume * 100);
  playerService.clearSubtitle();
  playerService.items.forEach((item) => {
    if (item.url && !item.remote) {
      URL.revokeObjectURL(item.url);
    }
  });
});

// تهيئة الواجهة عند التحميل.
syncTransportUI(playerService);
