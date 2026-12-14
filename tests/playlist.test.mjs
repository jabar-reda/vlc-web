import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isSupportedSource,
  srtToVtt,
  entryName,
  buildEntry,
  readM3U,
  readPLS,
} from '../src/js/playlist.js';

test('isSupportedSource accepts only http/https URLs', () => {
  assert.equal(isSupportedSource('https://example.com/video.mp4'), true);
  assert.equal(isSupportedSource('http://example.com/video.mp4'), true);
  assert.equal(isSupportedSource('HTTPS://EXAMPLE.COM/A.MP4'), true);
  assert.equal(isSupportedSource('file:///C:/video.mp4'), false);
  assert.equal(isSupportedSource('javascript:alert(1)'), false);
  assert.equal(isSupportedSource(''), false);
});

test('srtToVtt converts SRT timestamps and header', () => {
  const srt = '1\r\n00:00:01,000 --> 00:00:02,500\r\nHello\r\n';
  const vtt = srtToVtt(srt);
  assert.match(vtt, /^WEBVTT\n\n/);
  assert.match(vtt, /00:00:01\.000 --> 00:00:02\.500/);
  assert.doesNotMatch(vtt, /^\d+\n/m);
});

test('srtToVtt converts multiple cues and preserves text', () => {
  const srt = [
    '1',
    '00:00:01,000 --> 00:00:02,000',
    'Hello',
    '',
    '2',
    '00:00:03,500 --> 00:00:04,000',
    'World',
    '',
  ].join('\r\n');

  const vtt = srtToVtt(srt);
  assert.match(vtt, /00:00:01\.000 --> 00:00:02\.000/);
  assert.match(vtt, /00:00:03\.500 --> 00:00:04\.000/);
  assert.match(vtt, /Hello/);
  assert.match(vtt, /World/);
});

test('entryName extracts and decodes the file name from a URL', () => {
  assert.equal(entryName('https://example.com/path/My%20Video.mp4?x=1'), 'My Video.mp4');
  assert.equal(entryName('not-a-url'), 'not-a-url');
  assert.equal(entryName('https://example.com/'), 'https://example.com/');
});

test('buildEntry builds a remote media entry and classifies by displayed name', () => {
  const titled = buildEntry('https://example.com/song.mp3', 'My Song');
  assert.deepEqual(titled, {
    name: 'My Song',
    type: 'text', // title has no extension, so classification falls back to text
    url: 'https://example.com/song.mp3',
    file: null,
    remote: true,
  });

  const untitled = buildEntry('https://example.com/song.mp3');
  assert.equal(untitled.name, 'song.mp3');
  assert.equal(untitled.type, 'audio');
});

test('readM3U parses supported entries and counts skipped ones', () => {
  const m3u = [
    '#EXTM3U',
    '#EXTINF:-1,First Video',
    'https://example.com/one.mp4',
    '#EXTINF:-1,Local file',
    '/local/two.mp4',
    'https://example.com/two.mp3',
  ].join('\n');

  const result = readM3U(m3u);
  assert.equal(result.entries.length, 2);
  assert.equal(result.skipped, 1);
  assert.equal(result.entries[0].name, 'First Video');
  assert.equal(result.entries[0].type, 'text'); // title has no extension
  assert.equal(result.entries[1].name, 'two.mp3');
  assert.equal(result.entries[1].type, 'audio');
});

test('readM3U handles CRLF, EXTINF without comma, and resets skipped title', () => {
  const m3u = [
    '#EXTM3U',
    '#EXTINF:123',
    'https://example.com/a.mp4',
    '#EXTINF:-1,Skipped title',
    'ftp://example.com/nope.mp4',
    'https://example.com/b.mp3',
  ].join('\r\n');

  const result = readM3U(m3u);
  assert.equal(result.entries.length, 2);
  assert.equal(result.skipped, 1);
  assert.equal(result.entries[0].name, 'a.mp4'); // no comma => no title
  assert.equal(result.entries[1].name, 'b.mp3'); // skipped title must not leak
});

test('readM3U returns empty result for comments/empty input', () => {
  const result = readM3U('#EXTM3U\n\n# comment only\n');
  assert.deepEqual(result, { entries: [], skipped: 0 });
});

test('readPLS parses supported entries and counts skipped ones', () => {
  const pls = [
    '[playlist]',
    'File1=https://example.com/one.mp4',
    'File2=/local/two.mp4',
    'File3=https://example.com/three.ogg',
  ].join('\n');

  const result = readPLS(pls);
  assert.equal(result.entries.length, 2);
  assert.equal(result.skipped, 1);
  assert.equal(result.entries[0].url, 'https://example.com/one.mp4');
  assert.equal(result.entries[0].type, 'video');
  assert.equal(result.entries[1].type, 'video'); // .ogg matches the video pattern in current rules
});

test('readPLS is case-insensitive and ignores malformed lines', () => {
  const pls = [
    '[playlist]',
    'file1 = https://example.com/one.mp3',
    'Title1=Ignored by current parser',
    'FILE2=ftp://example.com/two.mp3',
    'NotAFile=xyz',
    'File3=https://example.com/three.webm',
  ].join('\n');

  const result = readPLS(pls);
  assert.equal(result.entries.length, 2);
  assert.equal(result.skipped, 1);
  assert.equal(result.entries[0].name, 'one.mp3');
  assert.equal(result.entries[1].name, 'three.webm');
});
