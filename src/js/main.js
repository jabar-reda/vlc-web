import { formatTime, formatPlaybackRate } from './utils.js';
import { readSavedVolume, readSavedSpeed, saveVolume, saveSpeed } from './storage.js';
import { LOOP_LABELS } from './constants.js';
import { PlayerService } from './player-service.js';
import { DragDropService } from './drag-drop-service.js';
import { KeyboardService } from './keyboard-service.js';
import { initHud, showHud } from './hud.js';
import {
  appEl,
  elements,
  setRailCollapsed,
  setNowPlaying,
  showStatus,
  hideStatus,
  syncDurationUI,
  syncSeekProgress,
  syncTransportUI,
  updateMuteState,
  renderPlaylist,
  setSpeedMenuOpen,
  closeSpeedMenu,
  syncViewMode,
  setTextStatusMeta,
} from './ui.js';

// Shared UI state that is read by services during media updates.
const uiState = {
  isSeeking: false, // Prevents timeupdate from fighting the seek slider.
};

// Wire the player service to DOM elements and UI callbacks.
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
    onNowPlaying: setNowPlaying,
    onStatus: showStatus,
    onHideStatus: hideStatus,
    onDurationSync: syncDurationUI,
    onTransportSync: () => syncTransportUI(playerService),
    onViewMode: syncViewMode,
    onTextMeta: setTextStatusMeta,
  },
);

// Restore the saved volume (if any).
const savedVolume = readSavedVolume();
if (savedVolume !== null) {
  playerService.setVolume(savedVolume / 100);
}

// Restore the saved playback speed (if any).
const savedSpeed = readSavedSpeed();
if (savedSpeed !== null) {
  playerService.setPlaybackRate(savedSpeed);
}

// Seed the built-in demo items (shown in the playlist only until clicked).
playerService.seedDefaultItems();

// Initialize input handlers.
initHud({ hud: elements.hud, hudLabel: elements.hudLabel, hudValue: elements.hudValue });
new DragDropService(elements.dropzone, playerService, appEl);
new KeyboardService(playerService, showHud);

// Playlist rail toggle (mobile).
elements.railToggle.addEventListener('click', () => {
  setRailCollapsed(!appEl.classList.contains('rail-collapsed'));
});

// Open the file picker.
elements.openBtn.addEventListener('click', () => elements.fileInput.click());

// Show/hide the remote-link form.
function setLinkFormOpen(isOpen) {
  elements.linkForm.hidden = !isOpen;
  elements.addLinkBtn.setAttribute('aria-expanded', String(isOpen));
  elements.linkError.hidden = true;
  elements.linkError.textContent = '';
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

elements.linkInput.addEventListener('input', () => {
  elements.linkInput.removeAttribute('aria-invalid');
  elements.linkError.hidden = true;
  elements.linkError.textContent = '';
});

// Submit a remote media link.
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
  elements.linkError.textContent =
    'Use a direct http/https link to a supported media or text file.';
  elements.linkInput.focus();
});

// Close the link form with Escape.
elements.linkForm.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  elements.linkInput.value = '';
  setLinkFormOpen(false);
});

// Load files selected from the file picker.
elements.fileInput.addEventListener('change', async (e) => {
  const target = e.target;
  if (target.files && target.files.length) {
    await playerService.addFiles(target.files);
    target.value = ''; // Allow selecting the same file again.
  }
});

// Transport controls.
elements.clearAll.addEventListener('click', () => playerService.clearPlaylist());
elements.prevBtn.addEventListener('click', () => playerService.prev());
elements.rewindBtn.addEventListener('click', () => playerService.rewind());
elements.playBtn.addEventListener('click', () => playerService.playPause());
elements.stopBtn.addEventListener('click', () => playerService.stop());
elements.forwardBtn.addEventListener('click', () => playerService.forward());
elements.nextBtn.addEventListener('click', () => playerService.next());

