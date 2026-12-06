<script setup lang="ts">
// Claudia 2025-12-05: Entrada de aeropuerto con autocompletado contra /api/airports.

interface Airport {
  code: string
  city: string
  name: string
  country: string
}

const props = defineProps<{
  modelValue: string
  label: string
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const term = ref(props.modelValue ?? '')
const open = ref(false)
const options = ref<Airport[]>([])
// Claudia 2025-12-07: mientras el campo está enfocado el usuario está tecleando;
// no sincronizamos ni borramos su texto para no cortarle al escribir palabras
// largas (p. ej. "Palermo", que antes se quedaba en "rmo").
const focused = ref(false)

// Sincroniza el texto solo cuando el valor llega desde fuera (carga inicial,
// botón ⇄). Nunca pisa lo que el usuario está escribiendo.
watch(
  () => props.modelValue,
  value => {
    if (focused.value) return
    term.value = value || ''
  }
)

async function load(q: string) {
  const { airports } = await $fetch<{ airports: Airport[] }>('/api/airports', {
    query: { q }
  })
  options.value = airports
}

let debounce: ReturnType<typeof setTimeout> | null = null

function scheduleLoad(q: string) {
  if (debounce) clearTimeout(debounce)
  debounce = setTimeout(() => load(q), 150)
}

function onInput() {
  open.value = true
  // Un código IATA de 3 letras vale tal cual; cualquier otro texto se marca como
  // "sin elegir" (cadena vacía) para el formulario, pero sin tocar el texto visible.
  const text = term.value.trim()
  emit('update:modelValue', /^[A-Za-z]{3}$/.test(text) ? text.toUpperCase() : '')
  scheduleLoad(text)
}

function onFocus() {
  focused.value = true
  open.value = true
  scheduleLoad(term.value)
}

function choose(airport: Airport) {
  term.value = `${airport.code} · ${airport.city}`
  emit('update:modelValue', airport.code)
  open.value = false
}

function onBlur() {
  // Cierra el desplegable tras permitir el clic en la opción y deja de editar.
  setTimeout(() => {
    focused.value = false
    open.value = false
    // Si dejaron un código IATA válido, lo mostramos normalizado.
    const text = term.value.trim()
    if (/^[A-Za-z]{3}$/.test(text)) term.value = text.toUpperCase()
  }, 150)
}
</script>

<template>
  <div class="relative">
    <label class="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">
      {{ label }}
    </label>
    <input
      v-model="term"
      type="text"
      :placeholder="placeholder"
      class="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
      @input="onInput"
      @focus="onFocus"
      @blur="onBlur"
    >

    <ul
      v-if="open && options.length"
      class="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-700 bg-slate-900 py-1 shadow-xl"
    >
      <li
        v-for="airport in options"
        :key="airport.code"
        class="cursor-pointer px-3 py-2 text-sm hover:bg-slate-800"
        @mousedown.prevent="choose(airport)"
      >
        <span class="font-semibold text-slate-100">{{ airport.code }}</span>
        <span class="ml-2 text-slate-300">{{ airport.city }}</span>
        <span v-if="airport.country" class="ml-1 text-xs text-slate-500">· {{ airport.country }}</span>
      </li>
    </ul>
  </div>
</template>
