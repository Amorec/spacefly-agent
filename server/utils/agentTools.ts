// Claudia 2025-12-05: Herramientas (Tools) del agente — superpoderes sobre Duffel.
//
// 1) search_flexible_last_minute : caza el mejor precio probando ±2 días y
//    aeropuertos a 200 km, ordena por precio REAL (con equipaje si el usuario
//    lo pidió) y devuelve solo las 3 mejores opciones.
// 2) get_hot_deals               : radar instantáneo leyendo el caché de Nitro
//    (mejores ofertas de las últimas 2 horas para salir en 1-14 días).
// 3) prepare_duffel_payment      : prepara el pago con Duffel Payments y devuelve
//    el clientToken para abrir el componente de pago. NUNCA confirma la orden.
// 4) search_stays                : busca alojamiento (Duffel Stays) por ciudad y
//    fechas de entrada/salida, ordenado por precio. Producto SEPARADO de los vuelos
//    (no se empaquetan, para no asumir obligaciones de organizador de viajes combinados).
//
// El LLM (si está activo) o la app las invocan por su nombre a través del
// registro AGENT_TOOLS. La IA jamás crea ni confirma una orden por sí sola.

import type { FlightOffer, FlightSearchParams } from '#shared/types/flight'
import type {
  AgentToolName,
  FlexibleSearchParams,
  FlexibleSearchResult,
  HotDeal,
  PaymentPreparation
} from '#shared/types/agent'
import { getFlightProvider, getDuffelProvider } from './providers'
import { rankByRealPrice, type BaggageOption, type PricingOptions } from './pricingRules'

// --- Reglas ajustables -----------------------------------------------------

const FLEX_DAYS = 2
const RADIUS_KM = 200
const MAX_AIRPORTS_PER_SIDE = 2 // El original + 1 cercano por cada lado.
const MAX_SEARCHES = 12 // Tope de búsquedas en paralelo (control de coste/latencia).
const BAGGAGE_LOOKUPS = 12 // Ofertas a las que consultamos el precio del equipaje.
const HOT_DEAL_TTL_SECONDS = 2 * 60 * 60 // 2 horas.
const HOT_DEAL_MIN_DAYS = 1
const HOT_DEAL_MAX_DAYS = 14
const HOT_DEAL_KEEP = 5 // Ofertas guardadas por búsqueda.
const HOT_DEAL_KEY_PREFIX = 'hotdeals:'

// --- Fechas ----------------------------------------------------------------

