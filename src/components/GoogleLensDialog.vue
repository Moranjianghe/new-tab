<script setup>
import { onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { ImagePlus, X } from 'lucide-vue-next';
import { buildLensUrl, imageTypes, validImage } from '../utils/lens';

const emit = defineEmits(['close', 'attach']);
const { t, locale } = useI18n();
const dialog = ref(null);
const picker = ref(null);
const link = ref('');
const error = ref('');

onMounted(() => dialog.value.showModal());

function attach(files) {
  if (!files.length) return;
  if (!validImage(files)) {
    error.value = 'lens.invalidFile';
    return;
  }
  dialog.value.close();
  emit('attach', files);
}

function submitLink() {
  const url = buildLensUrl(locale.value, { imageUrl: link.value.trim() });
  if (url) window.location.assign(url);
  else error.value = 'lens.invalidLink';
}
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto w-[592px] max-w-[calc(100%-2rem)] rounded-3xl border border-[#dadce0] bg-white p-5 text-[#1f1f1f] shadow-xl backdrop:bg-black/25 dark:border-[#393939] dark:bg-[#141414] dark:text-[#ededed]"
    aria-labelledby="lens-title"
    @close="emit('close')"
    @click.self="dialog.close()"
    @dragover.prevent
    @drop.prevent="attach($event.dataTransfer.files)"
    @paste="attach($event.clipboardData.files)"
  >
    <div class="relative">
      <h2 id="lens-title" class="mb-4 px-6 text-center text-base">{{ t('lens.title') }}</h2>
      <button type="button" class="absolute -right-2 -top-2 grid size-10 cursor-pointer place-items-center" :aria-label="t('lens.close')" @click="dialog.close()">
        <X :size="18" aria-hidden="true" />
      </button>
      <div class="rounded-xl border border-dashed border-[#9aa0a6] dark:border-[#484848] bg-[#f1f3f4] p-4 dark:bg-[#090909]">
        <input ref="picker" type="file" hidden :accept="imageTypes.join(',')" @change="attach($event.target.files)" />
        <button type="button" class="flex min-h-36 w-full cursor-pointer flex-wrap items-center justify-center gap-3 text-sm" @click="picker.click()">
          <ImagePlus :size="38" class="text-[#8ab4f8] dark:text-[#bdbdbd]" aria-hidden="true" />
          <span>{{ t('lens.drop') }} <span class="text-[#1967d2] underline dark:text-[#ededed]">{{ t('lens.choose') }}</span></span>
        </button>
        <div class="mb-3 flex items-center gap-4 text-sm">
          <hr class="flex-1 opacity-20" />{{ t('lens.or') }}<hr class="flex-1 opacity-20" />
        </div>
        <form class="flex gap-2 text-sm" @submit.prevent="submitLink">
          <input
            v-model="link"
            class="h-[42px] min-w-0 flex-1 rounded-full border border-[#dadce0] bg-white px-4 dark:border-[#484848] dark:bg-[#141414]"
            :placeholder="t('lens.link')"
            :aria-label="t('lens.link')"
            inputmode="url"
            autocomplete="off"
            @input="error = ''"
          />
          <button type="submit" class="cursor-pointer rounded-full border border-[#dadce0] bg-white px-5 text-[#1967d2] dark:border-[#484848] dark:bg-[#141414] dark:text-[#ededed]">
            {{ t('search.button') }}
          </button>
        </form>
        <p v-if="error" role="alert" class="mt-2 text-sm text-red-700 dark:text-red-300">{{ t(error) }}</p>
      </div>
    </div>
  </dialog>
</template>
