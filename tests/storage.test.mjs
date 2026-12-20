import test from 'node:test';
import assert from 'node:assert/strict';

function createLocalStorageMock() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

async function loadStorageModule() {
  globalThis.localStorage = createLocalStorageMock();
  return import(`../src/js/storage.js?cache=${Math.random()}`);
}

test('itemKey builds stable keys for remote and local items', async () => {
  const { itemKey } = await loadStorageModule();
  assert.equal(
    itemKey({ remote: true, url: 'https://example.com/a.mp4' }),
    'url:https://example.com/a.mp4',
  );
  assert.equal(itemKey({ remote: false, name: 'a.mp4', file: { size: 12 } }), 'file:a.mp4:12');
  assert.equal(itemKey({ remote: false, name: 'a.mp4', file: null }), 'file:a.mp4:0');
});

test('saveVolume clamps and readSavedVolume returns the stored value', async () => {
  const { saveVolume, readSavedVolume } = await loadStorageModule();
  saveVolume(42.7);
  assert.equal(readSavedVolume(), 43);
  saveVolume(999);
  assert.equal(readSavedVolume(), 100);
  saveVolume(-5);
  assert.equal(readSavedVolume(), 0);
});

test('saveVolume ignores invalid numbers', async () => {
  const { saveVolume, readSavedVolume } = await loadStorageModule();
  saveVolume(30);
  saveVolume(Number.NaN);
  saveVolume(Infinity);
  assert.equal(readSavedVolume(), 30);
});

test('readSavedVolume returns null for invalid stored values', async () => {
  const { readSavedVolume } = await loadStorageModule();
  globalThis.localStorage.setItem('vlcweb.volume', 'oops');
  assert.equal(readSavedVolume(), null);
  globalThis.localStorage.setItem('vlcweb.volume', '101');
  assert.equal(readSavedVolume(), null);
});

test('savePosition stores a position and removeSavedPosition deletes it', async () => {
  const { savePosition, readSavedPositions, removeSavedPosition } = await loadStorageModule();
  const item = { remote: true, url: 'https://example.com/a.mp4', duration: 120 };

  savePosition(item, 30);
  const positions = readSavedPositions();
  assert.equal(positions['url:https://example.com/a.mp4'].t, 30);

  removeSavedPosition(item);
  assert.equal(readSavedPositions()['url:https://example.com/a.mp4'], undefined);
});

test('savePosition removes near-start and near-end positions', async () => {
  const { savePosition, readSavedPositions } = await loadStorageModule();
  const item = { remote: true, url: 'https://example.com/a.mp4', duration: 100 };

  savePosition(item, 1);
  assert.deepEqual(readSavedPositions(), {});

  savePosition(item, 30);
  savePosition(item, 98);
  assert.deepEqual(readSavedPositions(), {});
});

test('savePosition keeps valid boundary values and handles missing duration', async () => {
  const { savePosition, readSavedPositions } = await loadStorageModule();
  const withDuration = { remote: true, url: 'https://example.com/a.mp4', duration: 100 };
  const noDuration = { remote: true, url: 'https://example.com/b.mp4' };

  savePosition(withDuration, 3); // RESUME_MIN_SECONDS boundary => should be saved
  assert.equal(readSavedPositions()['url:https://example.com/a.mp4'].t, 3);

  savePosition(withDuration, 95); // duration - margin boundary => should be removed
  assert.equal(readSavedPositions()['url:https://example.com/a.mp4'], undefined);

  savePosition(noDuration, 20); // no finite duration => save is allowed
  assert.equal(readSavedPositions()['url:https://example.com/b.mp4'].t, 20);
});

test('readSavedPositions returns empty object for corrupted JSON', async () => {
  const { readSavedPositions } = await loadStorageModule();
  globalThis.localStorage.setItem('vlcweb.positions', '{broken');
  assert.deepEqual(readSavedPositions(), {});

  globalThis.localStorage.setItem('vlcweb.positions', '[]');
  assert.deepEqual(readSavedPositions(), []); // current behavior: any object (including arrays) is returned
});

test('storage functions fail safely when localStorage throws', async () => {
  const mod = await loadStorageModule();
  globalThis.localStorage = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
    removeItem() {
      throw new Error('blocked');
    },
  };

  assert.equal(mod.readSavedVolume(), null);
  assert.doesNotThrow(() => mod.saveVolume(50));
  assert.deepEqual(mod.readSavedPositions(), {});
  assert.doesNotThrow(() =>
    mod.savePosition({ remote: true, url: 'https://x.test/a.mp4', duration: 100 }, 20),
  );
});

test('savePosition trims oldest entries when max saved positions is exceeded', async () => {
  const { savePosition, readSavedPositions } = await loadStorageModule();

  for (let i = 0; i < 51; i += 1) {
    savePosition({ remote: true, url: `https://example.com/${i}.mp4`, duration: 1000 }, 30 + i);
  }

  const positions = readSavedPositions();
  const keys = Object.keys(positions);
  assert.equal(keys.length, 50);
  assert.equal(positions['url:https://example.com/0.mp4'], undefined); // oldest trimmed
  assert.equal(positions['url:https://example.com/50.mp4'].t, 80);
});

test('readSavedSpeed returns null when missing or invalid', async () => {
  const { readSavedSpeed } = await loadStorageModule();
  assert.equal(readSavedSpeed(), null);

  globalThis.localStorage.setItem('vlcweb.speed', 'oops');
  assert.equal(readSavedSpeed(), null);

  globalThis.localStorage.setItem('vlcweb.speed', '3');
  assert.equal(readSavedSpeed(), null);

  globalThis.localStorage.setItem('vlcweb.speed', '0');
  assert.equal(readSavedSpeed(), null);
});

test('saveSpeed stores supported values and readSavedSpeed returns them', async () => {
  const { saveSpeed, readSavedSpeed } = await loadStorageModule();

  saveSpeed(1.5);
  assert.equal(readSavedSpeed(), 1.5);

  saveSpeed(1);
  assert.equal(readSavedSpeed(), 1);

  saveSpeed(2);
  assert.equal(readSavedSpeed(), 2);
});

test('saveSpeed ignores invalid values and keeps existing valid value', async () => {
  const { saveSpeed, readSavedSpeed } = await loadStorageModule();

  saveSpeed(1.25);
  saveSpeed(Number.NaN);
  saveSpeed(Infinity);
  saveSpeed(3);
  saveSpeed(-1);
  saveSpeed(1.2);

  assert.equal(readSavedSpeed(), 1.25);
});
