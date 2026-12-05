<script setup lang="ts">
// Claudia 2025-12-05: Selector de idioma. Cambia el idioma sin recargar ni tocar la URL.
const { locale, locales, setLocale } = useI18n()
</script>

<template>
  <div class="flex items-center gap-2">
    <svg
      class="h-4 w-4 text-slate-500"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
    </svg>
    <label class="sr-only" for="language-select">{{ $t('nav.language') }}</label>
    <select
      id="language-select"
      :value="locale"
      class="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-sm text-slate-100 outline-none transition focus:border-sky-500"
      @change="setLocale(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="lang in locales" :key="lang.code" :value="lang.code">
        {{ lang.name }}
      </option>
    </select>
  </div>
</template>
