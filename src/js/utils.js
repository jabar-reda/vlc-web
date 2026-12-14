import { EXT_PATTERNS, TYPE_LABELS } from './constants.js';

// استخراج الامتداد من اسم الملف (بصيغة lowercase).
export function extOf(name) {
  const i = name.lastIndexOf('.');
  return i === -1 ? '' : name.slice(i).toLowerCase();
}

// فك ترميز URI بشكل آمن؛ عند الفشل نُرجع النص الأصلي.
export function safeDecode(str) {
  try { return decodeURIComponent(str); } catch (e) { return str; }
}

// تحديد نوع العنصر بناءً على امتداد الاسم.
export function classify(name) {
  const ext = extOf(name);
  if (EXT_PATTERNS.video.test(ext)) return 'video';
  if (EXT_PATTERNS.audio.test(ext)) return 'audio';
  if (EXT_PATTERNS.image.test(ext)) return 'image';
  if (EXT_PATTERNS.subtitle.test(ext)) return 'subtitle';
  if (EXT_PATTERNS.playlist.test(ext)) return 'playlist';
  return 'text';
}

// اختصار اسم طويل للعرض في القائمة مع الحفاظ على حد أقصى.
export function shortName(name, maxLength = 40) {
  return name.length > maxLength ? name.slice(0, maxLength - 1) + '\u2026' : name;
}

// تحويل نوع داخلي إلى تسمية عرض للمستخدم.
export function typeLabel(type) {
  return TYPE_LABELS[type] || 'Text';
}

// تنسيق الزمن بالثواني إلى mm:ss أو h:mm:ss.
export function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
