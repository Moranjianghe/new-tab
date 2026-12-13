<script setup>
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Settings } from 'lucide-vue-next';
import FolderItem from './components/FolderItem.vue';
import SearchPanel from './components/SearchPanel.vue';
import { useConfig } from './composables/useConfig';

const { t, locale, availableLocales } = useI18n();
const { config, configUrl, refresh, cancelRefresh } = useConfig();
const showSettings = ref(false);
const newConfigUrl = ref('');
const configFailed = ref(false);
const saving = ref(false);

const savedLocale = localStorage.getItem('locale');
if (availableLocales.includes(savedLocale)) locale.value = savedLocale;
watch(locale, (language, previous) => {
  document.documentElement.lang = language;
  document.title = t('tab.newTabTitle');
  if (previous) localStorage.setItem('locale', language);
}, { immediate: true });

function openSettings() {
  newConfigUrl.value = configUrl.value;
  configFailed.value = false;
  showSettings.value = true;
}

function closeSettings() {
  if (saving.value) cancelRefresh();
  showSettings.value = false;
}

async function updateConfigUrl() {
  saving.value = true;
  configFailed.value = false;
  try {
    await refresh(newConfigUrl.value.trim());
    showSettings.value = false;
  } catch (error) {
    if (error.name !== 'AbortError') configFailed.value = true;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <main class="min-h-screen px-4 pb-6 pt-3 text-[#202124] dark:text-[#ededed]">
    <SearchPanel :engines="config.searchEngines">
      <template #settings>
        <button
          class="grid size-[34px] cursor-pointer place-items-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4] dark:text-[#9aa0a6] dark:hover:bg-[#282828]"
          type="button"
          :aria-label="t('settings.button')"
          @click="openSettings"
        >
          <Settings :size="18" :stroke-width="1.8" aria-hidden="true" />
        </button>
      </template>
    </SearchPanel>

    <section v-if="config.favoriteSites.length" class="mx-auto mt-6 grid w-full max-w-[960px] gap-2 md:mt-10 xl:max-w-[1020px]">
      <FolderItem v-for="(site, index) in config.favoriteSites" :key="index" :item="site" :path="site.name" />
    </section>
    <p v-else class="mt-12 text-center text-[#5f6368] dark:text-[#9aa0a6]">{{ t('favorites.empty') }}</p>

    <div v-if="showSettings" class="fixed inset-0 z-20 grid place-items-center bg-[rgba(32,33,36,0.36)] p-4 dark:bg-black/65" @click.self="closeSettings">
      <div class="grid w-full max-w-[500px] gap-2.5 rounded-2xl border border-[#dfe1e5] bg-white p-[18px] shadow-[0_1px_6px_rgba(32,33,36,0.28)] dark:border-[#404040] dark:bg-[#141414]">
        <h3 class="m-0 text-[1.04rem]">{{ t('settings.button') }}</h3>

        <label class="text-[0.88rem] text-[#5f6368] dark:text-[#9aa0a6]" for="config-url">{{ t('settings.configUrl') }}</label>
        <input
          id="config-url"
          class="w-full rounded-[10px] border border-[#dfe1e5] bg-white px-3 py-2 outline-none focus:border-[#1a73e8] focus:shadow-[0_0_0_3px_rgba(26,115,232,0.2)] dark:border-[#404040] dark:bg-[#141414] dark:focus:border-[#8ab4f8]"
          v-model="newConfigUrl"
          :readonly="saving"
          @input="configFailed = false"
          @focus="$event.target.select()"
        />

        <label class="text-[0.88rem] text-[#5f6368] dark:text-[#9aa0a6]" for="locale-select">{{ t('settings.language') }}</label>
        <select
          id="locale-select"
          class="w-full rounded-[10px] border border-[#dfe1e5] bg-white px-3 py-2 outline-none focus:border-[#1a73e8] focus:shadow-[0_0_0_3px_rgba(26,115,232,0.2)] dark:border-[#404040] dark:bg-[#141414] dark:focus:border-[#8ab4f8]"
          v-model="locale"
        >
          <option value="zh-CN">{{ t('settings.locales.zhCN') }}</option>
          <option value="zh-TW">{{ t('settings.locales.zhTW') }}</option>
          <option value="en-US">{{ t('settings.locales.enUS') }}</option>
        </select>

        <p v-if="configFailed" role="alert" class="text-sm text-red-700 dark:text-red-300">
          {{ t('settings.configError') }}
        </p>
        <div class="mt-2 flex justify-end gap-2">
          <button
            class="cursor-pointer rounded-full bg-[#1a73e8] disabled:cursor-default disabled:opacity-50 px-4 py-2 text-white hover:brightness-95 dark:bg-[#8ab4f8] dark:text-[#202124]"
            type="button"
            :disabled="saving || !newConfigUrl.trim()"
            @click="updateConfigUrl"
          >
            {{ t('settings.save') }}
          </button>
          <button
            class="cursor-pointer rounded-full border border-[#dfe1e5] bg-white px-4 py-2 hover:bg-[#f8f9fa] dark:border-[#404040] dark:bg-[#141414] dark:hover:bg-[#282828]"
            type="button"
            @click="closeSettings"
          >
            {{ t('settings.cancel') }}
          </button>
        </div>
      </div>
    </div>
  </main>
</template>
