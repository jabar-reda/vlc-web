import {
  DEFAULT_ITEMS,
  DEFAULT_PLAYBACK_SPEED,
  LOOP_MODES,
  PLAYBACK_SPEEDS,
  RESUME_END_MARGIN,
  RESUME_MIN_SECONDS,
} from './constants.js';
import { classify, isSupportedUrlName, formatBytes } from './utils.js';
import { highlightText } from './text-highlight.js';
import { isSupportedSource, srtToVtt, entryName, readM3U, readPLS } from './playlist.js';
import { itemKey, readSavedPositions, savePosition, removeSavedPosition } from './storage.js';

const noop = () => {};
const RESTORE_VOLUME = 0.5;

// Manages playlist state, media loading, and playback behavior.
export class PlayerService {
  constructor(elements, uiState, callbacks = {}) {
    // Playlist and playback state.
    this.items = [];
    this.currentIndex = -1;
    this.isPlaying = false;
    this.isShuffled = false;
    this.loopMode = 'off';
    this.playbackRate = DEFAULT_PLAYBACK_SPEED;
    this.uiState = uiState;

    // Subtitle state (object URL + track element).
    this.subtitleUrl = null;
    this.subtitleTrack = null;

    // UI callbacks provided by the composition root.
    this.callbacks = {
      onPlaylistChange: callbacks.onPlaylistChange || noop,
      onNowPlaying: callbacks.onNowPlaying || noop,
      onStatus: callbacks.onStatus || noop,
      onHideStatus: callbacks.onHideStatus || noop,
      onDurationSync: callbacks.onDurationSync || noop,
      onTransportSync: callbacks.onTransportSync || noop,
      onViewMode: callbacks.onViewMode || noop,
      onTextMeta: callbacks.onTextMeta || noop,
    };

    // DOM elements used by the service.
    this.video = elements.video;
    this.imageView = elements.imageView;
    this.textView = elements.textView;
    this.audioView = elements.audioView;
    this.audioTitle = elements.audioTitle;
    this.dropzone = elements.dropzone;
    this.placeholder = elements.placeholder;
    this.seekbar = elements.seekbar;
    this.currentTimeEl = elements.currentTime;
    this.totalTimeEl = elements.totalTime;

    this.setupEventListeners();
  }

  // Keep internal playback state in sync with media events.
  setupEventListeners() {
    this.video.addEventListener('play', () => (this.isPlaying = true));
    this.video.addEventListener('pause', () => (this.isPlaying = false));
    this.video.addEventListener('ended', () => this.handleEnded());
    this.video.addEventListener('error', () => this.handleError());
    this.imageView.addEventListener('error', () => this.handleImageError());
  }

  // Add the built-in demo items to the playlist without loading them.
  seedDefaultItems() {
    if (this.items.some((item) => item.isDefault)) return;
    this.items.push(...DEFAULT_ITEMS.map((item) => ({ ...item })));
    this.callbacks.onPlaylistChange();
  }

  // Load and display a playlist item by index.
  loadItem(index) {
    this.uiState.isSeeking = false;
    if (index < 0 || index >= this.items.length) return;
    this.saveCurrentPosition();

    const item = this.items[index];
    this.currentIndex = index;

    this.clearSubtitle();
    this.callbacks.onHideStatus();
    this.hideAllMedia();
    this.callbacks.onViewMode(item);

    // Show the appropriate viewer for the item type.
    if (item.type === 'video' || item.type === 'audio') {
      this.imageView.alt = '';
      if (item.type === 'audio') {
        this.audioTitle.textContent = item.name;
        this.audioView.style.display = 'flex';
      } else {
        this.video.style.display = 'block';
      }
      this.video.src = item.url;
      this.video.playbackRate = this.playbackRate;
      this.video.defaultPlaybackRate = this.playbackRate;
      this.video.load();
      this.video.play().catch(() => {});
    } else if (item.type === 'image') {
      this.imageView.alt = item.name;
      this.imageView.style.display = 'block';
      this.imageView.src = item.url;
      this.video.removeAttribute('src');
      this.video.load();
      this.resetSeekUI();
    } else {
      // Text/unknown: render the file contents in the text view.
      this.imageView.alt = '';
      this.textView.style.display = 'block';
      this.video.removeAttribute('src');
      this.video.load();
      this.resetSeekUI();
      this.loadTextFile(item);
    }

    // Immediate feedback for remote loads.
    if (item.remote && !item.isDefault) {
      this.callbacks.onStatus({
        tone: 'notice',
        title: item.type === 'text' ? 'Loading text...' : 'Loading media...',
        detail: item.name,
        duration: 1500,
      });
    }

    // Update the "Now playing" label.
    this.callbacks.onNowPlaying(item);
    this.callbacks.onPlaylistChange();
  }

