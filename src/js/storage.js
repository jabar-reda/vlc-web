import {
  STORAGE_VOLUME_KEY,
  STORAGE_POSITIONS_KEY,
  STORAGE_SPEED_KEY,
  MAX_SAVED_POSITIONS,
  RESUME_MIN_SECONDS,
  RESUME_END_MARGIN,
  PLAYBACK_SPEEDS,
} from './constants.js';

// Read from localStorage safely (returns null when unavailable).
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Write to localStorage safely (no-op when unavailable).
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore unavailable storage */
  }
}

// Build a stable storage key for a playlist item.
export function itemKey(item) {
  if (item.remote) return `url:${item.url}`;
  const size = item.file && typeof item.file.size === 'number' ? item.file.size : 0;
  return `file:${item.name}:${size}`;
}

// Read saved resume positions from localStorage.
export function readSavedPositions() {
  const raw = readStorage(STORAGE_POSITIONS_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

// Save a resume position, or remove it when too close to start/end.
export function savePosition(item, seconds) {
  const duration = Number.isFinite(item.duration) ? item.duration : 0;
  const tooEarly = seconds < RESUME_MIN_SECONDS;
  const tooLate = duration > 0 && seconds >= duration - RESUME_END_MARGIN;
  if (tooEarly || tooLate) {
    removeSavedPosition(item);
    return;
  }

  const positions = readSavedPositions();
  positions[itemKey(item)] = { t: Math.floor(seconds), at: Date.now() };

  // Keep only the most recent positions when the limit is exceeded.
  const keys = Object.keys(positions);
  if (keys.length > MAX_SAVED_POSITIONS) {
    keys
      .sort((a, b) => (positions[a].at || 0) - (positions[b].at || 0))
      .slice(0, keys.length - MAX_SAVED_POSITIONS)
      .forEach((key) => delete positions[key]);
  }

  writeStorage(STORAGE_POSITIONS_KEY, JSON.stringify(positions));
}

// Remove a saved resume position for an item.
export function removeSavedPosition(item) {
  const positions = readSavedPositions();
  const key = itemKey(item);
  if (!(key in positions)) return;
  delete positions[key];
  writeStorage(STORAGE_POSITIONS_KEY, JSON.stringify(positions));
}

// Read the saved volume (0..100), or null when missing/invalid.
export function readSavedVolume() {
  const raw = readStorage(STORAGE_VOLUME_KEY);
  if (raw === null) return null;
  const value = parseFloat(raw);
  if (!Number.isFinite(value) || value < 0 || value > 100) return null;
  return value;
}

// Persist volume as an integer percentage in the 0..100 range.
export function saveVolume(percent) {
  if (!Number.isFinite(percent)) return;
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  writeStorage(STORAGE_VOLUME_KEY, String(clamped));
}

// Read saved playback speed, or null when missing/invalid.
export function readSavedSpeed() {
  const raw = readStorage(STORAGE_SPEED_KEY);
  if (raw === null) return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || !PLAYBACK_SPEEDS.includes(value)) return null;
  return value;
}

// Persist playback speed when it is one of the supported values.
export function saveSpeed(rate) {
  if (!Number.isFinite(rate) || !PLAYBACK_SPEEDS.includes(rate)) return;
  writeStorage(STORAGE_SPEED_KEY, String(rate));
}
