import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

import { DEFAULT_ITEMS } from '../src/js/constants.js';
import { PlayerService } from '../src/js/player-service.js';

function assetPath(url) {
  return new URL(`../${url.replace('./', '')}`, import.meta.url);
}

function createPlayerService() {
  const view = () => ({ style: {}, addEventListener() {} });
  const video = {
    style: {},
    src: '',
    addEventListener() {},
    pause() {},
    load() {},
    async play() {},
    removeAttribute(name) {
      if (name === 'src') this.src = '';
    },
  };
  const player = new PlayerService(
    {
      video,
      imageView: view(),
      textView: view(),
      audioView: view(),
      audioTitle: { textContent: '' },
      dropzone: view(),
      placeholder: { style: {} },
      nowPlaying: { textContent: '' },
      seekbar: { value: '0', style: { setProperty() {} } },
      currentTime: { textContent: '' },
      totalTime: { textContent: '' },
    },
    { isSeeking: false },
    {},
  );
  return { player, video };
}

test('DEFAULT_ITEMS lists saved video, image, and text assets', () => {
  assert.deepEqual(
    DEFAULT_ITEMS.map((item) => item.type),
    ['video', 'image', 'text'],
  );
  for (const item of DEFAULT_ITEMS) {
    assert.ok(item.url.startsWith('./assets/'), item.url);
    assert.equal(item.remote, true);
    assert.equal(item.isDefault, true);
    assert.ok(item.name.length > 0);
  }
});

test('default asset files exist in the project with sane sizes', () => {
  for (const item of DEFAULT_ITEMS) {
    const path = assetPath(item.url);
    assert.ok(existsSync(path), `missing ${item.url}`);
    const { size } = statSync(path);
    assert.ok(size > 0, `${item.url} is empty`);
    assert.ok(size < 2 * 1024 * 1024, `${item.url} is unexpectedly large`);
  }
});

test('default image is an SVG with the demo viewBox', () => {
  const image = DEFAULT_ITEMS.find((item) => item.type === 'image');
  const svg = readFileSync(assetPath(image.url), 'utf8');
  assert.match(svg, /<svg/);
  assert.match(svg, /viewBox="0 0 640 360"/);
});

test('default text is readable UTF-8 without replacement chars', () => {
  const text = DEFAULT_ITEMS.find((item) => item.type === 'text');
  const content = readFileSync(assetPath(text.url), 'utf8');
  assert.ok(!content.includes('\uFFFD'));
  assert.match(content, /VLC WEB/);
  assert.match(content, /Keyboard shortcuts/);
});

test('seedDefaultItems adds the three items without loading any', () => {
  const { player, video } = createPlayerService();
  player.seedDefaultItems();

  assert.equal(player.items.length, 3);
  assert.equal(player.currentIndex, -1);
  assert.equal(video.src, '');

  player.seedDefaultItems();
  assert.equal(player.items.length, 3);
});