  // Show the audio view when a "video" file has no video track.
  showAudioIfNoPicture() {
    if (this.video.videoWidth > 0) return;
    const item = this.items[this.currentIndex];
    if (!item || item.type !== 'video') return;
    this.video.style.display = 'none';
    this.audioTitle.textContent = item.name;
    this.audioView.style.display = 'flex';
  }

  // Hide all media views and pause playback.
  hideAllMedia() {
    this.video.pause();
    this.video.style.display = 'none';
    this.imageView.style.display = 'none';
    this.imageView.alt = '';
    this.textView.style.display = 'none';
    this.audioView.style.display = 'none';
    this.placeholder.style.display = 'none';
  }

  // Reset seek/time UI for non-time-based media.
  resetSeekUI() {
    this.seekbar.disabled = true;
    this.seekbar.max = '100';
    this.seekbar.value = '0';
    this.seekbar.style.setProperty('--progress', '0%');
    this.currentTimeEl.textContent = '00:00';
    this.totalTimeEl.textContent = '--:--';
  }

  // Toggle play/pause for the current video or audio item.
  playPause() {
    const item = this.items[this.currentIndex];
    if (!item || (item.type !== 'video' && item.type !== 'audio')) return;
    if (this.video.paused) {
      this.video.play().catch(() => {});
    } else {
      this.video.pause();
    }
  }

  // Stop playback and reset the media position.
  stop() {
    this.video.pause();
    this.video.currentTime = 0;
    this.seekbar.value = '0';
    this.seekbar.style.setProperty('--progress', '0%');
    this.currentTimeEl.textContent = '00:00';
    this.isPlaying = false;
  }

  // Stop playback and clear the current media source.
  unload() {
    this.stop();
    this.clearSubtitle();
    this.video.removeAttribute('src');
    this.video.load();
  }

  // Attach a subtitle file (.vtt or .srt converted to .vtt).
  async attachSubtitle(file) {
    this.clearSubtitle();

    const name = file.name.toLowerCase();
    const isVtt = name.endsWith('.vtt');
    if (!isVtt && !name.endsWith('.srt')) {
      this.callbacks.onStatus({
        title: 'Subtitle format not supported',
        detail: 'Only .vtt and .srt subtitle files can be attached.',
      });
      return;
    }

    try {
      const blob = isVtt ? file : new Blob([srtToVtt(await file.text())], { type: 'text/vtt' });
      this.subtitleUrl = URL.createObjectURL(blob);

      const track = document.createElement('track');
      track.kind = 'subtitles';
      track.label = file.name;
      track.srclang = 'und';
      track.default = true;
      track.src = this.subtitleUrl;
      this.video.appendChild(track);
      this.subtitleTrack = track;
      track.track.mode = 'showing';
      this.callbacks.onStatus({
        tone: 'notice',
        title: 'Subtitle attached',
        detail: file.name,
        duration: 1800,
      });
    } catch {
      this.callbacks.onStatus({
        title: 'Could not read the subtitle file',
        detail: `${file.name} could not be loaded.`,
      });
    }
  }

  // Remove the current subtitle track and revoke its object URL.
  clearSubtitle() {
    if (this.subtitleTrack) {
      this.subtitleTrack.remove();
      this.subtitleTrack = null;
    }
    if (this.subtitleUrl) {
      URL.revokeObjectURL(this.subtitleUrl);
      this.subtitleUrl = null;
    }
  }

