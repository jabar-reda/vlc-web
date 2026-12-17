import test from 'node:test';
import assert from 'node:assert/strict';

test('module exports are available (no DOM needed at import time)', async () => {
  const constants = await import('../src/js/constants.js');
  const utils = await import('../src/js/utils.js');
  const playlist = await import('../src/js/playlist.js');
  const storage = await import('../src/js/storage.js');
  const player = await import('../src/js/player-service.js');
  const dragDrop = await import('../src/js/drag-drop-service.js');
  const keyboard = await import('../src/js/keyboard-service.js');

  assert.equal(typeof constants.LOOP_MODES, 'object');
  assert.equal(typeof utils.classify, 'function');
  assert.equal(typeof playlist.readM3U, 'function');
  assert.equal(typeof storage.saveVolume, 'function');
  assert.equal(typeof player.PlayerService, 'function');
  assert.equal(typeof dragDrop.DragDropService, 'function');
  assert.equal(typeof keyboard.KeyboardService, 'function');
});
