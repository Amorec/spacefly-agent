<script setup lang="ts">
// Claudia 2025-12-06: Página de reserva. Recoge los datos de los pasajeros y crea
// la orden en Duffel. En modo test no se cobra nada (saldo de prueba de Duffel).

const { t, locale } = useI18n()

interface Selection {
  offer: FlightOffer
  passengers: number
}

const selection = useState<Selection | null>('checkoutSelection', () => null)

useHead({ title: `${t('checkout.title')} — Spacefly` })

const submitting = ref(false)
const errorMessage = ref('')
const confirmed = ref<OrderConfirmation | null>(null)

const contactEmail = ref('')
const contactPhone = ref('')
const passengers = ref<OrderPassenger[]>([])

// Un bloque por pasajero, según el número buscado.
const count = Math.min(Math.max(selection.value?.passengers ?? 1, 1), 9)
for (let i = 0; i < count; i++) {
  passengers.value.push({
    title: 'mr',
    givenName: '',
    familyName: '',
    bornOn: '',
    gender: 'm',
    email: '',
    phoneNumber: ''
  })
}

async function confirm() {
  if (!selection.value || submitting.value) return
  submitting.value = true
  errorMessage.value = ''
  try {
    confirmed.value = await $fetch<OrderConfirmation>('/api/orders/create', {
      method: 'POST',
      body: {
        offerId: selection.value.offer.id,
        passengers: passengers.value.map(passenger => ({
          ...passenger,
          email: contactEmail.value,
          phoneNumber: contactPhone.value
        })),
        // Ruta y fechas para mostrar luego en "Mis reservas".
        origin: selection.value.offer.outbound[0]?.origin,
        destination:
          selection.value.offer.outbound[selection.value.offer.outbound.length - 1]?.destination,
        departureDate: selection.value.offer.outbound[0]?.departureAt.slice(0, 10),
        ...(selection.value.offer.inbound
          ? { returnDate: selection.value.offer.inbound[0]?.departureAt.slice(0, 10) }
          : {})
      }
    })
  } catch (error) {
    const err = error as { data?: { statusMessage?: string } }
    errorMessage.value = err?.data?.statusMessage ?? t('checkout.error')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-10">
    <!-- Reserva confirmada -->
    <div
      v-if="confirmed"
      class="rounded-2xl border border-sky-500/40 bg-slate-900/70 p-6 text-center"
    >
      <h1 class="text-2xl font-bold text-slate-100">{{ $t('checkout.success') }}</h1>
      <p class="mt-4 text-slate-300">
        {{ $t('checkout.reference') }}:
        <span class="font-mono text-lg font-semibold text-sky-400">{{ confirmed.bookingReference }}</span>
      </p>
      <p class="mt-1 text-sm text-slate-400">
        {{ formatPrice(confirmed.totalAmount, confirmed.currency, locale) }} ·
        {{ $t('results.passengers', { count: confirmed.passengerCount }) }}
      </p>
      <NuxtLink
        to="/"
        class="mt-6 inline-block rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
      >
        {{ $t('checkout.backHome') }}
      </NuxtLink>
    </div>

    <!-- No hay oferta seleccionada -->
    <div v-else-if="!selection" class="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center">
      <p class="text-slate-300">{{ $t('checkout.missing') }}</p>
      <NuxtLink
        to="/resultados"
        class="mt-4 inline-block rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
      >
        {{ $t('checkout.backToSearch') }}
      </NuxtLink>
    </div>

    <!-- Formulario de reserva -->
    <div v-else>
      <h1 class="text-2xl font-bold text-slate-100">{{ $t('checkout.title') }}</h1>

      <!-- Resumen de la oferta -->
      <div class="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div class="flex items-center justify-between">
          <div>
            <div class="text-lg font-semibold text-slate-100">
              {{ selection.offer.outbound[0]?.origin }} → {{ selection.offer.outbound[selection.offer.outbound.length - 1]?.destination }}
            </div>
            <div class="text-sm text-slate-400">
              {{ formatDate(selection.offer.outbound[0]?.departureAt.slice(0, 10) ?? '', locale) }}
              <span v-if="selection.offer.inbound">
                · {{ $t('results.returnPrefix') }}
                {{ formatDate(selection.offer.inbound[0]?.departureAt.slice(0, 10) ?? '', locale) }}
              </span>
            </div>
          </div>
          <div class="text-right">
            <div class="text-2xl font-bold text-sky-400">
              {{ formatPrice(selection.offer.totalAmount, selection.offer.currency, locale) }}
            </div>
            <div class="text-xs text-slate-500">
              {{ $t('card.perPassenger', { price: formatPrice(selection.offer.pricePerPassenger, selection.offer.currency, locale) }) }}
            </div>
          </div>
        </div>
      </div>

      <!-- Pasajeros -->
      <div v-for="(passenger, index) in passengers" :key="index" class="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <h2 class="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
          {{ $t('checkout.passenger', { n: index + 1 }) }}
        </h2>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-xs text-slate-400">{{ $t('checkout.titleField') }}</span>
            <select
              v-model="passenger.title"
              class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
            >
              <option value="mr">{{ $t('checkout.titleMr') }}</option>
              <option value="ms">{{ $t('checkout.titleMs') }}</option>
            </select>
          </label>
          <label class="block">
            <span class="mb-1 block text-xs text-slate-400">{{ $t('checkout.firstName') }}</span>
            <input
              v-model="passenger.givenName"
              type="text"
              autocomplete="given-name"
              class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
            >
          </label>
          <label class="block">
            <span class="mb-1 block text-xs text-slate-400">{{ $t('checkout.lastName') }}</span>
            <input
              v-model="passenger.familyName"
              type="text"
              autocomplete="family-name"
              class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
            >
          </label>
          <label class="block">
            <span class="mb-1 block text-xs text-slate-400">{{ $t('checkout.birthDate') }}</span>
            <input
              v-model="passenger.bornOn"
              type="date"
              class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
            >
          </label>
          <label class="block">
            <span class="mb-1 block text-xs text-slate-400">{{ $t('checkout.gender') }}</span>
            <select
              v-model="passenger.gender"
              class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
            >
              <option value="m">{{ $t('checkout.male') }}</option>
              <option value="f">{{ $t('checkout.female') }}</option>
            </select>
          </label>
        </div>
      </div>

      <!-- Contacto -->
      <div class="mt-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-xs text-slate-400">{{ $t('checkout.email') }}</span>
            <input
              v-model="contactEmail"
              type="email"
              autocomplete="email"
              class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
            >
          </label>
          <label class="block">
            <span class="mb-1 block text-xs text-slate-400">{{ $t('checkout.phone') }}</span>
            <input
              v-model="contactPhone"
              type="tel"
              autocomplete="tel"
              placeholder="+31 6 12345678"
              class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
            >
          </label>
        </div>
      </div>

      <p class="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-300">
        {{ $t('checkout.testNote') }}
      </p>

      <p v-if="errorMessage" class="mt-4 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-2 text-sm text-red-300">
        {{ errorMessage }}
      </p>

      <button
        type="button"
        :disabled="submitting"
        class="mt-6 w-full rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
        @click="confirm"
      >
        {{ submitting ? $t('agent.searching') : $t('checkout.confirm') }}
      </button>
    </div>
  </div>
</template>
