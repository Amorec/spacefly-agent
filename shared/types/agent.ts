// Claudia 2025-12-05: Tipos del agente conversacional, compartidos app <-> servidor.

import type { CabinClass, FlightOffer, FlightSearchParams, FlightSearchResult } from './flight'
import type { StaySearchResult } from './stay'

export type AgentField =
  | 'origin'
  | 'destination'
  | 'departureDate'
  | 'returnDate'
  | 'passengers'
  | 'cabin'
  | 'city'
  | 'checkInDate'
  | 'checkOutDate'

/** Datos que el agente va rellenando a lo largo de la conversación. */
export interface AgentSlots {
  origin?: string
  destination?: string
  departureDate?: string
  returnDate?: string
  passengers?: number
  cabin?: CabinClass
  /** Búsqueda de alojamiento (Duffel Stays). */
  city?: string
  checkInDate?: string
  checkOutDate?: string
  guests?: number
  rooms?: number
}

/** Botón rápido sugerido por el agente. */
export interface AgentSuggestion {
  /** Texto ya resuelto en el idioma del usuario. */
  label: string
  /** Lo que se envía como mensaje del usuario al pulsar. */
  value: string
}

export interface AgentMessage {
  role: 'user' | 'assistant'
  content: string
}

/** Nombre de una herramienta (Tool) sobre Duffel que el agente puede invocar. */
export type AgentToolName =
  | 'search_flexible_last_minute'
  | 'get_hot_deals'
  | 'prepare_duffel_payment'
  | 'search_stays'

/** Petición del cliente al agente. */
export interface AgentChatRequest {
  message: string
  locale?: string
  slots?: AgentSlots
  history?: AgentMessage[]
}

/** Respuesta del agente: texto + estado + (si está listo) resultados reales. */
export interface AgentResponse {
  engine: 'rules' | 'llm'
  /** Texto conversacional del asistente, ya en el idioma del usuario. */
  reply: string
  slots: AgentSlots
  /** Campos que aún faltan por rellenar. */
  missing: AgentField[]
  /** true cuando ya hay datos suficientes para buscar. */
  ready: boolean
  /** Parámetros listos para la búsqueda (cuando ready). */
  searchParams: FlightSearchParams | null
  /** Resultados reales ya buscados y ordenados por el algoritmo (cuando ready). */
  result: FlightSearchResult | null
  /** Alojamientos reales ya buscados (cuando el motor invoca search_stays). */
  stayResult?: StaySearchResult | null
  /** Botones rápidos sugeridos. */
  suggestions: AgentSuggestion[]
  /** Herramienta (Tool) que el agente decidió invocar en este turno. */
  tool?: AgentToolName
  /** Ofertas del radar instantáneo (get_hot_deals). */
  hotDeals?: HotDeal[]
  /** Datos de pago preparados (prepare_duffel_payment). La IA nunca confirma la orden. */
  payment?: PaymentPreparation
}

// --- Herramientas (Tools) del agente sobre Duffel --------------------------

/** Petición de búsqueda flexible (cazador de precios). */
export interface FlexibleSearchParams extends FlightSearchParams {
  /** Incluir equipaje facturado en el precio real. */
  includeBaggage?: boolean
  /** Días de holgura alrededor de la fecha (±N). Por defecto 2. */
  flexDays?: number
  /** Radio de aeropuertos cercanos en km. Por defecto 200. */
  radiusKm?: number
}

/** Resultado de la búsqueda flexible: las 3 mejores opciones por precio real. */
export interface FlexibleSearchResult {
  provider: string
  origin: string
  destination: string
  departureDate: string
  flexDays: number
  radiusKm: number
  /** Nº de combinaciones (fecha × aeropuerto) que respondieron correctamente. */
  searchedCombinations: number
  count: number
  /** true si el precio real incluye equipaje facturado. */
  baggageIncluded: boolean
  bestOptions: FlightOffer[]
}

/** Una oferta "caliente" guardada en el caché para el radar instantáneo. */
export interface HotDeal {
  offer: FlightOffer
  origin: string
  destination: string
  departureDate: string
  /** Marca de tiempo (ms) en la que se guardó. */
  cachedAt: number
}

/** Datos para abrir el componente de pago de Duffel. La IA nunca confirma la orden. */
export interface PaymentPreparation {
  provider: 'duffel'
  /** offer_id real de Duffel. */
  offerId: string
  paymentIntentId: string
  /** Token de cliente para el componente de pago (duffel.payments.createPaymentComponent). */
  clientToken: string
  amount: number
  currency: string
  status: string
}
