const chromeApi = typeof chrome !== 'undefined' ? chrome : null;
const browserApi = typeof browser !== 'undefined' ? browser : null;
const runtimeApi = chromeApi?.runtime || browserApi?.runtime;

const isFirefoxApi = Boolean(runtimeApi?.getURL && runtimeApi.getURL('').startsWith('moz-extension://'));

const FIREFOX_INTERNAL_URL_CANDIDATES = {
  'chrome://history/': ['__EXT__/firefox/history.html'],
  'chrome://bookmarks/': ['__EXT__/firefox/bookmarks.html'],
  'chrome://downloads/': ['about:downloads'],
  'chrome://settings/': ['about:preferences'],
  'chrome://extensions/': ['about:addons'],
};

const normalizeChromeInternalKey = (url) => {
  const key = String(url).trim().toLowerCase();
  return key.endsWith('/') ? key : `${key}/`;
};

const getFirefoxCandidateUrls = (rawUrl) => {
  const url = String(rawUrl || '').trim();
  if (!url) return [];
  if (!url.toLowerCase().startsWith('chrome://')) return [url];

  const key = normalizeChromeInternalKey(url);
  const mapped = FIREFOX_INTERNAL_URL_CANDIDATES[key];
  if (!Array.isArray(mapped) || mapped.length === 0) return [url];

  return mapped.map((item) => {
    if (item.startsWith('__EXT__/')) {
      return runtimeApi.getURL(item.slice(8));
    }
    return item;
  });
};

const callChromeApi = (method, ...args) => new Promise((resolve, reject) => {
  method(...args, (result) => {
    const error = chromeApi.runtime.lastError;
    if (error) reject(new Error(error.message));
    else resolve(result);
  });
});

const normalizeUrlForComparison = (url) => {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    return `${parsed.protocol}//${parsed.host}${parsed.pathname.replace(/\/$/, '') || '/'}${parsed.search}`.toLowerCase();
  } catch {
    return String(url || '').replace(/\/$/, '').toLowerCase();
  }
};

const waitForTabLoad = async (tabId, expectedUrl) => {
  const tabs = chromeApi.tabs;
  const expected = normalizeUrlForComparison(expectedUrl);
  let onUpdated;
  let onRemoved;
  let timeoutId;

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      tabs.onUpdated.removeListener(onUpdated);
      tabs.onRemoved.removeListener(onRemoved);
      clearTimeout(timeoutId);
    };
    const fail = (error) => {
      cleanup();
      reject(error);
    };
    const checkLoadedTab = (tab) => {
      if (tab.status !== 'complete') return;
      if (normalizeUrlForComparison(tab.url || tab.pendingUrl) !== expected) {
        fail(new Error(`New tab did not load the requested URL: ${tab.url || tab.pendingUrl || 'unknown URL'}`));
        return;
      }
      cleanup();
      resolve(tab);
    };

    onUpdated = (updatedTabId, changeInfo) => {
      if (updatedTabId !== tabId || changeInfo.status !== 'complete') return;
      callChromeApi(tabs.get.bind(tabs), tabId).then(checkLoadedTab, fail);
    };
    onRemoved = (removedTabId) => {
      if (removedTabId === tabId) fail(new Error('New tab closed before it finished loading'));
    };
    tabs.onUpdated.addListener(onUpdated);
    tabs.onRemoved.addListener(onRemoved);
    timeoutId = setTimeout(() => fail(new Error('Timed out waiting for the new tab to load')), 30000);

    // Check after subscribing so a fast load cannot be missed.
    callChromeApi(tabs.get.bind(tabs), tabId).then(checkLoadedTab, fail);
  });
};

const replaceCurrentTabAfterLoad = async (sourceTabId, url) => {
  const createdTab = await callChromeApi(chromeApi.tabs.create.bind(chromeApi.tabs), {
    url,
    active: true,
  });
  if (createdTab?.id == null) throw new Error('Browser did not return the new tab ID');

  try {
    await waitForTabLoad(createdTab.id, url);
  } catch (error) {
    await callChromeApi(chromeApi.tabs.remove.bind(chromeApi.tabs), createdTab.id).catch(() => {});
    throw error;
  }

  await callChromeApi(chromeApi.tabs.remove.bind(chromeApi.tabs), sourceTabId);
};

runtimeApi.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.action !== 'openUrl' || typeof message.url !== 'string') {
    return false;
  }

  const disposition = message.disposition || 'current';
  const openCandidate = (url) => {
    if (disposition === 'current' && sender.tab?.id == null) {
      return Promise.reject(new Error('Source tab is unavailable'));
    }

    if (disposition === 'current' && !isFirefoxApi) {
      return replaceCurrentTabAfterLoad(sender.tab.id, url);
    }

    const api = isFirefoxApi && browserApi ? browserApi : chromeApi;
    const target = disposition === 'window' ? api.windows : api.tabs;
    const method = disposition === 'window' ? 'create' : disposition === 'current' ? 'update' : 'create';
    const args = disposition === 'current'
      ? [sender.tab.id, { url }]
      : [{ url, ...(disposition === 'background-tab' ? { active: false } : {}) }];

    if (isFirefoxApi && browserApi) return target[method](...args);
    return new Promise((resolve, reject) => {
      target[method](...args, (result) => {
        const error = chromeApi.runtime.lastError;
        if (error) reject(new Error(error.message));
        else resolve(result);
      });
    });
  };

  const candidates = isFirefoxApi ? getFirefoxCandidateUrls(message.url) : [message.url];
  const tryOpenCandidate = async () => {
    for (const candidate of candidates) {
      try {
        await openCandidate(candidate);
        return { success: true };
      } catch (error) {
        if (candidate === candidates[candidates.length - 1]) return { success: false, error: error.message };
      }
    }
    return { success: false, error: 'No URL candidates to open' };
  };

  if (isFirefoxApi && browserApi) return tryOpenCandidate();
  tryOpenCandidate().then(sendResponse);
  return true;
});
