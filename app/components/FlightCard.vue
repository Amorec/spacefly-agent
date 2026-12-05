<script setup lang="ts">
// Claudia 2025-12-05: Tarjeta de una oferta de vuelo.

const props = defineProps<{ offer: FlightOffer; recommended?: boolean; passengers?: number }>()

const { t, locale } = useI18n()
const router = useRouter()

// Guarda la oferta elegida para la página de reserva (sobrevive a la navegación).
const selection = useState<{ offer: FlightOffer; passengers: number } | null>(
  'checkoutSelection',
  () => null
)

function viewOffer() {
  selection.value = { offer: props.offer, passengers: props.passengers ?? 1 }
  router.push('/reserva')
}

const carriers = computed(() => {
  const names = new Set<string>()
  for (const segment of [...props.offer.outbound, ...(props.offer.inbound ?? [])]) {
    names.add(segment.carrierName)
  }
  return [...names].join(', ')
})

const stopsLabel = computed(() => {
  const stops = props.offer.stops
  if (stops === 0) return t('card.direct')
  if (stops === 1) return t('card.oneStop')
  return t('card.stops', { count: stops })
})

const legs = computed(() =>
  props.offer.inbound ? [props.offer.outbound, props.offer.inbound] : [props.offer.outbound]
)

function legTitle(index: number): string {
  if (!props.offer.inbound) return t('card.single')
  return index === 0 ? t('card.outbound') : t('card.inbound')
}
</script>

<template>
  <article
    class="rounded-2xl border bg-slate-900/60 p-4 transition sm:p-5"
    :class="recommended ? 'border-sky-500/70 ring-1 ring-sky-500/30' : 'border-slate-800 hover:border-sky-600/60'"
  >
    <div class="flex flex-col gap-4 sm:flex-row sm:items-stretch sm:justify-between">
      <div class="flex-1 space-y-3">
        <div class="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span
            v-if="recommended"
            class="rounded-full bg-sky-500/20 px-2 py-0.5 font-semibold text-sky-300"
          >
            ★ {{ $t('card.recommended') }}
          </span>
          <span class="font-medium text-slate-300">{{ carriers }}</span>
          <span class="text-slate-600">•</span>
          <span>{{ stopsLabel }}</span>
          <span class="text-slate-600">•</span>
          <span>{{ formatDuration(offer.totalDurationMinutes) }}</span>
          <span
            v-if="offer.isLastMinute"
            class="rounded-full bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-400"
          >
            {{ $t('card.lastMinute') }}
          </span>
        </div>

        <div
          v-for="(leg, index) in legs"
          :key="index"
          class="flex items-center gap-3 rounded-lg bg-slate-950/40 px-3 py-2"
        >
          <span class="w-14 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            {{ legTitle(index) }}
          </span>
          <div class="flex flex-1 items-center gap-3">
            <div class="text-center">
              <div class="text-base font-semibold text-slate-100">{{ formatTime(leg[0]!.departureAt, locale) }}</div>
              <div class="text-xs text-slate-400">{{ leg[0]!.origin }}</div>
            </div>
            <div class="flex flex-1 flex-col items-center px-2">
              <span class="text-[10px] text-slate-500">
                {{ leg.length > 1 ? $t('card.stops', { count: leg.length - 1 }) : $t('card.direct') }}
              </span>
              <span class="my-0.5 h-px w-full bg-slate-700" />
              <span class="text-[10px] text-slate-500">{{ formatDuration(leg.reduce((s, seg) => s + seg.durationMinutes, 0)) }}</span>
            </div>
            <div class="text-center">
              <div class="text-base font-semibold text-slate-100">
                {{ formatTime(leg[leg.length - 1]!.arrivalAt, locale) }}
              </div>
              <div class="text-xs text-slate-400">{{ leg[leg.length - 1]!.destination }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex shrink-0 flex-row items-center justify-between gap-2 border-t border-slate-800 pt-4 sm:w-40 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
        <div class="text-right">
          <div class="text-2xl font-bold text-sky-400">{{ formatPrice(offer.totalAmount, offer.currency, locale) }}</div>
          <div class="text-xs text-slate-500">
            {{ $t('card.perPassenger', { price: formatPrice(offer.pricePerPassenger, offer.currency, locale) }) }}
          </div>
          <div v-if="offer.seatsLeft" class="mt-1 text-xs font-medium text-red-400">
            {{ $t('card.seatsAvailable', { count: offer.seatsLeft }) }}
          </div>
        </div>
        <button
          class="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          @click="viewOffer"
        >
          {{ $t('card.viewOffer') }}
        </button>
      </div>
    </div>
  </article>
</template>
