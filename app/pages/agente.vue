<script setup lang="ts">
// Claudia 2025-12-05: Página del agente conversacional.
// Chat sencillo con botones grandes: el agente entiende la petición y busca vuelos reales.

const { t, tm, locale } = useI18n()
const router = useRouter()

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  suggestions?: AgentSuggestion[]
  result?: FlightSearchResult
  params?: FlightSearchParams
  hotDeals?: HotDeal[]
  payment?: PaymentPreparation
}

const messages = ref<ChatMessage[]>([])
const slots = ref<AgentSlots>({})
const input = ref('')
const loading = ref(false)
const scrollEl = ref<HTMLElement | null>(null)

const examples = computed(() => {
  const list = tm('agent.examples')
  return Array.isArray(list) ? (list as unknown as string[]) : []
})

function scrollToBottom() {
  nextTick(() => {
    if (scrollEl.value) scrollEl.value.scrollTop = scrollEl.value.scrollHeight
  })
}

function reset() {
  messages.value = [
    {
      role: 'assistant',
      content: t('agent.intro'),
      suggestions: examples.value.map(text => ({ label: text, value: text }))
    }
  ]
  slots.value = {}
  input.value = ''
  scrollToBottom()
}

onMounted(reset)

async function send(text: string) {
  const message = text.trim()
  if (!message || loading.value) return

  messages.value.push({ role: 'user', content: message })
  input.value = ''
  loading.value = true
  scrollToBottom()

  try {
    const history = messages.value
      .slice(0, -1)
      .map(m => ({ role: m.role, content: m.content }))

    const response = await $fetch<AgentResponse>('/api/agent/chat', {
      method: 'POST',
      body: {
        message,
        locale: locale.value,
        slots: slots.value,
        history: history.slice(-10)
      }
    })

    slots.value = response.slots
    messages.value.push({
      role: 'assistant',
      content: response.reply,
      suggestions: response.suggestions,
      result: response.result ?? undefined,
      params: response.searchParams ?? undefined,
      hotDeals: response.hotDeals ?? undefined,
      payment: response.payment ?? undefined
    })
  } catch {
    messages.value.push({ role: 'assistant', content: t('agent.error') })
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

function goToResults(params: FlightSearchParams) {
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
</script>

<template>
  <div class="mx-auto flex h-[calc(100vh-9rem)] max-w-3xl flex-col px-4 py-6">
    <div class="mb-4 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <img
          src="/aria-avatar.png"
          alt="Aria"
          class="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-sky-500/40"
        >
        <h1 class="text-xl font-semibold text-slate-100">{{ $t('agent.title') }}</h1>
      </div>
      <button
        type="button"
        class="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 transition hover:bg-slate-800"
        @click="reset"
      >
        {{ $t('agent.reset') }}
      </button>
    </div>

    <div ref="scrollEl" class="flex-1 space-y-4 overflow-y-auto pr-1">
      <div
        v-for="(message, index) in messages"
        :key="index"
        class="flex flex-col gap-3"
        :class="message.role === 'user' ? 'items-end' : 'items-start'"
      >
        <div
          class="flex w-full items-start gap-2"
          :class="message.role === 'user' ? 'justify-end' : 'justify-start'"
        >
          <img
            v-if="message.role === 'assistant'"
            src="/aria-avatar.png"
            alt="Aria"
            class="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-sky-500/30"
          >
          <div
            class="max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm"
            :class="
              message.role === 'user'
                ? 'rounded-br-sm bg-sky-500 font-medium text-slate-950'
                : 'rounded-bl-sm border border-slate-800 bg-slate-900/70 text-slate-100'
            "
          >
            {{ message.content }}
          </div>
        </div>

        <!-- Botones grandes de respuesta rápida -->
        <div
          v-if="message.suggestions && message.suggestions.length"
          class="flex w-full flex-wrap gap-2"
        >
          <button
            v-for="(suggestion, sIndex) in message.suggestions"
            :key="sIndex"
            type="button"
            class="rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3 text-sm font-medium text-slate-100 transition hover:border-sky-500 hover:bg-slate-800"
            @click="send(suggestion.value)"
          >
            {{ suggestion.label }}
          </button>
        </div>

        <!-- Resultados reales del algoritmo -->
        <template v-if="message.result && message.result.offers.length">
          <div class="w-full space-y-3">
            <FlightCard
              v-for="(offer, offerIndex) in message.result.offers.slice(0, 3)"
              :key="offer.id"
              :offer="offer"
              :recommended="offerIndex === 0"
              :passengers="message.params?.passengers ?? 1"
            />
          </div>
          <button
            v-if="message.params"
            type="button"
            class="w-full rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            @click="goToResults(message.params)"
          >
            {{ $t('agent.viewResults', { count: message.result.count }) }}
          </button>
        </template>

        <!-- Respaldo: sin ofertas propias, enlace de búsqueda al socio -->
        <div
          v-if="message.result && !message.result.offers.length && message.result.fallbackUrl"
          class="w-full rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-sm"
        >
          <p class="text-slate-300">{{ $t('results.fallback') }}</p>
          <a
            :href="message.result.fallbackUrl"
            target="_blank"
            rel="noopener sponsored"
            class="mt-3 inline-block rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            {{ $t('results.fallbackCta') }}
          </a>
          <p class="mt-2 text-xs text-slate-500">{{ $t('results.partnerNote') }}</p>
        </div>

        <!-- Ofertas del radar instantáneo (get_hot_deals) -->
        <template v-if="message.hotDeals && message.hotDeals.length">
          <div class="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span class="rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-300">
              {{ $t('home.dealsBadge') }}
            </span>
            <span class="text-slate-400">{{ $t('home.dealsTitle') }}</span>
          </div>
          <div class="w-full space-y-3">
            <FlightCard
              v-for="(deal, dealIndex) in message.hotDeals.slice(0, 3)"
              :key="deal.offer.id"
              :offer="deal.offer"
              :recommended="dealIndex === 0"
              :passengers="1"
            />
          </div>
        </template>

        <!-- Pago preparado (prepare_duffel_payment): lo confirma el usuario, no la IA -->
        <div
          v-if="message.payment"
          class="w-full rounded-xl border border-sky-500/40 bg-slate-900/70 px-4 py-3 text-sm"
        >
          <div class="font-semibold text-slate-100">
            {{ message.payment.amount }} {{ message.payment.currency }}
          </div>
          <div class="font-mono text-xs text-slate-400">
            {{ message.payment.status }} · {{ message.payment.paymentIntentId }}
          </div>
        </div>
      </div>

      <div
        v-if="loading"
        class="flex w-full items-start gap-2"
      >
        <img
          src="/aria-avatar.png"
          alt="Aria"
          class="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-sky-500/30"
        >
        <div
          class="w-fit rounded-2xl rounded-bl-sm border border-slate-800 bg-slate-900/70 px-4 py-3 text-sm text-slate-400"
        >
          {{ $t('agent.searching') }}
        </div>
      </div>
    </div>

    <form class="mt-4 flex items-end gap-2" @submit.prevent="send(input)">
      <textarea
        v-model="input"
        rows="1"
        :placeholder="$t('agent.inputPlaceholder')"
        class="max-h-32 flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-100 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        @keydown.enter.exact.prevent="send(input)"
      />
      <button
        type="submit"
        :disabled="loading"
        class="rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
      >
        {{ $t('agent.send') }}
      </button>
    </form>
  </div>
</template>
