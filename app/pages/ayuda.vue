<script setup lang="ts">
// Claudia 2025-12-07: Página de ayuda. Explica de dónde sale el billete/email
// cuando la reserva se cierra en la web del socio y qué hacer si no llega.

const { t } = useI18n()

useHead({ title: `${t('help.title')} — Spacefly` })

// Cuatro preguntas frecuentes, definidas en i18n (help.q1/a1 … help.q4/a4).
const items = [1, 2, 3, 4]
</script>

<template>
  <div class="mx-auto max-w-2xl px-4 py-10">
    <h1 class="text-2xl font-bold text-slate-100">{{ $t('help.title') }}</h1>
    <p class="mt-2 text-sm text-slate-400">{{ $t('help.intro') }}</p>

    <dl class="mt-8 space-y-6">
      <div v-for="n in items" :key="n">
        <dt class="font-semibold text-slate-100">{{ $t(`help.q${n}`) }}</dt>
        <dd class="mt-1 text-sm leading-relaxed text-slate-400">{{ $t(`help.a${n}`) }}</dd>
      </div>
    </dl>

    <NuxtLink
      to="/"
      class="mt-10 inline-block rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
    >
      {{ $t('help.backHome') }}
    </NuxtLink>
  </div>
</template>
