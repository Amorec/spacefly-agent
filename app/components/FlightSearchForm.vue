<script setup lang="ts">
// Claudia 2025-12-05: Formulario de búsqueda de vuelos. Emite los parámetros validados al padre.

type CabinClass = 'economy' | 'premium_economy' | 'business' | 'first'

interface SearchParams {
  origin: string
  destination: string
  departureDate: string
  returnDate?: string
  passengers: number
  cabin: CabinClass
}

const props = withDefaults(
  defineProps<{
    initialOrigin?: string
    initialDestination?: string
    initialDepartureDate?: string
    initialReturnDate?: string
    initialPassengers?: number
    initialCabin?: CabinClass
  }>(),
  {
    initialOrigin: '',
    initialDestination: '',
    initialDepartureDate: '',
    initialReturnDate: '',
    initialPassengers: 1,
    initialCabin: 'economy'
  }
)

const emit = defineEmits<{
  submit: [params: SearchParams]
}>()

const { t } = useI18n()

const origin = ref(props.initialOrigin)
const destination = ref(props.initialDestination)
const departureDate = ref(props.initialDepartureDate || isoDaysFromNow(14))
const returnDate = ref(props.initialReturnDate || '')
const roundTrip = ref(Boolean(props.initialReturnDate))
const passengers = ref(props.initialPassengers)
const cabin = ref<CabinClass>(props.initialCabin)

const minDate = todayIso()
const error = ref('')

const cabinOptions = computed<{ value: CabinClass; label: string }[]>(() => [
  { value: 'economy', label: t('form.cabinEconomy') },
  { value: 'premium_economy', label: t('form.cabinPremium') },
  { value: 'business', label: t('form.cabinBusiness') },
  { value: 'first', label: t('form.cabinFirst') }
])

function swap() {
  const tmp = origin.value
  origin.value = destination.value
  destination.value = tmp
}

function onSubmit() {
  error.value = ''

  if (!/^[A-Za-z]{3}$/.test(origin.value) || !/^[A-Za-z]{3}$/.test(destination.value)) {
    error.value = t('form.errorAirports')
    return
  }
  if (origin.value.toUpperCase() === destination.value.toUpperCase()) {
    error.value = t('form.errorSame')
    return
  }
  if (!departureDate.value) {
    error.value = t('form.errorDeparture')
    return
  }
  if (roundTrip.value && returnDate.value && returnDate.value < departureDate.value) {
    error.value = t('form.errorReturnBefore')
    return
  }

  emit('submit', {
    origin: origin.value.toUpperCase(),
    destination: destination.value.toUpperCase(),
    departureDate: departureDate.value,
    returnDate: roundTrip.value && returnDate.value ? returnDate.value : undefined,
    passengers: passengers.value,
    cabin: cabin.value
  })
}
</script>

<template>
  <form
    class="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-2xl backdrop-blur sm:p-6"
    @submit.prevent="onSubmit"
  >
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div class="relative lg:col-span-4">
        <AirportInput
          v-model="origin"
          :label="$t('form.origin')"
          :placeholder="$t('form.originPlaceholder')"
        />
        <button
          type="button"
          :title="$t('form.swap')"
          class="absolute -bottom-3 left-1/2 z-10 hidden -translate-x-1/2 rounded-full border border-slate-700 bg-slate-800 p-1.5 text-slate-300 transition hover:bg-slate-700 lg:block"
          @click="swap"
        >
          ⇄
        </button>
      </div>

      <div class="lg:col-span-4">
        <AirportInput
          v-model="destination"
          :label="$t('form.destination')"
          :placeholder="$t('form.destinationPlaceholder')"
        />
      </div>

      <div class="lg:col-span-2">
        <label class="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
          {{ $t('form.departure') }}
        </label>
        <input
          v-model="departureDate"
          type="date"
          :min="minDate"
          class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none transition [color-scheme:dark] focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        >
      </div>

      <div class="lg:col-span-2">
        <label class="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
          {{ $t('form.return') }}
        </label>
        <input
          v-model="returnDate"
          type="date"
          :min="departureDate || minDate"
          :disabled="!roundTrip"
          class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none transition [color-scheme:dark] focus:border-sky-500 focus:ring-1 focus:ring-sky-500 disabled:opacity-40"
        >
      </div>

      <div class="lg:col-span-3">
        <label class="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
          {{ $t('form.passengers') }}
        </label>
        <input
          v-model.number="passengers"
          type="number"
          min="1"
          max="9"
          class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        >
      </div>

      <div class="lg:col-span-3">
        <label class="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
          {{ $t('form.cabin') }}
        </label>
        <select
          v-model="cabin"
          class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
        >
          <option v-for="option in cabinOptions" :key="option.value" :value="option.value">
            {{ option.label }}
          </option>
        </select>
      </div>

      <div class="flex items-end gap-3 lg:col-span-3">
        <label class="flex cursor-pointer items-center gap-2 pb-2.5 text-sm text-slate-300">
          <input v-model="roundTrip" type="checkbox" class="accent-sky-500">
          {{ $t('form.roundTrip') }}
        </label>
      </div>

      <div class="flex items-end lg:col-span-3">
        <button
          type="submit"
          class="w-full rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          {{ $t('form.search') }}
        </button>
      </div>
    </div>

    <p v-if="error" class="mt-3 text-sm text-red-400">{{ error }}</p>
  </form>
</template>
