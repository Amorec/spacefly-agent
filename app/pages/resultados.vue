<script setup lang="ts">
// Claudia 2025-12-05: Página de resultados. Llama al endpoint interno y ordena/filtra en el cliente.

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()

const params = computed<FlightSearchParams>(() => ({
  origin: String(route.query.origin ?? ''),
  destination: String(route.query.destination ?? ''),
  departureDate: String(route.query.departureDate ?? ''),
  returnDate: route.query.returnDate ? String(route.query.returnDate) : undefined,
  passengers: Number(route.query.passengers ?? 1) || 1,
  cabin: (route.query.cabin as CabinClass) || 'economy'
}))

const hasSearch = computed(
  () =>
    /^[A-Za-z]{3}$/.test(params.value.origin) &&
    /^[A-Za-z]{3}$/.test(params.value.destination) &&
    Boolean(params.value.departureDate)
)

const sortBy = ref<'value' | 'price' | 'duration'>('value')
const onlyLastMinute = ref(false)

const { data, pending, error } = await useAsyncData<FlightSearchResult>(
  'flight-search',
  () => $fetch<FlightSearchResult>('/api/flights/search', { method: 'POST', body: params.value }),
  { watch: [params], immediate: hasSearch.value }
)

const offers = computed(() => {
  let list = data.value?.offers ?? []
  if (onlyLastMinute.value) list = list.filter(offer => offer.isLastMinute)
  return [...list].sort((a, b) => {
    if (sortBy.value === 'price') return a.totalAmount - b.totalAmount
    if (sortBy.value === 'duration') return a.totalDurationMinutes - b.totalDurationMinutes
    // "Mejor opción": la nota de valor que calcula el algoritmo.
    return (b.valueScore ?? 0) - (a.valueScore ?? 0)
  })
})

const errorMessage = computed(() => {
  const err = error.value as { data?: { statusMessage?: string }; message?: string } | null
  return err?.data?.statusMessage ?? err?.message ?? t('results.error')
})

function onSearch(next: FlightSearchParams) {
  router.push({
    path: '/resultados',
    query: {
      origin: next.origin,
      destination: next.destination,
      departureDate: next.departureDate,
      ...(next.returnDate ? { returnDate: next.returnDate } : {}),
      passengers: String(next.passengers),
      cabin: next.cabin
    }
  })
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-8">
    <FlightSearchForm
      :initial-origin="params.origin"
      :initial-destination="params.destination"
      :initial-departure-date="params.departureDate"
      :initial-return-date="params.returnDate"
      :initial-passengers="params.passengers"
      :initial-cabin="params.cabin"
      @submit="onSearch"
    />

    <section v-if="!hasSearch" class="mt-10 text-center text-slate-400">
      {{ $t('results.selectPrompt') }}
    </section>

    <template v-else>
      <div class="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-xl font-semibold text-slate-100">
            {{ params.origin }} → {{ params.destination }}
          </h1>
          <p class="text-sm text-slate-400">
            {{ formatDate(params.departureDate, locale) }}
            <span v-if="params.returnDate">
              · {{ $t('results.returnPrefix') }} {{ formatDate(params.returnDate, locale) }}
            </span>
            · {{ $t('results.passengers', { count: params.passengers }) }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 text-sm">
          <label class="flex items-center gap-2 text-slate-300">
            <input v-model="onlyLastMinute" type="checkbox" class="accent-amber-500">
            {{ $t('results.onlyLastMinute') }}
          </label>
          <select
            v-model="sortBy"
            class="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
          >
            <option value="value">{{ $t('results.sortValue') }}</option>
            <option value="price">{{ $t('results.sortPrice') }}</option>
            <option value="duration">{{ $t('results.sortDuration') }}</option>
          </select>
        </div>
      </div>

      <div v-if="pending" class="mt-6 space-y-4">
        <div v-for="n in 4" :key="n" class="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60" />
      </div>

      <div v-else-if="error" class="mt-6 rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-sm text-red-300">
        {{ errorMessage }}
      </div>

      <div
        v-else-if="!offers.length && data?.fallbackUrl"
        class="mt-10 flex flex-col items-center gap-4 text-center text-slate-400"
      >
        <p>{{ $t('results.fallback') }}</p>
        <a
          :href="data.fallbackUrl"
          target="_blank"
          rel="noopener sponsored"
          class="rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          {{ $t('results.fallbackCta') }}
        </a>
        <p class="max-w-xl text-xs text-slate-500">{{ $t('results.partnerNote') }}</p>
      </div>

      <div v-else-if="!offers.length" class="mt-10 text-center text-slate-400">
        {{ $t('results.none') }}
      </div>

      <div v-else class="mt-6 space-y-4">
        <p class="text-xs text-slate-500">
          {{ $t('results.count', { count: offers.length }) }} ·
          {{ $t('results.provider', { provider: data?.provider }) }}
          <span v-if="data?.filteredOut">
            · {{ $t('results.filteredOut', { count: data.filteredOut }) }}
          </span>
        </p>
        <FlightCard
          v-for="(offer, index) in offers"
          :key="offer.id"
          :offer="offer"
          :recommended="sortBy === 'value' && index === 0"
          :passengers="params.passengers"
        />
      </div>
    </template>
  </div>
</template>
