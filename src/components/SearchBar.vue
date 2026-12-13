<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ArrowRight, Search, X } from 'lucide-vue-next';
import { useVoiceSearch } from '../composables/useVoiceSearch';
import { buildLensUrl, validImage } from '../utils/lens';
import { buildSearchUrl } from '../utils/search';
import GoogleIcon from './GoogleIcon.vue';
import GoogleLensDialog from './GoogleLensDialog.vue';

const props = defineProps({ engine: String, isGoogle: Boolean });
const { t, locale } = useI18n();
const query = ref('');
const input = ref(null);
const lensOpen = ref(false);
const upload = ref(null);
const attachment = ref(null);
const invalidImage = ref(false);
const hasContent = computed(() => Boolean(query.value.trim() || attachment.value));

const { listening, error, toggle, stop } = useVoiceSearch((text) => {
  query.value = text;
  // An attached file always requires an explicit submit, even after dictation.
  if (attachment.value) input.value.focus();
  else submit();
});

function dismiss() {
  invalidImage.value = false;
  stop();
}

async function closeLens() {
  lensOpen.value = false;
  await nextTick();
  input.value?.focus();
}

function removeImage() {
  if (attachment.value) URL.revokeObjectURL(attachment.value.preview);
  attachment.value = null;
}

watch(() => props.engine, () => {
  dismiss();
  removeImage();
  lensOpen.value = false;
});
onBeforeUnmount(removeImage);

function attach(files) {
  dismiss();
  if (!validImage(files)) {
    invalidImage.value = true;
    return;
  }
  removeImage();
  const file = files[0];
  attachment.value = { file, preview: URL.createObjectURL(file) };
  input.value.focus();
}

function paste(event) {
  // Keep native text paste, including caret position and selection replacement.
  const files = event.clipboardData?.files;
  if (!props.isGoogle || !files?.length) return;
  event.preventDefault();
  attach(files);
}

function submit(aiMode = false) {
  dismiss();
  if (props.isGoogle && attachment.value) {
    const files = new DataTransfer();
    files.items.add(attachment.value.file);
    upload.value.elements.encoded_image.files = files.files;
    upload.value.action = buildLensUrl(locale.value, { query: query.value, aiMode });
    upload.value.submit();
    return;
  }
  const url = buildSearchUrl(props.engine, query.value, { aiMode });
  if (url) window.location.assign(url);
  else input.value.focus();
}
</script>

<template>
  <form
    role="search"
    class="search-bar rounded-[26px] border border-[#dadce0] bg-white text-[#4e5059] dark:border-[#393939] dark:bg-[#101010] dark:text-[#e8e8e8]"
    :class="{ invisible: lensOpen }"
    @submit.prevent="submit()"
    @keydown.esc="dismiss"
    @dragover.prevent
    @drop.prevent="isGoogle && $event.dataTransfer.files.length && attach($event.dataTransfer.files)"
    @paste="paste"
    @focusout="!$event.currentTarget.contains($event.relatedTarget) && stop()"
  >
    <div
      class="flex min-h-[50px] items-center pl-1.5 pr-2"
      :class="{ 'compact-search': isGoogle && hasContent }"
    >
      <slot />
      <input
        ref="input"
        v-model="query"
        class="h-[50px] min-w-0 flex-1 bg-transparent px-2 text-base text-[#16171a] outline-none placeholder:text-[#74777b] sm:px-4 dark:text-[#f5f5f5] dark:placeholder:text-[#a3a3a3]"
        :aria-label="t('search.button')"
        :placeholder="listening ? t('voice.listening') : isGoogle ? '' : t('search.placeholder')"
        enterkeyhint="search"
        autocomplete="off"
        @input="dismiss"
      />
      <button v-if="query" type="button" class="tool" :aria-label="t('search.clear')" @click="dismiss(); query = ''; input.focus()">
        <X :size="20" aria-hidden="true" />
      </button>
      <div class="search-tools flex shrink-0 items-center">
        <template v-if="isGoogle">
          <button
            type="button"
            class="tool"
            :class="{ 'text-red-500': listening }"
            :aria-label="listening ? t('voice.stop') : t('voice.start')"
            :title="listening ? t('voice.stop') : t('voice.start')"
            :aria-pressed="listening"
            @click="toggle"
          >
            <GoogleIcon name="mic" />
          </button>
          <button class="tool" type="button" :aria-label="t('lens.button')" :title="t('lens.button')" @click="dismiss(); lensOpen = true">
            <GoogleIcon name="lens" />
          </button>
          <button
            type="button"
            class="ai-mode ml-2 flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f1f3f4] text-sm font-medium hover:bg-[#e2e5e9] dark:bg-[#282828] dark:hover:bg-[#383838]"
            :aria-label="t('search.ai')"
            :title="t('search.ai')"
            :class="hasContent ? 'w-9' : 'gap-1 pl-2 pr-3'"
            @click="submit(true)"
          >
            <GoogleIcon name="ai" class="size-5" />
            <span v-if="!hasContent">{{ t('search.ai') }}</span>
          </button>
        </template>
        <button
          v-if="!isGoogle || hasContent"
          class="ml-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-[#1a73e8] text-white hover:brightness-95 dark:bg-[#e5e5e5] dark:text-black"
          type="submit"
          :aria-label="t('search.button')"
        >
          <ArrowRight v-if="isGoogle" :size="20" aria-hidden="true" />
          <Search v-else :size="20" aria-hidden="true" />
        </button>
      </div>
    </div>
    <div v-if="attachment" class="flex items-center gap-3 px-4 pb-3 text-sm">
      <img :src="attachment.preview" alt="" class="size-14 rounded-lg object-cover" />
      <div class="min-w-0 flex-1">
        <p class="truncate">{{ attachment.file.name }}</p>
        <p class="text-xs">{{ t('lens.notice') }}</p>
      </div>
      <button class="tool" type="button" :aria-label="t('lens.remove')" @click="removeImage">
        <X :size="18" aria-hidden="true" />
      </button>
    </div>
  </form>
  <p v-if="listening || error || invalidImage" role="status" class="mt-3 text-center text-sm">
    {{ t(invalidImage ? 'lens.invalidFile' : error || 'voice.listening') }}
  </p>

  <form v-if="attachment" ref="upload" hidden method="post" enctype="multipart/form-data">
    <input type="file" name="encoded_image" />
  </form>
  <GoogleLensDialog v-if="lensOpen" @attach="attach" @close="closeLens" />
</template>

<style scoped>
@reference "../style.css";

.search-bar {
  box-shadow: 0 2px 8px rgb(60 64 67 / 10%);
}

.search-bar:hover, .search-bar:focus-within {
  box-shadow: 0 3px 12px rgb(60 64 67 / 20%);
}

.tool {
  @apply grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10;
}

@media (max-width: 480px) {
  .tool { width: 32px; height: 32px; }
  .ai-mode { margin-left: 4px; }
}

@media (max-width: 420px) {
  .ai-mode span { display: none; }
  .ai-mode { width: 36px; padding: 0; }

  .compact-search { flex-wrap: wrap; }
  .compact-search .search-tools {
    flex-basis: 100%;
    justify-content: flex-end;
    gap: 4px;
    padding-bottom: 8px;
  }
}

@media (prefers-color-scheme: dark) {
  .search-bar { box-shadow: none; }
  .search-bar:hover { border-color: #505050; }
  .search-bar:focus-within { border-color: #737373; }
}
</style>
