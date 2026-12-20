import { EXT_PATTERNS, TYPE_LABELS } from './constants.js';

// Return the lowercase file extension (including the dot), or '' when missing.
export function extOf(name) {
  const i = name.lastIndexOf('.');
  return i === -1 ? '' : name.slice(i).toLowerCase();
}

// Decode URI components safely; return the original string on failure.
export function safeDecode(str) {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

// Classify a file name into a media/text/subtitle/playlist type.
export function classify(name) {
  const ext = extOf(name);
  if (EXT_PATTERNS.video.test(ext)) return 'video';
  if (EXT_PATTERNS.audio.test(ext)) return 'audio';
  if (EXT_PATTERNS.image.test(ext)) return 'image';
  if (EXT_PATTERNS.subtitle.test(ext)) return 'subtitle';
  if (EXT_PATTERNS.playlist.test(ext)) return 'playlist';
  return 'text';
}

// True when the file name has a recognized extension that can be opened directly.
export function isSupportedUrlName(name) {
  const ext = extOf(name);
  return (
    EXT_PATTERNS.video.test(ext) ||
    EXT_PATTERNS.audio.test(ext) ||
    EXT_PATTERNS.image.test(ext) ||
    EXT_PATTERNS.text.test(ext)
  );
}

// Shorten a long file name for display.
export function shortName(name, maxLength = 40) {
  return name.length > maxLength ? name.slice(0, maxLength - 1) + '\u2026' : name;
}

// Return a human-readable label for a classified type.
export function typeLabel(type) {
  return TYPE_LABELS[type] || 'Text';
}

// Format seconds as mm:ss or h:mm:ss.
export function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// Format playback speed for UI labels (e.g. 1x, 1.5x).
export function formatPlaybackRate(rate) {
  if (!Number.isFinite(rate)) return '1x';
  const label = Number.isInteger(rate) ? String(rate) : String(rate);
  return `${label}x`;
}

// Format byte sizes for compact UI labels.
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb >= 10 ? kb.toFixed(0) : kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
}
