const FIREFOX_INTERNAL_URL_CANDIDATES = {
  'chrome://history/': ['__EXT__/firefox/history.html'],
  'chrome://bookmarks/': ['__EXT__/firefox/bookmarks.html'],
  'chrome://downloads/': ['about:downloads'],
  'chrome://settings/': ['about:preferences'],
  'chrome://extensions/': ['about:addons'],
};

const isFirefox = () => typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);

const normalizeChromeInternalKey = (url) => {
  const key = String(url).trim().toLowerCase();
  return key.endsWith('/') ? key : `${key}/`;
};

const getCandidateUrls = (url) => {
  const trimmed = String(url).trim();
  if (!trimmed) return [];

  if (!isFirefox()) return [trimmed];
  if (!trimmed.toLowerCase().startsWith('chrome://')) return [trimmed];

  const key = normalizeChromeInternalKey(trimmed);
  const mapped = FIREFOX_INTERNAL_URL_CANDIDATES[key];
  if (!Array.isArray(mapped) || mapped.length === 0) return [trimmed];

  const runtimeApi = typeof browser !== 'undefined' ? browser.runtime : typeof chrome !== 'undefined' ? chrome.runtime : null;
  return mapped.map((item) => {
    if (item.startsWith('__EXT__/')) {
      return runtimeApi?.getURL ? runtimeApi.getURL(item.slice(8)) : item.slice(8);
    }
    return item;
  });
};

const isPrivilegedUrl = (url) => /^(chrome:|about:|moz-extension:)/i.test(url);
const allowedProtocols = new Set(['http:', 'https:', 'ftp:', 'mailto:', 'tel:', 'chrome:', 'about:', 'moz-extension:', 'chrome-extension:']);

export const bookmarkHref = (rawUrl) => {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return undefined;
  const candidate = getCandidateUrls(rawUrl)[0];
  try {
    return allowedProtocols.has(new URL(candidate, window.location.href).protocol) ? candidate : undefined;
  } catch {
    return undefined;
  }
};

const sendOpenMessage = async (url, disposition) => {
  if (typeof browser !== 'undefined' && browser.runtime?.sendMessage) {
    const response = await browser.runtime.sendMessage({ action: 'openUrl', url, disposition });
    if (response?.success === false) {
      throw new Error(response.error || 'Failed to open url');
    }
    return;
  }

  if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
    await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({ action: 'openUrl', url, disposition }, (response) => {
        const error = chrome.runtime.lastError;
        if (error) {
          reject(new Error(error.message));
          return;
        }

        if (response?.success === false) {
          reject(new Error(response.error || 'Failed to open url'));
          return;
        }

        resolve(response);
      });
    });
    return;
  }

  throw new Error('Extension runtime API is unavailable');
};

export const openBookmarkTarget = async (event, rawUrl) => {
  const href = bookmarkHref(rawUrl);
  if (!href || !isPrivilegedUrl(href) || event.altKey || (event.button !== 0 && event.button !== 1)) return;

  event.preventDefault();
  const newTab = event.button === 1 || event.ctrlKey || event.metaKey;
  const disposition = newTab ? (event.shiftKey ? 'foreground-tab' : 'background-tab') : event.shiftKey ? 'window' : 'current';

  for (const candidate of getCandidateUrls(rawUrl)) {
    try {
      await sendOpenMessage(candidate, disposition);
      return;
    } catch (error) {
      console.warn('Failed to open privileged URL candidate:', candidate, error);
    }
  }
};
