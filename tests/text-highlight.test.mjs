import test from 'node:test';
import assert from 'node:assert/strict';

import { escapeHtml, highlightText } from '../src/js/text-highlight.js';

test('escapeHtml escapes HTML special characters', () => {
  assert.equal(
    escapeHtml('<div class="x">\'&\'</div>'),
    '&lt;div class=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/div&gt;',
  );
});

test('highlightText uses highlight.js for supported code languages', () => {
  const fakeHljs = {
    getLanguage: (lang) => lang === 'javascript',
    highlight: (code, opts) => ({
      value: `<span class="hljs-lang-${opts.language}">${code}</span>`,
    }),
  };
  globalThis.hljs = fakeHljs;
  try {
    assert.equal(
      highlightText('let x = 1;', 'app.js'),
      '<span class="hljs-lang-javascript">let x = 1;</span>',
    );
  } finally {
    delete globalThis.hljs;
  }
});

test('highlightText falls back for plain text and colors quotes/brackets', () => {
  assert.equal(
    highlightText('say("hi")', 'note.txt'),
    'say<span class="tok-bracket">(<span class="tok-string">&quot;hi&quot;</span>)</span>',
  );
});

test('highlightText colors isolated punctuation but not when attached to word chars', () => {
  assert.equal(
    highlightText('hello, world.', 'note.txt'),
    'hello<span class="tok-punct">,</span> world<span class="tok-punct">.</span>',
  );
  assert.equal(highlightText('foo.bar 3.14 a/b end;next', 'note.txt'), 'foo.bar 3.14 a/b end;next');
  assert.equal(
    highlightText('a, b; c. d / e', 'note.txt'),
    'a<span class="tok-punct">,</span> b<span class="tok-punct">;</span> c<span class="tok-punct">.</span> d <span class="tok-punct">/</span> e',
  );
});

test('highlightText escapes HTML in fallback mode', () => {
  assert.equal(
    highlightText('<b>"x"</b>', 'note.txt'),
    '&lt;b&gt;<span class="tok-string">&quot;x&quot;</span>&lt;<span class="tok-punct">/</span>b&gt;',
  );
});