function shiftDate(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function daysFromNow(iso: string): number {
  const target = new Date(`${iso}T00:00:00Z`).getTime()
  const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`).getTime()
  return Math.round((target - today) / 86400000)
}

// --- Detección de intención (qué Tool debe usar el agente) -----------------

const OFFER_ID_PATTERN = /\boff_[A-Za-z0-9_]+\b/

// Frases (ya normalizadas) con las que el usuario pide el radar de ofertas.
const HOT_DEAL_KEYWORDS = [
  'salir ya', 'salir ahora', 'que hay barato', 'hay algo barato', 'chollo', 'gangas',
  'ultima hora', 'last minute', 'hot deal', 'hot deals', 'cheap now', 'anything cheap',
  'deals', 'pas cher', 'derniere minute', 'bonnes affaires', 'schnappchen', 'angebote',
  'occasioni', 'promocoes', 'goedkoop', 'aanbiedingen', 'tarjoukset', 'okazje', 'jeftino',
  'barato', 'barata', 'baratos', 'baratas', 'cheap', 'economico', 'economica'
]

const BAGGAGE_KEYWORDS = [
  'equipaje', 'maleta', 'maletas', 'bodega', 'facturado', 'baggage', 'luggage',
  'checked bag', 'hand luggage', 'bagage', 'gepaeck', 'koffer', 'bagaglio', 'bagagem'
]

// Frases (ya normalizadas) con las que el usuario pide alojamiento en vez de vuelos.
const STAY_KEYWORDS = [
  'hotel', 'alojamiento', 'alojarme', 'alojar', 'hospedaje', 'hostal', 'albergue',
  'apartamento', 'habitacion', 'dormir', 'pernoctar',
  'accommodation', 'lodging', 'hostel', 'apartment', 'room',
  'logement', 'hebergement', 'chambre', 'auberge',
  'unterkunft', 'ubernachtung', 'zimmer',
  'alloggio', 'albergo', 'camera', 'pernottamento',
  'hospedagem', 'alojamento', 'quarto', 'pousada',
  'verblijf', 'overnachting', 'kamer',
  'allotjament', 'habitacio',
  'cazare', 'camere',
  'boende', 'overnattning',
  'nocleg',
  'majoitus', 'huone',
  'ubytovani', 'pokoj',
  'καταλυμα', 'ξενοδοχειο', 'δωματιο',
  'отель', 'жилье', 'гостиница', 'номер',
  'otel', 'konaklama', 'oda'
]

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** offer_id real pegado por el usuario (nunca lo inventa la IA). */
export function detectOfferId(message: string): string | undefined {
  return OFFER_ID_PATTERN.exec(message)?.[0]
}

/** true si el usuario pide el radar de ofertas ("¿qué hay barato para salir ya?"). */
export function wantsHotDeals(message: string): boolean {
  const norm = normalizeText(message)
  return HOT_DEAL_KEYWORDS.some(keyword => norm.includes(keyword))
}

/** true si el usuario pide equipaje facturado (para el precio real). */
export function wantsBaggage(message: string): boolean {
  const norm = normalizeText(message)
  return BAGGAGE_KEYWORDS.some(keyword => norm.includes(keyword))
}

/** true si el usuario pide alojamiento (hotel/apartamento) en vez de vuelos. */
export function wantsStays(message: string): boolean {
  const norm = normalizeText(message)
  return STAY_KEYWORDS.some(keyword => norm.includes(keyword))
}

// --- Tool 1: search_flexible_last_minute -----------------------------------

export async function searchFlexibleLastMinute(
  params: FlexibleSearchParams
): Promise<FlexibleSearchResult> {
  const provider = getFlightProvider()
  const duffel = getDuffelProvider()

  const flexDays = Math.min(Math.max(params.flexDays ?? FLEX_DAYS, 0), 7)
  const radiusKm = Math.min(Math.max(params.radiusKm ?? RADIUS_KM, 0), 500)
  const includeBaggage = params.includeBaggage ?? false

  // 1) Aeropuertos: el pedido + los cercanos dentro del radio.
  const origins = duffel
    ? (await duffel.nearbyAirports(params.origin, radiusKm)).slice(0, MAX_AIRPORTS_PER_SIDE)
    : [params.origin]
  const destinations = duffel
    ? (await duffel.nearbyAirports(params.destination, radiusKm)).slice(0, MAX_AIRPORTS_PER_SIDE)
    : [params.destination]

  // 2) Fechas: la pedida primero, luego ±1, ±2... hasta flexDays.
  const dates: string[] = [params.departureDate]
  for (let offset = 1; offset <= flexDays; offset++) {
    dates.push(shiftDate(params.departureDate, offset))
    dates.push(shiftDate(params.departureDate, -offset))
  }

  // 3) Combinaciones (fecha × aeropuerto), con la ruta original en cabeza.
  const combos: FlightSearchParams[] = []
  for (const departureDate of dates) {
    for (const origin of origins) {
      for (const destination of destinations) {
        if (origin === destination) continue
        combos.push({
          origin,
          destination,
          departureDate,
          returnDate: params.returnDate,
          passengers: params.passengers,
          cabin: params.cabin
        })
      }
    }
  }
  const limited = combos.slice(0, MAX_SEARCHES)

  // 4) Búsquedas en paralelo; si alguna falla, seguimos con las demás.
  const settled = await Promise.allSettled(limited.map(combo => provider.searchFlights(combo)))
  const offers = settled.flatMap(result => (result.status === 'fulfilled' ? result.value : []))
  const searchedCombinations = settled.filter(result => result.status === 'fulfilled').length

  // 5) Equipaje: precio real de la maleta en las mejores ofertas (si se pidió).
  const baggageByOffer = new Map<string, BaggageOption>()
  if (includeBaggage && duffel) {
    const candidates = [...offers]
      .sort((a, b) => a.totalAmount - b.totalAmount)
      .slice(0, BAGGAGE_LOOKUPS)
    const details = await Promise.allSettled(
      candidates.map(offer => duffel.getOffer(offer.id, true))
    )
    for (const detail of details) {
      if (detail.status === 'fulfilled' && detail.value.baggage) {
        baggageByOffer.set(detail.value.offer.id, detail.value.baggage)
      }
    }
  }

  // 6) Precio real + filtro de outliers + solo las 3 mejores.
  const pricing: PricingOptions = {
    includeBaggage,
    baggagePerPassenger: 1,
    passengers: params.passengers
  }
  const bestOptions = rankByRealPrice(
    offers,
    offer => baggageByOffer.get(offer.id) ?? null,
    pricing,
    3
  )

  // 7) Alimenta el radar de ofertas calientes.
  await rememberHotDeals(params, offers)

  return {
    provider: provider.name,
    origin: params.origin,
    destination: params.destination,
    departureDate: params.departureDate,
    flexDays,
    radiusKm,
    searchedCombinations,
    count: bestOptions.length,
    baggageIncluded: includeBaggage && baggageByOffer.size > 0,
    bestOptions
  }
}

// --- Tool 2: get_hot_deals -------------------------------------------------

/** Guarda las mejores ofertas de una búsqueda en el caché (TTL 2 h). */
export async function rememberHotDeals(
  params: FlightSearchParams,
  offers: FlightOffer[]
): Promise<void> {
  const top = [...offers].sort((a, b) => a.totalAmount - b.totalAmount).slice(0, HOT_DEAL_KEEP)
  if (!top.length) return

  const storage = useStorage('cache')
  await Promise.all(
    top.map(offer => {
      const key = `${HOT_DEAL_KEY_PREFIX}${params.origin}:${params.destination}:${params.departureDate}:${offer.id}`
      const deal: HotDeal = {
        offer,
        origin: params.origin,
        destination: params.destination,
        departureDate: params.departureDate,
        cachedAt: Date.now()
      }
      return storage.setItem(key, deal, { ttl: HOT_DEAL_TTL_SECONDS })
    })
  )
}

export interface HotDealsResult {
  count: number
  windowDays: { min: number; max: number }
  deals: HotDeal[]
}

/** Radar instantáneo: lee del caché las mejores ofertas de las últimas 2 h. */
export async function getHotDeals(limit = 5): Promise<HotDealsResult> {
  const storage = useStorage('cache')
  const keys = (await storage.getKeys()).filter(key => key.startsWith(HOT_DEAL_KEY_PREFIX))
  const entries = await storage.getItems<HotDeal>(keys)

  const deals = entries
    .map(entry => entry.value)
    .filter((deal): deal is HotDeal => !!deal && !!deal.departureDate)
    .filter(deal => {
      const days = daysFromNow(deal.departureDate)
      return days >= HOT_DEAL_MIN_DAYS && days <= HOT_DEAL_MAX_DAYS
    })
    .sort((a, b) => a.offer.totalAmount - b.offer.totalAmount)
    .slice(0, limit)

  return {
    count: deals.length,
    windowDays: { min: HOT_DEAL_MIN_DAYS, max: HOT_DEAL_MAX_DAYS },
    deals
  }
}

// --- Tool 3: prepare_duffel_payment ----------------------------------------

/**
 * Prepara el pago de una oferta con Duffel Payments. Recupera el importe REAL
 * de Duffel, crea el PaymentIntent y devuelve el clientToken para el componente
 * de pago. NO crea ni confirma la orden: eso lo hace el usuario con su tarjeta.
 */
export async function prepareDuffelPayment(offerId: string): Promise<PaymentPreparation> {
  const duffel = getDuffelProvider()
  if (!duffel) {
    throw new Error('Duffel no está configurado: no se puede preparar el pago.')
  }
  if (!/^off_[A-Za-z0-9_]+$/.test(offerId)) {
    throw new Error('Identificador de oferta no válido.')
  }

  // Importe real de la oferta, tal y como lo tiene Duffel ahora mismo.
  const { offer } = await duffel.getOffer(offerId, false)
  const amount = Math.round(Number.parseFloat(offer.total_amount))
  const currency = offer.total_currency || 'EUR'
  if (!amount || amount <= 0) {
    throw new Error('La oferta ya no está disponible o ha caducado.')
  }

  const intent = await duffel.createPaymentIntent(amount, currency)

  return {
    provider: 'duffel',
    offerId,
    paymentIntentId: intent.id,
    clientToken: intent.clientToken,
    amount,
    currency,
    status: intent.status
  }
}

// --- Registro de herramientas (para el LLM / la app) -----------------------

export interface AgentToolDefinition {
  name: AgentToolName
  description: string
  /** JSON Schema de los parámetros, listo para function-calling. */
  parameters: Record<string, unknown>
}

export const AGENT_TOOLS: AgentToolDefinition[] = [
  {
    name: 'search_flexible_last_minute',
    description:
      'Cazador de precios: busca en Duffel ±2 días alrededor de la fecha y aeropuertos a 200 km, ordena por precio real (incluido el equipaje si se pide) y devuelve las 3 mejores opciones.',
    parameters: {
      type: 'object',
      properties: {
        origin: { type: 'string', description: 'Código IATA de origen (p. ej. MAD).' },
        destination: { type: 'string', description: 'Código IATA de destino (p. ej. FCO).' },
        departureDate: { type: 'string', description: 'Fecha de ida AAAA-MM-DD.' },
        returnDate: { type: 'string', description: 'Fecha de vuelta AAAA-MM-DD (opcional).' },
        passengers: { type: 'number', description: 'Nº de pasajeros (1-9).' },
        cabin: { type: 'string', enum: ['economy', 'premium_economy', 'business', 'first'] },
        includeBaggage: { type: 'boolean', description: 'Incluir equipaje facturado en el precio.' },
        flexDays: { type: 'number', description: 'Días de holgura ±N (por defecto 2).' },
        radiusKm: { type: 'number', description: 'Radio de aeropuertos cercanos en km (por defecto 200).' }
      },
      required: ['origin', 'destination', 'departureDate']
    }
  },
  {
    name: 'get_hot_deals',
    description:
      'Radar instantáneo: mejores ofertas cacheadas en las últimas 2 horas para salidas en los próximos 1-14 días. Responde al momento.',
    parameters: {
      type: 'object',
      properties: { limit: { type: 'number', description: 'Nº máximo de ofertas (por defecto 5).' } },
      required: []
    }
  },
  {
    name: 'prepare_duffel_payment',
    description:
      'Prepara el pago de una oferta con Duffel Payments y devuelve el clientToken para abrir el componente de pago. Nunca confirma la orden.',
    parameters: {
      type: 'object',
      properties: { offerId: { type: 'string', description: 'offer_id real de Duffel.' } },
      required: ['offerId']
    }
  },
  {
    name: 'search_stays',
    description:
      'Busca alojamiento (hoteles y apartamentos) con Duffel Stays por ciudad y fechas de entrada/salida, ordenado por precio total.',
    parameters: {
      type: 'object',
      properties: {
        city: { type: 'string', description: 'Ciudad donde alojarse (p. ej. Lisboa).' },
        checkInDate: { type: 'string', description: 'Fecha de entrada AAAA-MM-DD.' },
        checkOutDate: { type: 'string', description: 'Fecha de salida AAAA-MM-DD.' },
        guests: { type: 'number', description: 'Nº de huéspedes (1-9, por defecto 1).' },
        rooms: { type: 'number', description: 'Nº de habitaciones (1-5, por defecto 1).' }
      },
      required: ['city', 'checkInDate', 'checkOutDate']
    }
  }
]
