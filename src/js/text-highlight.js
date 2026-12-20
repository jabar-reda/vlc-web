import { extOf } from './utils.js';

// Escape HTML special characters to render user/file text safely.
export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const EXT_TO_LANG = {
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.ts': 'typescript',
  '.py': 'python',
  '.css': 'css',
  '.html': 'xml',
  '.htm': 'xml',
  '.xml': 'xml',
  '.json': 'json',
  '.md': 'markdown',
  '.markdown': 'markdown',
  '.sh': 'bash',
  '.yml': 'yaml',
  '.yaml': 'yaml',
  '.ini': 'ini',
  '.conf': 'ini',
  '.toml': 'ini',
};

const PLAIN_EXTS = new Set(['.txt', '.log', '.csv', '.srt', '.vtt']);

function resolveLanguage(name) {
  const ext = extOf(String(name || ''));
  if (PLAIN_EXTS.has(ext)) return null;
  return EXT_TO_LANG[ext] || null;
}

function isWordChar(ch) {
  return ch !== undefined && /[A-Za-z0-9_]/.test(ch);
}

function isIsolatedPunct(text, index) {
  const prev = text[index - 1];
  const next = text[index + 1];
  return !(isWordChar(prev) && isWordChar(next));
}

function highlightQuoted(raw) {
  const text = String(raw);
  const quoteRe = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g;
  let result = '';
  let lastIndex = 0;
  let match;

  while ((match = quoteRe.exec(text)) !== null) {
    const token = match[0];
    result += highlightPunctuation(text.slice(lastIndex, match.index));
    result += `<span class="tok-string">${escapeHtml(token)}</span>`;
    lastIndex = match.index + token.length;
  }

  result += highlightPunctuation(text.slice(lastIndex));
  return result;
}

function highlightPunctuation(raw) {
  const text = String(raw);
  let result = '';

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if ((ch === ',' || ch === '.' || ch === '/' || ch === ';') && isIsolatedPunct(text, i)) {
      result += `<span class="tok-punct">${escapeHtml(ch)}</span>`;
    } else {
      result += escapeHtml(ch);
    }
  }

  return result;
}

function highlightPlainText(raw) {
  const text = String(raw);
  const tokenRe = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}/g;
  let result = '';
  let lastIndex = 0;
  let match;

  while ((match = tokenRe.exec(text)) !== null) {
    const token = match[0];
    result += highlightPunctuation(text.slice(lastIndex, match.index));

    if (token[0] === '"' || token[0] === "'") {
      result += `<span class="tok-string">${escapeHtml(token)}</span>`;
    } else {
      const open = token[0];
      const close = token[token.length - 1];
      const inner = token.slice(1, -1);
      result += `<span class="tok-bracket">${escapeHtml(open)}${highlightQuoted(inner)}${escapeHtml(close)}</span>`;
    }

    lastIndex = match.index + token.length;
  }

  result += highlightPunctuation(text.slice(lastIndex));
  return result;
}

// Highlight source/text for display. Uses highlight.js when available and the
// file extension maps to a supported language; otherwise uses a safe plain-text fallback.
export function highlightText(raw, name = '') {
  const text = String(raw);
  const lang = resolveLanguage(name);
  const hljs = globalThis.hljs;

  if (lang && hljs && typeof hljs.highlight === 'function') {
    if (typeof hljs.getLanguage === 'function' && !hljs.getLanguage(lang)) {
      return highlightPlainText(text);
    }
    try {
      return hljs.highlight(text, { language: lang, ignoreIllegals: true }).value;
    } catch {
      return highlightPlainText(text);
    }
  }

  return highlightPlainText(text);
}
