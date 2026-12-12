// Claudia 2025-12-05: Motor de reglas del agente (coste 0, determinista, multilingüe).
//
// Extrae de la frase del usuario: origen, destino, fecha, pasajeros y clase.
// Va acumulando datos entre turnos (los "slots") y pregunta solo lo que falta.
// Es el motor de respaldo: siempre disponible, sin API key ni coste.

import type { AgentContext, AgentEngine, AgentInterpretation } from './types'
import type { AgentField, AgentSlots, AgentSuggestion } from '#shared/types/agent'
import { translate } from './i18n'
import { detectOfferId, wantsHotDeals, wantsStays } from '../agentTools'
import { isDuffelEnabled } from '../providers'

// --- Utilidades de texto ---------------------------------------------------

function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function isoDaysFromNow(days: number): string {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function firstOfMonth(month: number): string {
  const now = new Date()
  const year = now.getUTCFullYear()
  const thisMonth = now.getUTCMonth() + 1
  const y = month > thisMonth ? year : year + 1
  return `${y}-${String(month).padStart(2, '0')}-01`
}

function formatDateForLocale(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC'
    }).format(new Date(`${iso}T00:00:00Z`))
  } catch {
    return iso
  }
}

/** Suma días a una fecha AAAA-MM-DD (para la salida del hotel). */
function shiftIso(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Nº de noches indicado por el usuario ("3 noches"), en cualquier idioma soportado. */
function findNights(norm: string): number | undefined {
  const words =
    'noches?|noches?|nights?|nachten?|nuits?|notti|noites?|natter|yot?|ноч\\w*|gece|nuits?'
  const match = norm.match(new RegExp(`(\\d+)\\s*(?:${words})`))
  if (!match) return undefined
  return Math.min(Math.max(Number(match[1]), 1), 30)
}

// --- Detección de ciudades -------------------------------------------------

// Alias en otros idiomas -> código IATA (los nombres en español ya están en el catálogo).
const CITY_ALIASES: Record<string, string> = {
  london: 'LHR', lisbon: 'LIS', rome: 'FCO', milan: 'MXP', munich: 'MUC', frankfurt: 'FRA',
  vienna: 'VIE', prague: 'PRG', warsaw: 'WAW', athens: 'ATH', istanbul: 'IST',
  copenhagen: 'CPH', stockholm: 'ARN', oslo: 'OSL', zurich: 'ZRH', brussels: 'BRU',
  'new york': 'JFK', 'mexico city': 'MEX', 'sao paulo': 'GRU', 'buenos aires': 'EZE',
  cairo: 'CAI', tokyo: 'NRT', sydney: 'SYD', bangkok: 'BKK', singapore: 'SIN',
  dubai: 'DXB', doha: 'DOH', marrakech: 'RAK', casablanca: 'CMN', cancun: 'CUN',
  amsterdam: 'AMS', rotterdam: 'RTM', nice: 'NCE', venice: 'VCE', berlin: 'BER',
  malaga: 'AGP', seville: 'SVQ', bilbao: 'BIO', valencia: 'VLC', palma: 'PMI', mallorca: 'PMI'
}

const CITY_KEYWORDS: { kw: string; code: string }[] = (() => {
  const list: { kw: string; code: string }[] = []
  for (const airport of AIRPORTS) {
    list.push({ kw: normalize(airport.city), code: airport.code })
  }
  for (const [alias, code] of Object.entries(CITY_ALIASES)) {
    list.push({ kw: normalize(alias), code })
  }
  return list
})()

// Preposiciones que indican el papel de cada ciudad (multilingüe).
const ORIGIN_MARKERS = new Set([
  'desde', 'from', 'von', 'depuis', 'van', 'fra', 'da', 'de', 'di', 'del', 'dela', 'uit',
  'od', 'iz', 'ot', 'z', 'від', 'з', 'из', 'от', 'απο', 'από', 'saliendo', 'partiendo', 'ab'
])
const DEST_MARKERS = new Set([
  'a', 'al', 'to', 'hacia', 'para', 'nach', 'vers', 'pour', 'naar', 'till', 'na', 'do', 'k',
  'alla', 'ao', 'pentru', 'στη', 'σε', 'για', 'в', 'до', 'для', 'için', 'icin'
])

interface CityHit {
  index: number
  code: string
  role?: 'origin' | 'destination'
}

/** Mira las 1-2 palabras anteriores a la ciudad para deducir su papel. */
function roleFor(norm: string, startIndex: number): 'origin' | 'destination' | undefined {
  const before = norm.slice(0, startIndex).trim()
  if (!before) return undefined
  const previous = before.split(' ').slice(-2)
  if (previous.some(word => ORIGIN_MARKERS.has(word))) return 'origin'
  if (previous.some(word => DEST_MARKERS.has(word))) return 'destination'
  return undefined
}

/** Devuelve las ciudades mencionadas, con su papel, en orden de aparición. */
function findCityHits(message: string): CityHit[] {
  const norm = normalize(message)
  const hits: CityHit[] = []

  // Códigos IATA explícitos (solo en mayúsculas, para no confundir "sin" con SIN).
  for (const match of message.matchAll(/\b[A-Z]{3}\b/g)) {
    const code = match[0]
    if (AIRPORTS.some(a => a.code === code)) {
      const index = norm.indexOf(code.toLowerCase())
      if (index >= 0) hits.push({ index, code })
    }
  }

  // Nombres de ciudad o alias por coincidencia exacta (cubre nombres compuestos).
  for (const { kw, code } of CITY_KEYWORDS) {
    const index = norm.indexOf(kw)
    if (index >= 0) hits.push({ index, code, role: roleFor(norm, index) })
  }

  // Coincidencia por prefijo de palabra (cubre variantes entre idiomas: Barcelone -> Barcelona).
  let position = 0
  for (const word of norm.split(' ')) {
    if (word.length >= 4) {
      for (const { kw, code } of CITY_KEYWORDS) {
        if (kw.length >= 4 && !kw.includes(' ') && word.startsWith(kw.slice(0, 5))) {
          hits.push({ index: position, code, role: roleFor(norm, position) })
          break
        }
      }
    }
    position += word.length + 1
  }

  hits.sort((a, b) => a.index - b.index)
  const seen = new Set<string>()
  const ordered: CityHit[] = []
  for (const hit of hits) {
    if (seen.has(hit.code)) continue
    seen.add(hit.code)
    ordered.push(hit)
  }
  return ordered
}

/**
 * Detección determinista de la ruta (origen/destino) a partir del texto.
 * Solo devuelve una ciudad cuando el usuario marca su papel con preposición
 * ("de X", "a Y"), para no adjudicar a ciegas una ciudad suelta.
 * La usa también el motor LLM como red de seguridad: si el modelo confunde
 * una ciudad parecida (p. ej. Palermo -> Palma/PMI), aquí se corrige con lo
 * que escribió realmente el usuario.
 */
export function detectRouteFromMessage(message: string): { origin?: string; destination?: string } {
  const hits = findCityHits(message).filter(hit => hit.role)
  return {
    origin: hits.find(hit => hit.role === 'origin')?.code,
    destination: hits.find(hit => hit.role === 'destination')?.code
  }
}

// --- Detección de fecha ----------------------------------------------------

const MONTHS: Record<string, number> = {
  // es
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
  // en
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  // fr
  janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
  // de
  januar: 1, februar: 2, marz: 3, juni: 6, juli: 7, oktober: 10, dezember: 12,
  // it
  gennaio: 1, febbraio: 2, aprile: 4, maggio: 5, giugno: 6, luglio: 7, settembre: 9, ottobre: 10, dicembre: 12,
  // pt
  janeiro: 1, fevereiro: 2, marco: 3, maio: 5, junho: 6, julho: 7, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
  // nl
  januari: 1, februari: 2, maart: 3, mei: 5, augustus: 8,
  // ca
  gener: 1, febrer: 2, marc: 3, maig: 5, juny: 6, juliol: 7, agost: 8, setembre: 9, desembre: 12,
  // ro
  ianuarie: 1, februarie: 2, martie: 3, aprilie: 4, iunie: 6, iulie: 7, septembrie: 9, octombrie: 10, noiembrie: 11,
  // sv / da / nb
  marts: 3,
  // fi
  tammikuu: 1, helmikuu: 2, maaliskuu: 3, huhtikuu: 4, toukokuu: 5, kesakuu: 6, heinakuu: 7, elokuu: 8, syyskuu: 9, lokakuu: 10, marraskuu: 11, joulukuu: 12,
  // pl
  styczen: 1, luty: 2, marzec: 3, kwiecien: 4, czerwiec: 6, lipiec: 7, sierpien: 8, wrzesien: 9, pazdziernik: 10, listopad: 11, grudzien: 12,
  // cs
  leden: 1, unor: 2, brezen: 3, duben: 4, kveten: 5, cerven: 6, cervenec: 7, srpen: 8, zari: 9, rijen: 10, prosinec: 12,
  // tr
  ocak: 1, subat: 2, mart: 3, nisan: 4, mayis: 5, haziran: 6, temmuz: 7, agustos: 8, eylul: 9, ekim: 10, kasim: 11, aralik: 12,
  // el
  ιανουαριος: 1, φεβρουαριος: 2, μαρτιος: 3, απριλιος: 4, μαιος: 5, ιουνιος: 6, ιουλιος: 7, αυγουστος: 8, σεπτεμβριος: 9, οκτωβριος: 10, νοεμβριος: 11, δεκεμβριος: 12,
  // ru
  январь: 1, февраль: 2, март: 3, апрель: 4, май: 5, июнь: 6, июль: 7, август: 8, сентябрь: 9, октябрь: 10, ноябрь: 11, декабрь: 12
}

const MONTH_LOOKUP: Record<string, number> = Object.fromEntries(
  Object.entries(MONTHS).map(([word, month]) => [normalize(word), month])
)

const TODAY_WORDS = ['hoy', 'today', 'heute', 'aujourdhui', 'oggi', 'hoje', 'vandaag', 'idag', 'i dag', 'tana', 'dnes', 'σημερα', 'сегодня', 'bugun', 'avui', 'azi']
const TOMORROW_WORDS = ['manana', 'tomorrow', 'morgen', 'demain', 'domani', 'amanha', 'imorgon', 'i morgon', 'huomenna', 'jutro', 'zitra', 'αυριο', 'завтра', 'yarin', 'dema', 'maine']
const WEEK_PHRASES = ['semana que viene', 'proxima semana', 'next week', 'nachste woche', 'semaine prochaine', 'prossima settimana', 'proxima semana', 'volgende week', 'nasta vecka', 'nastra vecka', 'ensi viikko', 'gelecek hafta', 'setmana vinent']

function containsAny(text: string, words: string[]): boolean {
  return words.some(word => text.includes(normalize(word)))
}

function findDate(message: string, locale: string): string | undefined {
  const norm = normalize(message)

  // Fecha ISO escrita por el usuario (2027-01-15).
  const iso = norm.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`

  // "en N días/semanas", "dentro de N días", "in N days"...
  const days = norm.match(/(\d+)\s*(dias?|días?|days?|tage?n?|jours?|giorni?|dagen?|dagar?|dager?|dni|dny|ημερες|дней|gun)/)
  if (days) return isoDaysFromNow(Number(days[1]))
  const weeks = norm.match(/(\d+)\s*(semanas?|weeks?|wochen?|semaines?|settimane?|weken?|veckor?|uker?|viikkoa?|tygodni|tydny|εβδομαδες|недел\w*|hafta|setmanes?)/)
  if (weeks) return isoDaysFromNow(Number(weeks[1]) * 7)

  if (containsAny(norm, TOMORROW_WORDS)) return isoDaysFromNow(1)
  if (containsAny(norm, TODAY_WORDS)) return isoDaysFromNow(0)
  if (containsAny(norm, WEEK_PHRASES)) return isoDaysFromNow(7)

  // Nombre de mes en cualquier idioma soportado.
  for (const [word, month] of Object.entries(MONTH_LOOKUP)) {
    if (word.length >= 3 && norm.includes(word)) return firstOfMonth(month)
  }

  return undefined
}

// --- Pasajeros y clase -----------------------------------------------------

function findPassengers(norm: string): number | undefined {
  const words =
    'pasajeros?|personas?|adultos?|passengers?|persons?|people|erwachsene|passagers?|persone|pessoas|personen|osobe|osob|пассажир\\w*|yolcu|viatgers?|persoane?'
  const withWord = norm.match(new RegExp(`(\\d+)\\s*(?:${words})`))
  const withPrep = norm.match(/\b(?:para|for|pour|fur|per|pela|pentru|za)\s+(\d+)/)
  const value = withWord?.[1] ?? withPrep?.[1]
  if (!value) return undefined
  return Math.min(Math.max(Number(value), 1), 9)
}

function findCabin(norm: string): AgentSlots['cabin'] | undefined {
  if (/(primera|first|premiere|erste|prima|πρωτη|перв\w*|birinci|pierwsza|primo)/.test(norm)) return 'first'
  if (/(business|ejecutiva|geschaeft|affari|negocios|бизнес|is sinifi)/.test(norm)) return 'business'
  if (/premium/.test(norm)) return 'premium_economy'
  if (/(turista|economy|economique|economica|economy|economia|econom|podrozn|эконом)/.test(norm)) return 'economy'
  return undefined
}

// --- Sugerencias -----------------------------------------------------------

const POPULAR_CODES = ['MAD', 'BCN', 'AMS', 'LHR', 'CDG', 'FCO', 'LIS', 'JFK', 'DXB', 'MEX']

function citySuggestions(exclude: string[] = []): AgentSuggestion[] {
  return POPULAR_CODES
    .filter(code => !exclude.includes(code))
    .slice(0, 6)
    .map(code => {
      const airport = AIRPORTS.find(a => a.code === code)
      return { label: airport ? airport.city : code, value: code }
    })
}

function dateSuggestions(locale: string): AgentSuggestion[] {
  const nextMonth = new Date()
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1)
  return [
    { label: translate(locale, 'agent.dateTomorrow'), value: isoDaysFromNow(1) },
    { label: translate(locale, 'agent.dateWeek'), value: isoDaysFromNow(7) },
    { label: translate(locale, 'agent.dateTwoWeeks'), value: isoDaysFromNow(14) },
    {
      label: translate(locale, 'agent.dateNextMonth'),
      value: `${nextMonth.getUTCFullYear()}-${String(nextMonth.getUTCMonth() + 1).padStart(2, '0')}-01`
    }
  ]
}

// --- Motor -----------------------------------------------------------------

function cityName(code: string): string {
  return AIRPORTS.find(a => a.code === code)?.city ?? code
}

export const rulesEngine: AgentEngine = {
  name: 'rules',

  async interpret(ctx: AgentContext): Promise<AgentInterpretation> {
    // Pago: el usuario pega un offer_id real. La IA nunca confirma la orden.
    // Solo si Duffel está activo (con el respaldo afiliado no hay offer_id).
    const offerId = detectOfferId(ctx.message)
    if (offerId && isDuffelEnabled()) {
      return {
        reply: '',
        slots: { ...ctx.slots },
        missing: [],
        ready: false,
        suggestions: [],
        tool: 'prepare_duffel_payment',
        offerId
      }
    }

    // Alojamiento: si el usuario pide hotel, recogemos ciudad y fechas de la estancia.
    if (wantsStays(ctx.message)) {
      const staySlots: AgentSlots = { ...ctx.slots }

      if (!staySlots.city) {
        const city = findCityHits(ctx.message)[0]
        if (city) staySlots.city = cityName(city.code)
      }

      const date = findDate(ctx.message, ctx.locale)
      if (!staySlots.checkInDate && date) staySlots.checkInDate = date
      if (!staySlots.checkOutDate && staySlots.checkInDate) {
        const nights = findNights(normalize(ctx.message))
        if (nights) staySlots.checkOutDate = shiftIso(staySlots.checkInDate, nights)
      }

      const stayMissing: AgentField[] = []
      if (!staySlots.city) stayMissing.push('city')
      if (!staySlots.checkInDate) stayMissing.push('checkInDate')
      if (!staySlots.checkOutDate) stayMissing.push('checkOutDate')

      let stayReply = ''
      let staySuggestions: AgentSuggestion[] = []
      if (stayMissing.includes('city')) {
        stayReply = translate(ctx.locale, 'agent.askStayCity')
        staySuggestions = citySuggestions()
      } else if (stayMissing.includes('checkInDate')) {
        stayReply = translate(ctx.locale, 'agent.askCheckIn')
        staySuggestions = dateSuggestions(ctx.locale)
      } else if (stayMissing.includes('checkOutDate')) {
        stayReply = translate(ctx.locale, 'agent.askCheckOut')
        staySuggestions = dateSuggestions(ctx.locale)
      }

      return {
        reply: stayReply,
        slots: staySlots,
        missing: stayMissing,
        ready: stayMissing.length === 0,
        suggestions: staySuggestions,
        tool: 'search_stays'
      }
    }

    const slots: AgentSlots = { ...ctx.slots }
    const hits = findCityHits(ctx.message)

    // Primera pasada: asignar por rol explícito ("desde X"), "a Y").
    for (const hit of hits) {
      if (hit.role === 'origin' && !slots.origin) slots.origin = hit.code
      else if (hit.role === 'destination' && !slots.destination) slots.destination = hit.code
    }
    // Segunda pasada: rellenar lo que falte por orden de aparición.
    for (const hit of hits) {
      if (!slots.origin) slots.origin = hit.code
      else if (!slots.destination && hit.code !== slots.origin) slots.destination = hit.code
    }

    if (!slots.departureDate) {
      const date = findDate(ctx.message, ctx.locale)
      if (date) slots.departureDate = date
    }

    if (!slots.passengers) {
      const passengers = findPassengers(normalize(ctx.message))
      if (passengers) slots.passengers = passengers
    }

    if (!slots.cabin) {
      const cabin = findCabin(normalize(ctx.message))
      if (cabin) slots.cabin = cabin
    }

    const missing: AgentField[] = []
    if (!slots.origin) missing.push('origin')
    if (!slots.destination) missing.push('destination')
    if (!slots.departureDate) missing.push('departureDate')

    // Radar: piden ofertas sin dar una ruta completa ("¿qué hay barato para salir ya?").
    // Si ya dieron origen y destino, no vamos al radar: falta la fecha y se la pedimos.
    const routeIncomplete = missing.includes('origin') || missing.includes('destination')
    if (routeIncomplete && wantsHotDeals(ctx.message)) {
      return {
        reply: '',
        slots,
        missing,
        ready: false,
        suggestions: [],
        tool: 'get_hot_deals'
      }
    }

    let reply: string
    let suggestions: AgentSuggestion[] = []

    if (missing.includes('origin')) {
      reply = translate(ctx.locale, 'agent.askOrigin')
      suggestions = citySuggestions()
    } else if (missing.includes('destination')) {
      reply = translate(ctx.locale, 'agent.askDestination', { origin: cityName(slots.origin!) })
      suggestions = citySuggestions([slots.origin!])
    } else if (missing.includes('departureDate')) {
      reply = translate(ctx.locale, 'agent.askDate')
      suggestions = dateSuggestions(ctx.locale)
    } else {
      reply = translate(ctx.locale, 'agent.ready', {
        origin: cityName(slots.origin!),
        destination: cityName(slots.destination!),
        date: formatDateForLocale(slots.departureDate!, ctx.locale)
      })
    }

    return {
      reply,
      slots,
      missing,
      ready: missing.length === 0,
      suggestions,
      tool: 'search_flexible_last_minute'
    }
  }
}
