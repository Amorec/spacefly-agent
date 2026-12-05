<script setup lang="ts">
// Claudia 2025-12-05: Página de inicio con el buscador y ofertas last minute reales del proveedor.

const router = useRouter()
const { locale } = useI18n()

interface Deal {
  origin: string
  originCity: string
  destination: string
  destinationCity: string
  offer: FlightOffer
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

onMounted(async () => {
  const departureDate = isoDaysFromNow(5)
  const results = await Promise.all(
    routes.map(async route => {
      try {
        const response = await $fetch<FlightSearchResult>('/api/flights/search', {
          method: 'POST',
          body: { ...route, departureDate, passengers: 1, cabin: 'economy' }
        })
        const cheapest = response.offers[0]
        return cheapest ? { ...route, offer: cheapest } : null
      } catch {
        return null
      }
    })
  )
  deals.value = results.filter((deal): deal is Deal => deal !== null)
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

function openDeal(deal: Deal) {
  router.push({
    path: '/resultados',
    query: {
      origin: deal.origin,
      destination: deal.destination,
      departureDate: isoDaysFromNow(5),
      passengers: '1',
      cabin: 'economy'
    }
  })
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-10">
    <section class="mx-auto max-w-3xl text-center">
      <h1 class="text-3xl font-bold text-slate-100 sm:text-4xl">
        {{ $t('home.title') }} <span class="text-sky-400">{{ $t('home.titleHighlight') }}</span>
      </h1>
      <p class="mt-3 text-slate-400">
        {{ $t('home.subtitle') }}
      </p>
    </section>

    <section class="mt-8">
      <FlightSearchForm @submit="onSearch" />
    </section>

    <section class="mt-12">
      <div class="mb-4 flex items-center gap-2">
        <h2 class="text-xl font-semibold text-slate-100">{{ $t('home.dealsTitle') }}</h2>
        <span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-400">
          {{ $t('home.dealsBadge') }}
        </span>
      </div>

      <div v-if="loadingDeals" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 6" :key="n" class="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60" />
      </div>

      <div v-else-if="deals.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
          <div class="mt-3 flex items-end justify-between">
            <div>
              <div class="text-2xl font-bold text-sky-400">
                {{ formatPrice(deal.offer.totalAmount, deal.offer.currency, locale as string) }}
              </div>
              <div class="text-xs text-slate-500">
                {{ deal.offer.outbound.length > 1 ? $t('home.withStop') : $t('home.direct') }}
              </div>
            </div>
            <span class="rounded-full bg-slate-800 px-2 py-1 text-xs text-slate-300">{{ $t('home.view') }}</span>
          </div>
        </button>
      </div>

      <p v-else class="text-sm text-slate-500">{{ $t('home.noDeals') }}</p>
    </section>
  </div>
</template>
