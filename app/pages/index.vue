<script setup lang="ts">
// Claudia 2025-12-05: Página de inicio con el buscador y ofertas last minute reales del proveedor.

const router = useRouter()
const { locale } = useI18n()

// Claudia 2025-12-06: cada destino puede o no tener precio en directo.
// En modo afiliado no hay ofertas propias, así que mostramos el destino igual
// (y el precio solo cuando el proveedor lo aporte).
interface Deal {
  origin: string
  originCity: string
  destination: string
  destinationCity: string
  offer?: FlightOffer
}

const routes = [
  { origin: 'MAD', originCity: 'Madrid', destination: 'BCN', destinationCity: 'Barcelona' },
  { origin: 'AMS', originCity: 'Ámsterdam', destination: 'LIS', destinationCity: 'Lisboa' },
  { origin: 'MAD', originCity: 'Madrid', destination: 'FCO', destinationCity: 'Roma' },
  { origin: 'BCN', originCity: 'Barcelona', destination: 'PMI', destinationCity: 'Palma de Mallorca' },
  { origin: 'AMS', originCity: 'Ámsterdam', destination: 'DUB', destinationCity: 'Dublín' },
  { origin: 'MAD', originCity: 'Madrid', destination: 'MXP', destinationCity: 'Milán' }
]

const deals = ref<Deal[]>([])
const loadingDeals = ref(true)

// Claudia 2025-12-07: razones de confianza de la portada. El icono es el trazo
// SVG (atributo `d`) para no añadir componentes solo por tres tarjetas.
const benefits = [
  { title: 'home.benefit1Title', text: 'home.benefit1Text', icon: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z' },
  {
    title: 'home.benefit2Title',
    text: 'home.benefit2Text',
    icon: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z'
  },
  { title: 'home.benefit3Title', text: 'home.benefit3Text', icon: 'M20 6L9 17l-5-5' }
]

onMounted(async () => {
  const departureDate = isoDaysFromNow(5)
  const results = await Promise.all(
    routes.map(async route => {
      try {
        const response = await $fetch<FlightSearchResult>('/api/flights/search', {
          method: 'POST',
          body: { ...route, departureDate, passengers: 1, cabin: 'economy' }
        })
        return { ...route, offer: response.offers[0] as FlightOffer | undefined }
      } catch {
        return { ...route }
      }
    })
  )
  deals.value = results
  loadingDeals.value = false
})

function onSearch(params: FlightSearchParams) {
  router.push({
    path: '/resultados',
    query: {
      origin: params.origin,
      destination: params.destination,
      departureDate: params.departureDate,
      ...(params.returnDate ? { returnDate: params.returnDate } : {}),
      passengers: String(params.passengers),
      cabin: params.cabin
    }
  })
}

// Claudia 2025-12-06: al pinchar un destino prellenamos origen y destino pero
// SIN fecha, para que la persona complete la búsqueda en nuestro buscador
// antes de que la llevemos al socio (no redirigimos de golpe).
function openDeal(deal: Deal) {
  router.push({
    path: '/resultados',
    query: {
      origin: deal.origin,
      destination: deal.destination,
      passengers: '1',
      cabin: 'economy'
    }
  })
}
</script>

<template>
  <div>
    <!-- Claudia 2025-12-13: portada con imagen de fondo (avión + sol + Navidad). -->
    <section class="relative isolate overflow-hidden border-b border-slate-800">
      <img
        src="/hero-bg.jpg"
        alt=""
        class="absolute inset-0 -z-10 h-full w-full object-cover"
      >
      <div class="absolute inset-0 -z-10 bg-slate-950/65" />
      <div class="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />

      <div class="mx-auto max-w-3xl px-4 py-16 text-center sm:py-24">
        <!-- Claudia 2025-12-13: franja navideña (bolas doradas + gorritos) sobre el titular. -->
        <img
          src="/xmas-strip.png"
          alt=""
          class="mx-auto mb-6 h-auto w-full max-w-xl select-none [-webkit-mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)] [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)]"
        >
        <h1 class="text-3xl font-bold text-white drop-shadow-lg sm:text-4xl">
          {{ $t('home.title') }} <span class="text-sky-300">{{ $t('home.titleHighlight') }}</span>
        </h1>
        <p class="mt-3 text-slate-200 drop-shadow">
          {{ $t('home.subtitle') }}
        </p>
      </div>
    </section>

    <div class="mx-auto max-w-6xl px-4 py-10">
      <section>
        <FlightSearchForm @submit="onSearch" />
      </section>

    <!-- Claudia 2025-12-07: bloque de confianza (por qué elegirnos). -->
    <section class="mt-14">
      <h2 class="mb-4 text-xl font-semibold text-slate-100">{{ $t('home.benefitsTitle') }}</h2>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div
          v-for="benefit in benefits"
          :key="benefit.title"
          class="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
        >
          <div class="flex h-9 w-9 items-center justify-center rounded-full bg-sky-500/15 text-sky-300">
            <svg
              viewBox="0 0 24 24"
              class="h-5 w-5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path :d="benefit.icon" />
            </svg>
          </div>
          <h3 class="mt-4 font-semibold text-slate-100">{{ $t(benefit.title) }}</h3>
          <p class="mt-1 text-sm text-slate-400">{{ $t(benefit.text) }}</p>
        </div>
      </div>
    </section>

    <section class="mt-12">
      <h2 class="mb-4 text-xl font-semibold text-slate-100">{{ $t('home.popularTitle') }}</h2>

      <div v-if="loadingDeals" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 6" :key="n" class="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60" />
      </div>

      <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="deal in deals"
          :key="`${deal.origin}-${deal.destination}`"
          class="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-left transition hover:border-sky-600/60"
          @click="openDeal(deal)"
        >
          <div class="flex items-center justify-between text-sm text-slate-300">
            <span>{{ deal.originCity }} → {{ deal.destinationCity }}</span>
            <span class="text-xs text-slate-500">{{ deal.origin }}-{{ deal.destination }}</span>
          </div>
          <div class="mt-3 flex items-center justify-between">
            <div v-if="deal.offer">
              <div class="text-2xl font-bold text-sky-400">
                {{ formatPrice(deal.offer.totalAmount, deal.offer.currency, locale as string) }}
              </div>
              <div class="text-xs text-slate-500">
                {{ deal.offer.outbound.length > 1 ? $t('home.withStop') : $t('home.direct') }}
              </div>
            </div>
            <span class="ml-auto rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
              {{ $t('home.view') }}
            </span>
          </div>
        </button>
      </div>
    </section>

    <!-- Claudia 2025-12-07: CTA al agente IA. -->
    <section class="mt-14 rounded-2xl border border-sky-600/40 bg-sky-500/5 p-6 sm:p-8">
      <div class="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="text-xl font-semibold text-slate-100">{{ $t('home.agentCtaTitle') }}</h2>
          <p class="mt-1 max-w-xl text-sm text-slate-400">{{ $t('home.agentCtaText') }}</p>
        </div>
        <NuxtLink
          to="/agente"
          class="shrink-0 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          {{ $t('home.agentCtaButton') }}
        </NuxtLink>
      </div>
    </section>
    </div>
  </div>
</template>