  // Persist the current playback position for resumable media.
  saveCurrentPosition() {
    const item = this.items[this.currentIndex];
    if (!item || item.isDefault || (item.type !== 'video' && item.type !== 'audio')) return;
    const time = this.video.currentTime;
    if (!isFinite(time) || time < 1) return;
    const duration = this.video.duration;
    if (isFinite(duration) && duration - time < RESUME_END_MARGIN) return;
    savePosition(item, Math.floor(time));
  }

  // Restore a saved playback position when appropriate.
  restorePosition() {
    const item = this.items[this.currentIndex];
    if (!item || item.isDefault || (item.type !== 'video' && item.type !== 'audio')) return;
    const saved = readSavedPositions()[itemKey(item)];
    if (!isFinite(saved) || saved < RESUME_MIN_SECONDS) return;
    const duration = this.video.duration;
    if (!isFinite(duration) || saved > duration - RESUME_END_MARGIN) return;
    this.video.currentTime = saved;
  }

  // Pick a random playlist index different from the current one.
  randomIndex() {
    if (this.items.length === 1) return this.currentIndex;
    let idx;
    do {
      idx = Math.floor(Math.random() * this.items.length);
    } while (idx === this.currentIndex);
    return idx;
  }

  // Play the next item (or a random one when shuffle is on).
  next() {
    if (!this.items.length) return;
    let idx;
    if (this.isShuffled) {
      idx = this.randomIndex();
    } else {
      idx = (this.currentIndex + 1) % this.items.length;
    }
    this.loadItem(idx);
  }

  // Play the previous item (or a random one when shuffle is on).
  prev() {
    if (!this.items.length) return;
    let idx;
    if (this.isShuffled) {
      idx = this.randomIndex();
    } else {
      idx = (this.currentIndex - 1 + this.items.length) % this.items.length;
    }
    this.loadItem(idx);
  }

  // Seek backward by 10 seconds.
  rewind() {
    this.video.currentTime = Math.max(0, this.video.currentTime - 10);
  }

  // Seek forward by 10 seconds.
  forward() {
    this.video.currentTime = Math.min(this.video.duration || Infinity, this.video.currentTime + 10);
  }

  // Toggle shuffle mode.
  toggleShuffle() {
    this.isShuffled = !this.isShuffled;
  }

  // Cycle loop mode: off -> one -> all.
  cycleLoop() {
    const nextMode = LOOP_MODES[(LOOP_MODES.indexOf(this.loopMode) + 1) % LOOP_MODES.length];
    this.loopMode = nextMode;
  }

  // Toggle mute.
  toggleMute() {
    if (this.video.volume === 0) {
      this.setVolume(RESTORE_VOLUME);
      return;
    }
    this.video.muted = !this.video.muted;
  }

  // Set volume (0..1) and unmute.
  setVolume(volume) {
    this.video.volume = Math.max(0, Math.min(1, volume));
    this.video.muted = false;
  }

  // Return the effective volume (0 when muted).
  getVolume() {
    return this.video.muted ? 0 : this.video.volume;
  }

  // True when audio is muted or volume is zero.
  getIsMuted() {
    return this.video.muted || this.video.volume === 0;
  }

  // Return the current playback speed.
  getPlaybackRate() {
    return this.playbackRate;
  }

  // Set playback speed for audio/video.
  setPlaybackRate(rate) {
    if (!Number.isFinite(rate) || !PLAYBACK_SPEEDS.includes(rate)) return this.playbackRate;
    this.playbackRate = rate;
    this.video.playbackRate = rate;
    this.video.defaultPlaybackRate = rate;
    return this.playbackRate;
  }

  // Cycle playback speed through the supported values.
  cyclePlaybackRate() {
    const currentIndex = PLAYBACK_SPEEDS.indexOf(this.playbackRate);
    const safeIndex =
      currentIndex === -1 ? PLAYBACK_SPEEDS.indexOf(DEFAULT_PLAYBACK_SPEED) : currentIndex;
    const nextRate = PLAYBACK_SPEEDS[(safeIndex + 1) % PLAYBACK_SPEEDS.length];
    return this.setPlaybackRate(nextRate);
  }

