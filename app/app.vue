<template>
  <div class="flex min-h-screen flex-col">
    <NuxtRouteAnnouncer />

    <header class="border-b border-slate-800 bg-slate-950/80 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <NuxtLink to="/" class="flex items-center gap-2 text-lg font-bold text-slate-100">
          <img src="/spacefly-logo.png" alt="" class="h-8 w-8 shrink-0 rounded-full">
          {{ $t('app.brand') }}
        </NuxtLink>
        <nav class="flex items-center gap-4 text-sm text-slate-400">
          <NuxtLink to="/" class="transition hover:text-slate-100">{{ $t('nav.flights') }}</NuxtLink>
          <NuxtLink to="/agente" class="transition hover:text-slate-100">{{ $t('nav.agent') }}</NuxtLink>
          <NuxtLink to="/mis-reservas" class="transition hover:text-slate-100">{{ $t('nav.myBookings') }}</NuxtLink>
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
      <div
        class="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:justify-between"
      >
        <span>{{ $t('footer.notice') }}</span>
        <nav class="flex items-center gap-4">
          <NuxtLink to="/ayuda" class="transition hover:text-slate-300">
            {{ $t('footer.help') }}
          </NuxtLink>
          <NuxtLink to="/contacto" class="transition hover:text-slate-300">
            {{ $t('footer.contact') }}
          </NuxtLink>
          <NuxtLink to="/terminos" class="transition hover:text-slate-300">
            {{ $t('footer.terms') }}
          </NuxtLink>
          <NuxtLink to="/privacidad" class="transition hover:text-slate-300">
            {{ $t('footer.privacy') }}
          </NuxtLink>
        </nav>
      </div>
      <div class="mx-auto mt-4 max-w-6xl px-4 text-center text-xs text-slate-600">
        Spacefly ·
        <a
          href="https://www.solheisolutions.com"
          class="transition hover:text-slate-400"
          target="_blank"
          rel="noopener"
        >
          Solhei Solutions
        </a>
        · KVK 42121863
      </div>
    </footer>
  </div>
</template>
