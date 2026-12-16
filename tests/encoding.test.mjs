import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function readUtf8Strict(filePath) {
  const buffer = readFileSync(filePath);
  const decoder = new TextDecoder('utf-8', { fatal: true });
  return decoder.decode(buffer);
}

test('AGENT.md is valid UTF-8 and keeps Arabic guidance intact', () => {
  const content = readUtf8Strict('AGENT.md');

  // Arabic content should be present (not silently mangled).
  assert.match(content, /تعليمات المشروع/);
  assert.match(content, /PowerShell 5\.1/);
  assert.match(content, /ترميز UTF-8/);
  assert.match(content, /لا تستخدم `npx`/);
  assert.match(content, /لا تشغّل خادمًا محليًا/);

  // The encoding fix guidance we rely on should remain documented.
  assert.match(content, /-Encoding UTF8/);
  assert.match(content, /System\.Text\.UTF8Encoding/);
  assert.match(content, /Console\]::OutputEncoding/);

  // Replacement chars are a strong signal of broken encoding.
  assert.doesNotMatch(content, /\uFFFD/);
});

test('README and HTML entry files are valid UTF-8 without replacement chars', () => {
  for (const filePath of ['README.md', 'index.html', 'app.html']) {
    const content = readUtf8Strict(filePath);
    assert.doesNotMatch(content, /\uFFFD/, `${filePath} contains Unicode replacement characters`);
  }
});