  // Add local files (media, playlists, subtitles) to the playlist.
  async addFiles(files) {
    const entries = [];
    const subtitleFiles = [];
    let skipped = 0;

    for (const file of Array.from(files)) {
      const type = classify(file.name);

      // Subtitle files are attached to the currently playing video.
      if (type === 'sub') {
        subtitleFiles.push(file);
        continue;
      }

      if (type === 'playlist') {
        try {
          const text = await file.text();
          const parsed = file.name.toLowerCase().endsWith('.pls') ? readPLS(text) : readM3U(text);
          entries.push(...parsed.entries);
          skipped += parsed.skipped;
        } catch {
          this.callbacks.onStatus({
            title: 'Could not read the playlist',
            detail: `${file.name} could not be parsed.`,
          });
        }
        continue;
      }

      entries.push({
        name: file.name,
        type,
        url: URL.createObjectURL(file),
        file,
      });
    }

    const start = this.items.length;
    this.items = [...this.items, ...entries];
    if (this.currentIndex === -1 && entries.length) {
      this.loadItem(start);
    } else if (entries.length) {
      this.callbacks.onPlaylistChange();
    }

    if (skipped > 0) {
      this.callbacks.onStatus({
        tone: 'notice',
        title:
          entries.length > 0
            ? `Added ${entries.length}, skipped ${skipped}`
            : 'Some entries were skipped',
        detail: `${skipped} ${skipped === 1 ? 'entry was' : 'entries were'} skipped because only http and https links can be played.`,
        duration: 3500,
      });
    } else if (entries.length > 0) {
      this.callbacks.onStatus({
        tone: 'notice',
        title: `${entries.length} ${entries.length === 1 ? 'file added' : 'files added'}`,
        detail: '',
        duration: 1800,
      });
    }

    // Attach the first subtitle to the currently playing video, if any.
    if (subtitleFiles.length) {
      const current = this.items[this.currentIndex];
      if (current && current.type === 'video') {
        await this.attachSubtitle(subtitleFiles[0]);
      } else {
        this.callbacks.onStatus({
          title: 'Open a video first',
          detail: 'A subtitle file attaches to the video that is playing.',
        });
      }
    }
  }

  // Add a remote http/https URL to the playlist and play it.
  addUrl(url) {
    const trimmed = (url || '').trim();
    if (!isSupportedSource(trimmed)) {
      this.callbacks.onStatus({
        title: 'Link not supported',
        detail: 'Only http and https links can be opened.',
      });
      return false;
    }
    const fileName = entryName(trimmed);
    if (!isSupportedUrlName(fileName)) {
      this.callbacks.onStatus({
        title: 'Link not supported',
        detail:
          'Use a direct http/https link to a supported media or text file (for example .mp4, .mp3, .png, .txt).',
      });
      return false;
    }
    const item = { name: fileName, type: classify(fileName), remote: true, url: trimmed };
    this.items.push(item);
    this.loadItem(this.items.length - 1);
    this.callbacks.onStatus({
      tone: 'notice',
      title: 'Link added',
      detail: fileName,
      duration: 1800,
    });
    return true;
  }

  // Remove one playlist item and keep playback state consistent.
  removeItem(index) {
    if (index < 0 || index >= this.items.length) return;

    const [removed] = this.items.splice(index, 1);
    if (removed) {
      removeSavedPosition(removed);
      if (removed.url && !removed.remote) URL.revokeObjectURL(removed.url);
    }

    if (this.items.length === 0) {
      this.currentIndex = -1;
      this.callbacks.onNowPlaying(null);
      this.callbacks.onViewMode(null);
      this.unload();
      this.hideAllMedia();
      this.resetSeekUI();
      this.callbacks.onHideStatus();
      this.placeholder.style.display = 'flex';
      this.callbacks.onPlaylistChange();
      return;
    }

    if (index === this.currentIndex) {
      const nextIndex = Math.min(index, this.items.length - 1);
      this.currentIndex = -1;
      this.loadItem(nextIndex);
      return;
    }

    if (index < this.currentIndex) {
      this.currentIndex -= 1;
    }

    this.callbacks.onPlaylistChange();
  }

