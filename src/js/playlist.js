import { safeDecode, classify } from './utils.js';

// السماح فقط بروابط http/https (رفض file/javascript/...).
export function isSupportedSource(url) {
  return /^https?:\/\//i.test(url);
}

// تحويل ملف ترجمة SRT إلى صيغة WebVTT يدعمها المتصفح.
export function srtToVtt(text) {
  return 'WEBVTT\n\n' + text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2') // توقيت SRT يستخدم الفاصلة
    .replace(/^\d+\n/gm, ''); // إزالة أرقام الـ cue الخاصة بـ SRT
}

// استخراج اسم ملف مفهوم من رابط URL (مع fallback عند فشل التحليل).
export function entryName(url) {
  try {
    const pathname = new URL(url).pathname;
    const segment = pathname.split('/').pop() || '';
    const decoded = safeDecode(segment);
    return decoded || url;
  } catch (e) {
    return url;
  }
}

// بناء عنصر قائمة تشغيل موحّد (محلي/بعيد يشتركان بنفس الشكل الأساسي).
export function buildEntry(url, title = '') {
  const name = title || entryName(url);
  return {
    name,
    type: classify(name), // النوع يُستنتج من الاسم المعروض (السلوك الحالي محفوظ)
    url,
    file: null,
    remote: true,
  };
}

// قراءة قائمة M3U/M3U8 وإرجاع العناصر المدعومة + عدد المتخطاة.
export function readM3U(text) {
  const entries = [];
  let skipped = 0;
  let pendingTitle = '';

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    // سطر EXTINF قد يحتوي عنوان العنصر التالي.
    if (line.startsWith('#EXTINF:')) {
      const comma = line.indexOf(',');
      pendingTitle = comma >= 0 ? line.slice(comma + 1).trim() : '';
      continue;
    }
    if (line.startsWith('#')) continue;

    // نتجاهل الروابط غير المدعومة (غير http/https).
    if (!isSupportedSource(line)) {
      skipped += 1;
      pendingTitle = '';
      continue;
    }

    entries.push(buildEntry(line, pendingTitle));
    pendingTitle = '';
  }

  return { entries, skipped };
}

// قراءة قائمة PLS وإرجاع العناصر المدعومة + عدد المتخطاة.
export function readPLS(text) {
  const entries = [];
  let skipped = 0;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!/^file\d*\s*=/i.test(line)) continue;

    const url = line.replace(/^file\d*\s*=\s*/i, '').trim();
    if (!url) continue;

    if (!isSupportedSource(url)) {
      skipped += 1;
      continue;
    }

    entries.push(buildEntry(url));
  }

  return { entries, skipped };
}
