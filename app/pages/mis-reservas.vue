<script setup lang="ts">
// Claudia 2025-12-07: Página "Mis reservas". Recupera una reserva hecha en
// Spacefly (proveedor Duffel) a partir del correo y la referencia de reserva.

const { t, locale } = useI18n()

useHead({ title: `${t('bookings.title')} — Spacefly` })

const email = ref('')
const reference = ref('')
const loading = ref(false)
const errorMessage = ref('')
const reservation = ref<StoredReservation | null>(null)

async function search() {
  if (loading.value) return
  loading.value = true
  errorMessage.value = ''
  reservation.value = null
  try {
    reservation.value = await $fetch<StoredReservation>('/api/orders/lookup', {
      method: 'POST',
      body: { email: email.value, reference: reference.value }
    })
  } catch (error) {
    const err = error as { data?: { statusMessage?: string } }
    errorMessage.value = err?.data?.statusMessage ?? t('bookings.error')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-xl px-4 py-10">
    <h1 class="text-2xl font-bold text-slate-100">{{ $t('bookings.title') }}</h1>
    <p class="mt-2 text-sm text-slate-400">{{ $t('bookings.subtitle') }}</p>

    <form class="mt-6 space-y-4" @submit.prevent="search">
      <label class="block">
        <span class="mb-1 block text-xs text-slate-400">{{ $t('bookings.email') }}</span>
        <input
          v-model="email"
          type="email"
          autocomplete="email"
          required
          class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
        >
      </label>
      <label class="block">
        <span class="mb-1 block text-xs text-slate-400">{{ $t('bookings.reference') }}</span>
        <input
          v-model="reference"
          type="text"
          required
          class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-slate-100 outline-none focus:border-sky-500"
        >
      </label>
      <button
        type="submit"
        :disabled="loading"
        class="w-full rounded-xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
      >
        {{ loading ? $t('bookings.searching') : $t('bookings.search') }}
      </button>
    </form>

    <p
      v-if="errorMessage"
      class="mt-4 rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-2 text-sm text-red-300"
    >
      {{ errorMessage }}
    </p>

    <!-- Reserva encontrada -->
    <div
      v-if="reservation"
      class="mt-6 rounded-2xl border border-sky-500/40 bg-slate-900/70 p-6"
    >
      <h2 class="text-lg font-semibold text-slate-100">{{ $t('bookings.resultTitle') }}</h2>

      <dl class="mt-4 space-y-2 text-sm">
        <div class="flex items-center justify-between">
          <dt class="text-slate-400">{{ $t('bookings.reference') }}</dt>
          <dd class="font-mono font-semibold text-sky-400">{{ reservation.bookingReference }}</dd>
        </div>
        <div v-if="reservation.origin && reservation.destination" class="flex items-center justify-between">
          <dt class="text-slate-400">{{ $t('bookings.route') }}</dt>
          <dd class="text-slate-100">{{ reservation.origin }} → {{ reservation.destination }}</dd>
        </div>
        <div v-if="reservation.departureDate" class="flex items-center justify-between">
          <dt class="text-slate-400">{{ $t('bookings.departure') }}</dt>
          <dd class="text-slate-100">{{ formatDate(reservation.departureDate, locale) }}</dd>
        </div>
        <div v-if="reservation.returnDate" class="flex items-center justify-between">
          <dt class="text-slate-400">{{ $t('bookings.return') }}</dt>
          <dd class="text-slate-100">{{ formatDate(reservation.returnDate, locale) }}</dd>
        </div>
        <div class="flex items-center justify-between">
          <dt class="text-slate-400">{{ $t('bookings.passengers') }}</dt>
          <dd class="text-slate-100">{{ reservation.passengerCount }}</dd>
        </div>
        <div class="flex items-center justify-between">
          <dt class="text-slate-400">{{ $t('bookings.amount') }}</dt>
          <dd class="text-slate-100">{{ formatPrice(reservation.totalAmount, reservation.currency, locale) }}</dd>
        </div>
        <div class="flex items-center justify-between">
          <dt class="text-slate-400">{{ $t('bookings.createdAt') }}</dt>
          <dd class="text-slate-400">{{ reservation.createdAt.slice(0, 10) }}</dd>
        </div>
      </dl>
    </div>
  </div>
</template>
