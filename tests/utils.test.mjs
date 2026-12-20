import test from 'node:test';
import assert from 'node:assert/strict';

import {
  extOf,
  safeDecode,
  classify,
  shortName,
  typeLabel,
  formatTime,
  formatPlaybackRate,
  isSupportedUrlName,
} from '../src/js/utils.js';

test('extOf returns lowercase extension', () => {
  assert.equal(extOf('video.MP4'), '.mp4');
  assert.equal(extOf('archive.tar.gz'), '.gz');
  assert.equal(extOf('noext'), '');
});

test('safeDecode decodes valid URI components and falls back on invalid input', () => {
  assert.equal(safeDecode('hello%20world'), 'hello world');
  assert.equal(safeDecode('%E0%A4%A'), '%E0%A4%A');
});

test('classify detects media, subtitle, and playlist types', () => {
  assert.equal(classify('movie.mkv'), 'video');
  assert.equal(classify('song.FLAC'), 'audio');
  assert.equal(classify('photo.jpeg'), 'image');
  assert.equal(classify('captions.srt'), 'subtitle');
  assert.equal(classify('stream.m3u8'), 'playlist');
  assert.equal(classify('notes.txt'), 'text');
  assert.equal(classify('README'), 'text');
});

test('classify handles case, uncommon extensions, and unknowns', () => {
  assert.equal(classify('TRACK.M4A'), 'audio');
  assert.equal(classify('voice.weba'), 'audio');
  assert.equal(classify('clip.MOV'), 'video');
  assert.equal(classify('photo.avif'), 'image');
  assert.equal(classify('scan.TIFF'), 'image');
  assert.equal(classify('subs.VTT'), 'subtitle');
  assert.equal(classify('list.PLS'), 'playlist');
  assert.equal(classify('archive.tar.gz'), 'text'); // only last extension is considered
  assert.equal(classify('.env'), 'text');
});

test('shortName truncates long names and keeps short names', () => {
  assert.equal(shortName('short.mp4'), 'short.mp4');
  assert.equal(shortName('abcdefghijklmnopqrstuvwxyz1234567890ABCDEFGH', 10), 'abcdefghi\u2026');
  assert.equal(shortName('1234567890', 10), '1234567890'); // exact length stays
  assert.equal(shortName('12345678901', 10), '123456789\u2026');
});

test('typeLabel maps known types and falls back to Text', () => {
  assert.equal(typeLabel('video'), 'Video');
  assert.equal(typeLabel('playlist'), 'Playlist');
  assert.equal(typeLabel('unknown'), 'Text');
});

test('formatTime formats seconds as mm:ss or h:mm:ss', () => {
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(65), '01:05');
  assert.equal(formatTime(3661), '1:01:01');
  assert.equal(formatTime(-1), '00:00');
  assert.equal(formatTime(Number.NaN), '00:00');
  assert.equal(formatTime(Infinity), '00:00');
  assert.equal(formatTime(59.9), '00:59'); // floors seconds
  assert.equal(formatTime(3600), '1:00:00');
});

test('isSupportedUrlName accepts known media/text names and rejects unknown extensions', () => {
  assert.equal(isSupportedUrlName('movie.mp4'), true);
  assert.equal(isSupportedUrlName('song.mp3'), true);
  assert.equal(isSupportedUrlName('photo.png'), true);
  assert.equal(isSupportedUrlName('notes.txt'), true);
  assert.equal(isSupportedUrlName('README'), false);
  assert.equal(isSupportedUrlName('stream'), false);
  assert.equal(isSupportedUrlName('archive.tar.gz'), false); // last extension not supported
  assert.equal(isSupportedUrlName('video.MKV'), true);
});

test('formatPlaybackRate formats speeds for UI labels', () => {
  assert.equal(formatPlaybackRate(1), '1x');
  assert.equal(formatPlaybackRate(1.5), '1.5x');
  assert.equal(formatPlaybackRate(0.75), '0.75x');
  assert.equal(formatPlaybackRate(2), '2x');
});