// Track seek-slider interaction so timeupdate does not override it.
elements.seekbar.addEventListener('pointerdown', (e) => {
  uiState.isSeeking = true;
  elements.seekbar.setPointerCapture(e.pointerId);
});
elements.seekbar.addEventListener('lostpointercapture', () => {
  uiState.isSeeking = false;
});
elements.seekbar.addEventListener('pointercancel', () => {
  uiState.isSeeking = false;
});
elements.seekbar.addEventListener('change', () => {
  uiState.isSeeking = false;
});
window.addEventListener('pointerup', () => {
  uiState.isSeeking = false;
});

// Seek while the slider is being moved.
elements.seekbar.addEventListener('input', () => {
  if (elements.video.duration && !isNaN(elements.video.duration)) {
    elements.video.currentTime = parseFloat(elements.seekbar.value);
  }
  syncSeekProgress();
  showHud('Seek', formatTime(elements.video.currentTime));
});

// Keep time/progress UI in sync and periodically persist the resume position.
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

// When media metadata loads, sync duration, restore position, and detect audio-only video.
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

// Volume controls.
elements.volumeBar.addEventListener('input', () => {
  const volume = parseFloat(elements.volumeBar.value) / 100;
  elements.volumeBar.style.setProperty('--vol', `${elements.volumeBar.value}%`);
  playerService.setVolume(volume);
  updateMuteState(playerService);
  showHud('Volume', `${Math.round(volume * 100)}%`);
});

elements.volumeBtn.addEventListener('click', () => {
  const willMute = !playerService.getIsMuted();
  playerService.toggleMute();
  updateMuteState(playerService);
  showHud(willMute ? 'Muted' : 'Sound on');
});

// Fullscreen toggle.
elements.fullscreenBtn.addEventListener('click', () => {
  const willEnterFullscreen = !document.fullscreenElement;
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  } else {
    document.documentElement.requestFullscreen().catch(() => {});
  }
  showHud(willEnterFullscreen ? 'Fullscreen' : 'Exit fullscreen');
});

document.addEventListener('fullscreenchange', () => {
  elements.fullscreenBtn.classList.toggle('is-fullscreen', !!document.fullscreenElement);
});

// Shuffle/loop controls.
elements.shuffleBtn.addEventListener('click', () => {
  playerService.toggleShuffle();
  elements.shuffleBtn.classList.toggle('active', playerService.isShuffled);
  showHud('Shuffle', playerService.isShuffled ? 'On' : 'Off');
});

elements.loopBtn.addEventListener('click', () => {
  playerService.cycleLoop();
  syncTransportUI(playerService);
  showHud('Loop', LOOP_LABELS[playerService.loopMode]);
});

const speedControl = elements.speedBtn.closest('.speed-control');

elements.speedBtn.addEventListener('click', () => {
  setSpeedMenuOpen(true);
});

if (speedControl) {
  speedControl.addEventListener('pointerenter', () => {
    setSpeedMenuOpen(true);
  });

  speedControl.addEventListener('pointerleave', () => {
    closeSpeedMenu();
  });

  speedControl.addEventListener('focusin', () => {
    setSpeedMenuOpen(true);
  });

  speedControl.addEventListener('focusout', (e) => {
    const nextTarget = e.relatedTarget;
    if (nextTarget instanceof Node && speedControl.contains(nextTarget)) return;
    closeSpeedMenu();
  });
}

elements.speedOptions.forEach((option) => {
  option.addEventListener('click', () => {
    const rate = Number(option.dataset.speed);
    const applied = playerService.setPlaybackRate(rate);
    saveSpeed(applied);
    syncTransportUI(playerService);
    closeSpeedMenu();
    elements.speedBtn.focus();
    showHud('Speed', formatPlaybackRate(applied));
  });
});

document.addEventListener('click', (e) => {
  if (elements.speedMenu.hidden) return;
  if (e.target instanceof Node && speedControl?.contains(e.target)) {
    return;
  }
  closeSpeedMenu();
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || elements.speedMenu.hidden) return;
  e.preventDefault();
  closeSpeedMenu();
  elements.speedBtn.focus();
});

// Persist state and release local object URLs on unload.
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

// Initial UI sync.
syncViewMode(null);
syncTransportUI(playerService);
