// Match search endpoints, not editable labels or substrings in a custom URL.
const googleDomains = new Set([
  'google.com', 'google.com.tw', 'google.com.hk', 'google.com.sg',
  'google.co.jp', 'google.co.uk', 'google.com.au', 'google.ca',
]);

export function isGoogleSearch(template) {
  try {
    const url = new URL(template);
    return url.protocol === 'https:' && !url.port && !url.username && !url.password
      && googleDomains.has(url.hostname.replace(/^www\./, ''))
      && /^\/search\/?$/.test(url.pathname);
  } catch {
    return false;
  }
}

export function buildSearchUrl(template, query, { aiMode = false } = {}) {
  if (typeof template !== 'string' || !template.trim() || (aiMode && !isGoogleSearch(template))) return '';

  const term = query.trim();
  if (!term) return aiMode ? 'https://www.google.com/ai' : '';

  const pattern = template.includes('%s') ? template : `${template}%s`;
  const target = pattern.replace('%s', encodeURIComponent(term));
  try {
    const url = new URL(target);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (aiMode) url.searchParams.set('udm', '50');
    return url.href;
  } catch {
    return '';
  }
}
