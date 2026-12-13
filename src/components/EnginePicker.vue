<script setup>
import { ChevronDown } from 'lucide-vue-next';
import { useI18n } from 'vue-i18n';

defineProps({
  engines: { type: Array, required: true },
  selected: String,
});
const emit = defineEmits(['select']);
const { t } = useI18n();
</script>

<template>
  <label class="relative flex shrink-0 items-center">
    <span class="sr-only">{{ t('search.engineLabel') }}</span>
    <select
      id="search-engine"
      :value="selected"
      class="w-full cursor-pointer appearance-none truncate rounded-full bg-transparent py-1 pl-3 pr-7 text-sm focus-visible:outline-2 focus-visible:outline-blue-400 sm:pr-9"
      @change="emit('select', $event.target.value)"
    >
      <option v-for="engine in engines" :key="engine.url" :value="engine.url">
        {{ engine.name }}
      </option>
    </select>
    <ChevronDown class="pointer-events-none absolute right-2 sm:right-3" :size="16" aria-hidden="true" />
  </label>
</template>
