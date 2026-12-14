import {
  STORAGE_VOLUME_KEY,
  STORAGE_POSITIONS_KEY,
  MAX_SAVED_POSITIONS,
  RESUME_MIN_SECONDS,
  RESUME_END_MARGIN,
} from './constants.js';

// قراءة قيمة من localStorage مع حماية من أخطاء المتصفح/الخصوصية.
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

// كتابة قيمة إلى localStorage مع تجاهل الأخطاء بدل كسر التطبيق.
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {}
}

// مفتاح فريد للعنصر: رابط للملفات البعيدة، أو اسم+حجم للملفات المحلية.
export function itemKey(item) {
  if (item.remote) return `url:${item.url}`;
  const size = item.file && typeof item.file.size === 'number' ? item.file.size : 0;
  return `file:${item.name}:${size}`;
}

// قراءة خريطة مواضع التشغيل المحفوظة.
export function readSavedPositions() {
  const raw = readStorage(STORAGE_POSITIONS_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

// حفظ موضع التشغيل للعنصر (مع تجاهل المواضع القريبة جدًا من البداية/النهاية).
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

  // عند تجاوز الحد الأقصى، نحذف الأقدم (حسب at).
  const keys = Object.keys(positions);
  if (keys.length > MAX_SAVED_POSITIONS) {
    keys
      .sort((a, b) => (positions[a].at || 0) - (positions[b].at || 0))
      .slice(0, keys.length - MAX_SAVED_POSITIONS)
      .forEach((key) => delete positions[key]);
  }

  writeStorage(STORAGE_POSITIONS_KEY, JSON.stringify(positions));
}

// حذف موضع محفوظ لعنصر محدد.
export function removeSavedPosition(item) {
  const positions = readSavedPositions();
  const key = itemKey(item);
  if (!(key in positions)) return;
  delete positions[key];
  writeStorage(STORAGE_POSITIONS_KEY, JSON.stringify(positions));
}

// قراءة مستوى الصوت المحفوظ (0..100) مع التحقق من صحة القيمة.
export function readSavedVolume() {
  const raw = readStorage(STORAGE_VOLUME_KEY);
  if (raw === null) return null;
  const value = parseFloat(raw);
  if (!Number.isFinite(value) || value < 0 || value > 100) return null;
  return value;
}

// حفظ مستوى الصوت بعد تقليمه إلى المجال 0..100.
export function saveVolume(percent) {
  if (!Number.isFinite(percent)) return;
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  writeStorage(STORAGE_VOLUME_KEY, String(clamped));
}
