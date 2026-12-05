<template>
  <div class="flex min-h-screen flex-col">
    <NuxtRouteAnnouncer />

    <header class="border-b border-slate-800 bg-slate-950/80 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <NuxtLink to="/" class="flex items-center gap-2 text-lg font-bold text-slate-100">
          <span class="text-sky-400">✈</span>
          {{ $t('app.brand') }}
        </NuxtLink>
        <nav class="flex items-center gap-4 text-sm text-slate-400">
          <NuxtLink to="/" class="transition hover:text-slate-100">{{ $t('nav.flights') }}</NuxtLink>
          <NuxtLink to="/agente" class="transition hover:text-slate-100">{{ $t('nav.agent') }}</NuxtLink>
          <span class="cursor-not-allowed opacity-40" :title="$t('nav.soon')">{{ $t('nav.hotels') }}</span>
          <span class="cursor-not-allowed opacity-40" :title="$t('nav.soon')">{{ $t('nav.packages') }}</span>
          <LanguageSwitcher />
        </nav>
      </div>
    </header>

    <main class="flex-1">
      <NuxtPage />
    </main>

    <footer class="border-t border-slate-800 py-6">
      <div class="mx-auto max-w-6xl px-4 text-center text-xs text-slate-500">
        {{ $t('footer.notice') }}
      </div>
    </footer>
  </div>
</template>
