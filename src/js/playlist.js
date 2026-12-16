import { safeDecode, classify } from './utils.js';

// Allow only http/https sources (reject file:, javascript:, etc.).
export function isSupportedSource(url) {
  return /^https?:\/\//i.test(url);
}

// Convert SRT subtitle text to WebVTT format.
export function srtToVtt(text) {
  return (
    'WEBVTT\n\n' +
    text
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2') // SRT uses commas; WebVTT uses dots.
      .replace(/^\d+\n/gm, '')
  ); // Remove numeric cue indexes used by SRT.
}

// Derive a display name from a URL path (fallback to the full URL).
export function entryName(url) {
  try {
    const pathname = new URL(url).pathname;
    const segment = pathname.split('/').pop() || '';
    const decoded = safeDecode(segment);
    return decoded || url;
  } catch {
    return url;
  }
}

// Build a remote playlist/media entry with a classified type.
export function buildEntry(url, title = '') {
  const name = title || entryName(url);
  return {
    name,
    type: classify(name), // Classification is based on the displayed name/extension.
    url,
    file: null,
    remote: true,
  };
}

// Parse an M3U/M3U8 playlist and return supported entries plus skipped count.
export function readM3U(text) {
  const entries = [];
  let skipped = 0;
  let pendingTitle = '';

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    // EXTINF carries the title for the next media entry.
    if (line.startsWith('#EXTINF:')) {
      const comma = line.indexOf(',');
      pendingTitle = comma >= 0 ? line.slice(comma + 1).trim() : '';
      continue;
    }
    if (line.startsWith('#')) continue;

    // Only remote http/https entries are supported.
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

// Parse a PLS playlist and return supported entries plus skipped count.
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
