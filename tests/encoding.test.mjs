import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function readUtf8Strict(filePath) {
  const buffer = readFileSync(filePath);
  const decoder = new TextDecoder('utf-8', { fatal: true });
  return decoder.decode(buffer);
}

test('AGENTS.md is valid UTF-8 and keeps canonical guidance intact', () => {
  const content = readUtf8Strict('AGENTS.md');

  // Stable markers that should remain in the canonical agent instructions.
  assert.match(content, /# AGENTS\.md \(vlc-web\)/);
  assert.match(content, /canonical agent instruction file/);
  assert.match(content, /npm test/);

  // Replacement chars are a strong signal of broken encoding.
  assert.doesNotMatch(content, /\uFFFD/);
});

test('README and HTML entry files are valid UTF-8 without replacement chars', () => {
  for (const filePath of ['README.md', 'index.html']) {
    const content = readUtf8Strict(filePath);
    assert.doesNotMatch(content, /\uFFFD/, `${filePath} contains Unicode replacement characters`);
  }
});
