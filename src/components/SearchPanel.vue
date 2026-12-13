<script setup>
import { computed, ref } from 'vue';
import { isGoogleSearch } from '../utils/search';
import { useI18n } from 'vue-i18n';
import googleLogo from '../assets/google.svg';
import EnginePicker from './EnginePicker.vue';
import SearchBar from './SearchBar.vue';

const props = defineProps({
  engines: { type: Array, required: true },
});

const { t } = useI18n();

// Follow the YAML order until the user explicitly chooses an engine.
const choice = ref('');
const selected = computed(() =>
  props.engines.find((engine) => engine.url === choice.value) ?? props.engines[0],
);
const isGoogle = computed(() => isGoogleSearch(selected.value?.url));
</script>

<template>
  <header class="mx-auto flex min-h-10 w-full max-w-[1280px] items-center justify-end gap-4">
    <nav v-if="isGoogle" aria-label="Google" class="flex gap-4 text-[13px]">
      <a class="hover:underline" href="https://mail.google.com/">Gmail</a>
      <a class="hover:underline" href="https://images.google.com/">{{ t('search.images') }}</a>
    </nav>
    <slot name="settings" />
  </header>

  <div class="mx-auto mt-[clamp(24px,9vh,120px)] w-full max-w-[688px]">
    <!-- Reserve the logo height so switching engines never moves the picker. -->
    <div class="mb-[29px] h-[min(17.6vw,82px)]">
      <img v-if="isGoogle" :src="googleLogo" alt="Google" width="270" height="82" class="mx-auto h-full w-auto dark:brightness-0 dark:invert" />
    </div>
    <SearchBar :engine="selected?.url" :is-google="isGoogle">
      <EnginePicker
        class="w-[32%] min-w-[88px] max-w-36 border-r border-[#dadce0] dark:border-[#383838]"
        :engines="engines"
        :selected="selected?.url"
        @select="choice = $event"
      />
    </SearchBar>
  </div>
</template>
