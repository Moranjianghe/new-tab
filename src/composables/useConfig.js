import { onMounted, ref } from 'vue';
import yaml from 'js-yaml';
import { buildSearchUrl } from '../utils/search';

const defaultUrl = `${import.meta.env.BASE_URL}config.yaml`;

function readConfig(data) {
  if (!Array.isArray(data?.searchEngines) && !Array.isArray(data?.favoriteSites)) {
    throw new Error('Expected searchEngines or favoriteSites in config');
  }
  const { searchEngines = [], favoriteSites = [] } = data;
  if (!Array.isArray(searchEngines) || !Array.isArray(favoriteSites)
    || searchEngines.some((engine) => !engine?.name || !buildSearchUrl(engine.url, 'test'))) {
    throw new Error('Invalid search engines or favorites');
  }
  return { searchEngines, favoriteSites };
}

function restoreFolders(items, parent = '', keys = new Set()) {
  for (const item of items) {
    if (!item?.name) throw new Error('Missing favorite name');
    if (item.type !== 'folder') continue;

    const path = parent ? `${parent}/${item.name}` : item.name;
    const key = `folder_${path}_state`;
    keys.add(key);
    const saved = localStorage.getItem(key);
    if (saved !== null) item.isOpen = saved === 'true';
    if (Array.isArray(item.items)) restoreFolders(item.items, path, keys);
  }
  return keys;
}

export function useConfig() {
  const configUrl = ref(localStorage.getItem('configUrl') || defaultUrl);
  const config = ref({ searchEngines: [], favoriteSites: [] });
  let controller;

  const cached = localStorage.getItem('config');
  if (cached) {
    try {
      const data = readConfig(JSON.parse(cached));
      restoreFolders(data.favoriteSites);
      config.value = data;
    } catch (error) {
      console.error('Failed to read cached config:', error);
    }
  }

  function cancelRefresh() {
    controller?.abort();
  }

  async function refresh(url) {
    cancelRefresh();
    controller = new AbortController();
    const { signal } = controller;
    const response = await fetch(url, { cache: 'no-store', signal });
    if (!response.ok) throw new Error(`Fetch failed with status ${response.status}`);

    const text = await response.text();
    if (signal.aborted) return;
    const data = readConfig(yaml.load(text));
    const folderKeys = restoreFolders(data.favoriteSites);

    // Only replace the last working configuration after the new one loads.
    localStorage.setItem('config', JSON.stringify(data));
    if (url !== configUrl.value) {
      localStorage.setItem('configUrl', url);
      configUrl.value = url;
    }
    config.value = data;

    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('folder_') && key.endsWith('_state') && !folderKeys.has(key)) {
        localStorage.removeItem(key);
      }
    }
  }

  onMounted(() => {
    refresh(configUrl.value).catch((error) => {
      if (error.name !== 'AbortError') console.error('Failed to refresh config:', error);
    });
  });

  return { config, configUrl, refresh, cancelRefresh };
}
