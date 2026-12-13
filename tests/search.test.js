import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSearchUrl, isGoogleSearch } from '../src/utils/search.js';

const google = 'https://www.google.com/search?q=%s&nomo=1';
const custom = 'https://example.org/search?q=';

test('recognizes Google search templates by their destination', () => {
  assert.equal(isGoogleSearch(google), true);
  assert.equal(isGoogleSearch('https://google.com/search?q=%s'), true);
  assert.equal(isGoogleSearch('https://www.google.com.tw/search?q=%s'), true);

  for (const url of [
    custom,
    'https://www.google.com/maps?q=%s',
    'http://www.google.com/search?q=%s',
    'https://www.google.com.example.org/search?q=%s',
    'https://www.google.com@example.org/search?q=%s',
    'https://example.org/?redirect=https://www.google.com/search?q=%s',
  ]) {
    assert.equal(isGoogleSearch(url), false, url);
  }
});

test('skips invalid templates and non-web schemes', () => {
  for (const template of [null, 42, '', 'bad', 'javascript:alert(%s)', 'data:text/plain,%s']) {
    assert.equal(buildSearchUrl(template, 'query'), '');
  }
});

test('encodes the query once and preserves configured Google parameters', () => {
  const query = '中文 C++ & 50% #1';
  const url = new URL(buildSearchUrl(google, query));
  assert.equal(url.origin + url.pathname, 'https://www.google.com/search');
  assert.equal(url.searchParams.get('q'), query);
  assert.equal(url.searchParams.get('nomo'), '1');
  assert.equal(url.searchParams.has('udm'), false);
});

test('appends queries to custom templates without a placeholder and skips blank searches', () => {
  const url = new URL(buildSearchUrl(custom, 'a & b'));
  assert.equal(url.searchParams.get('q'), 'a & b');
  assert.equal(buildSearchUrl(custom, '   '), '');
  assert.equal(buildSearchUrl(google, ''), '');
});

test('AI mode keeps Google parameters or opens the AI home for a blank query', () => {
  const aiMode = { aiMode: true };
  const url = new URL(buildSearchUrl(google, 'a & b', aiMode));
  assert.equal(url.searchParams.get('q'), 'a & b');
  assert.equal(url.searchParams.get('nomo'), '1');
  assert.equal(url.searchParams.get('udm'), '50');
  assert.equal(buildSearchUrl(google, '  ', aiMode), 'https://www.google.com/ai');
  assert.equal(buildSearchUrl(custom, 'test', aiMode), '');
});
