import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLensUrl, validImage } from '../src/utils/lens.js';

test('Lens accepts a single supported image of at most 20 MiB', () => {
  const file = { type: 'image/png', size: 20 * 1024 * 1024 };
  assert.ok(validImage([file]));
  assert.ok(!validImage([file, file]));
  assert.ok(!validImage([{ ...file, size: file.size + 1 }]));
  assert.ok(!validImage([{ ...file, type: 'application/pdf' }]));
});

test('Lens file upload supports a query and AI mode', () => {
  const url = new URL(buildLensUrl('zh-TW', { query: ' 這是什麼？ ', aiMode: true }));
  assert.equal(url.origin + url.pathname, 'https://lens.google.com/v3/upload');
  assert.equal(url.searchParams.get('ep'), 'cntpubb');
  assert.equal(url.searchParams.get('hl'), 'zh-TW');
  assert.equal(url.searchParams.get('q'), '這是什麼？');
  assert.equal(url.searchParams.get('udm'), '50');
  assert.ok(!url.searchParams.has('url'));
});

test('Lens image link is a single URL parameter with no embedded credentials', () => {
  const imageUrl = 'https://example.org/example.jpg?a=1&b=c%20d';
  const url = new URL(buildLensUrl('en-US', { imageUrl }));
  assert.equal(url.searchParams.get('ep'), 'cntpubu');
  assert.equal(url.searchParams.get('url'), imageUrl);
  assert.ok(!url.searchParams.has('q'));
  for (const invalid of ['', 'https://user:pw@example.org/img.png', 'file:///photo.jpg', 'data:,photo', 'bad']) {
    assert.equal(buildLensUrl('en-US', { imageUrl: invalid }), '');
  }
});