  // Clear the playlist and release local object URLs.
  clearPlaylist() {
    const hadItems = this.items.length > 0;
    this.items.forEach((item) => {
      if (item.url && !item.remote) URL.revokeObjectURL(item.url);
    });
    this.items = [];
    this.currentIndex = -1;
    this.callbacks.onNowPlaying(null);
    this.callbacks.onViewMode(null);
    this.unload();
    this.hideAllMedia();
    this.resetSeekUI();
    this.callbacks.onHideStatus();
    this.placeholder.style.display = 'flex';
    this.callbacks.onPlaylistChange();
    if (hadItems) {
      this.callbacks.onStatus({
        tone: 'notice',
        title: 'Playlist cleared',
        detail: '',
        duration: 1500,
      });
    }
  }

  // Fetch and display a text file's contents.
  async loadTextFile(item) {
    const MAX_TEXT_BYTES = 2 * 1024 * 1024; // 2 MB safety limit
    this.textView.textContent = 'Loading…';
    this.callbacks.onTextMeta('Loading…');
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 10000) : null;

    try {
      const options = controller ? { signal: controller.signal } : undefined;
      const res = await fetch(item.url, options);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const contentLength = res.headers.get('content-length');
      if (contentLength && Number(contentLength) > MAX_TEXT_BYTES) {
        throw new Error('File is too large to display as text');
      }

      const text = await res.text();
      if (text.length > MAX_TEXT_BYTES) {
        throw new Error('File is too large to display as text');
      }

      if (this.items[this.currentIndex] !== item) return;
      this.textView.innerHTML = highlightText(text, item.name);

      const lines = text === '' ? 0 : text.split(/\r?\n/).length;
      const size =
        item.file && typeof item.file.size === 'number'
          ? item.file.size
          : contentLength && Number.isFinite(Number(contentLength))
            ? Number(contentLength)
            : new Blob([text]).size;
      const lineLabel = lines === 1 ? '1 line' : `${lines} lines`;
      const sizeLabel = formatBytes(size);
      this.callbacks.onTextMeta(sizeLabel ? `${lineLabel}  ${sizeLabel}` : lineLabel);
    } catch (e) {
      if (this.items[this.currentIndex] !== item) return;
      this.textView.textContent = `Could not read file: ${item.name}`;
      this.callbacks.onTextMeta('—');
      const detail =
        e && e.name === 'AbortError'
          ? 'The request timed out.'
          : e && e.message === 'File is too large to display as text'
            ? 'The file is larger than 2 MB and was not loaded as text.'
            : 'The file could not be loaded.';
      this.callbacks.onStatus({
        title: 'Could not read the text file',
        detail,
      });
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  // Handle end-of-media: loop, advance, or stop at the last item.
  handleEnded() {
    const item = this.items[this.currentIndex];
    if (item) removeSavedPosition(item);

    if (this.loopMode === 'one') {
      this.video.currentTime = 0;
      this.video.play().catch(() => {});
      return;
    }

    const isLast = this.currentIndex === this.items.length - 1;
    if (this.loopMode === 'off' && !this.isShuffled && isLast) {
      this.video.pause();
      this.video.currentTime = 0;
      return;
    }

    this.next();
  }

  // Handle video/audio decode/load errors.
  handleError() {
    const item = this.items[this.currentIndex];
    if (!item || (item.type !== 'video' && item.type !== 'audio')) return;
    const hasNext = this.items.length > 1;
    this.callbacks.onStatus({
      title: 'This file cannot be played',
      detail: `${item.name} uses a format this browser cannot decode.`,
      actionLabel: hasNext ? 'Play next item' : '',
      onAction: hasNext ? () => this.next() : null,
    });
  }

  // Handle image load errors.
  handleImageError() {
    if (!this.imageView.getAttribute('src')) return;
    this.imageView.style.display = 'none';
    this.imageView.removeAttribute('src');
    this.imageView.alt = '';
    this.placeholder.style.display = 'flex';
    this.callbacks.onStatus({
      title: 'This image cannot be shown',
      detail: 'The file may be corrupted or use a format the browser cannot display.',
    });
  }
}
