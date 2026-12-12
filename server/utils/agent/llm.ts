// Claudia 2025-12-05: Motor LLM del agente (opcional).
// Usa una API compatible con OpenAI (OpenAI, Azure, Groq, local...).
// Solo se activa si hay LLM_API_KEY; si falla, el selector cae al motor de reglas.

import type { AgentContext, AgentEngine, AgentInterpretation } from './types'
import type { AgentField, AgentSlots, AgentSuggestion, AgentToolName } from '#shared/types/agent'
import type { CabinClass } from '#shared/types/flight'
import { detectOfferId, wantsHotDeals, wantsStays } from '../agentTools'
import { getPlacesProvider, isDuffelEnabled } from '../providers'
import { detectRouteFromMessage } from './rules'

interface LlmConfig {
  apiKey: string
  model: string
  baseUrl: string
  // Modo "thinking" de proveedores tipo DeepSeek: 'enabled' | 'disabled'.
  // Si se omite, no se envía y se usa el comportamiento por defecto del proveedor.
  thinking?: string
}

const CABINS: CabinClass[] = ['economy', 'premium_economy', 'business', 'first']

function buildCatalog(): string {
  return AIRPORTS.map(a => `${a.code}=${a.city} (${a.country})`).join('; ')
}

function isoToday(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Convierte el texto de ciudad que devuelve el LLM en un código IATA.
 * - Si ya es un código del catálogo local, se usa tal cual.
 * - Si es un nombre de ciudad conocida en local, se traduce a su código.
 * - Si es cualquier otra ciudad del mundo (Palermo, Nápoles...), se resuelve
 *   con Duffel, igual que hace el autocompletado. Así el agente reconoce
 *   destinos de todo el mundo en vez de perderlos o confundirlos.
 */
async function resolveCode(value: unknown): Promise<string | undefined> {
  if (typeof value !== 'string') return undefined
  const raw = value.trim()
  if (!raw) return undefined

  const upper = raw.toUpperCase()
  if (AIRPORTS.some(a => a.code === upper)) return upper

  const local = searchAirports(raw, 1)[0]
  if (local && normalizeText(local.city) === normalizeText(raw)) return local.code

  const provider = getPlacesProvider()
  if (!provider) return undefined
  const places = await provider.suggestPlaces(raw, 5).catch(() => [])
  return places[0]?.code
}

function toDate(value: unknown): string | undefined {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined
}

export function createLlmEngine(config: LlmConfig): AgentEngine {
  return {
    name: 'llm',

    async interpret(ctx: AgentContext): Promise<AgentInterpretation> {
      const systemLines = [
        'You are a friendly flight-booking assistant inside a travel app.',
        `Always answer in the user's language (locale: ${ctx.locale}).`,
        'Your job: understand the user, collect the flight search fields, and reply briefly.',
        'Return ONLY a JSON object with exactly this shape:',
        '{"reply": string, "tool": "search|get_hot_deals|prepare_duffel_payment|search_stays", "offerId": string, "slots": {"origin": string, "destination": string, "departureDate": "YYYY-MM-DD", "passengers": number, "cabin": "economy|premium_economy|business|first", "city": string, "checkInDate": "YYYY-MM-DD", "checkOutDate": "YYYY-MM-DD", "guests": number, "rooms": number}, "suggestions": [{"label": string, "value": string}]}',
        `Today is ${isoToday()}. Always pick the current year or a future one for dates.`,
        'origin and destination: use the 3-letter IATA code from this list when the city is there;',
        'if the city is NOT in the list, write its plain name (e.g. "Palermo").',
        'Use the exact city the user means; never substitute a similar-sounding city (Palermo is not Palma).',
        'Known airports:',
        buildCatalog(),
        '"city" (for hotels) is a plain city name.',
        'If a field is not yet known, omit it from "slots".',
        'Choose "tool":',
        '- "get_hot_deals" when the user asks for cheap last-minute flight deals/offers WITHOUT giving a full route (e.g. "what is cheap to leave right now?").'
      ]
      // El pago con Duffel solo se ofrece si Duffel está activo (no en el respaldo afiliado).
      if (isDuffelEnabled()) {
        systemLines.push(
          '- "prepare_duffel_payment" ONLY when the user provides a real offer id starting with "off_" (also copy it into "offerId").'
        )
      }
      systemLines.push(
        '- "search_stays" when the user wants a hotel or accommodation (choose it and fill city, checkInDate, checkOutDate).',
        '- otherwise "search".',
        'Ask a short question for the FIRST missing field: for "search" use origin, then destination, then departureDate; for "search_stays" use city, then checkInDate, then checkOutDate.',
        'When something is missing, add up to 6 quick-reply "suggestions" (label shown as a button; value is the text sent back).',
        'Be concise and warm. Never invent flights, prices, or offer ids.'
      )
      const system = systemLines.join('\n')

      const body: Record<string, unknown> = {
        model: config.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          ...ctx.history.slice(-8).map(m => ({ role: m.role, content: m.content })),
          { role: 'user', content: ctx.message }
        ]
      }
      // DeepSeek y compatibles activan "thinking" por defecto; desactivarlo agiliza
      // la extracción JSON (LLM_THINKING=disabled). Con OpenAI se omite.
      if (config.thinking) body.thinking = { type: config.thinking }

      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`
        },
        body: JSON.stringify(body)
      })

      if (!response.ok) throw new Error(`LLM respondió ${response.status}`)

      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] }
      const content = data.choices?.[0]?.message?.content ?? ''
      const parsed = JSON.parse(content) as {
        reply?: unknown
        tool?: unknown
        offerId?: unknown
        slots?: Record<string, unknown>
        suggestions?: { label?: unknown; value?: unknown }[]
      }

      const slots: AgentSlots = { ...ctx.slots }
      const incoming = parsed.slots ?? {}

      const origin = await resolveCode(incoming.origin)
      if (origin) slots.origin = origin
      const destination = await resolveCode(incoming.destination)
      if (destination) slots.destination = destination

      // Reconciliación determinista: la ciudad que el usuario escribió con
      // preposición ("de X", "a Y") manda sobre la que devuelva el modelo.
      // Evita que un LLM pequeño confunda ciudades parecidas (Palermo -> PMI)
      // aunque ambas estén en el catálogo.
      const route = detectRouteFromMessage(ctx.message)
      if (route.origin) slots.origin = route.origin
      if (route.destination) slots.destination = route.destination

      const departureDate = toDate(incoming.departureDate)
      if (departureDate) slots.departureDate = departureDate

      const passengers = Number(incoming.passengers)
      if (Number.isFinite(passengers) && passengers >= 1) {
        slots.passengers = Math.min(Math.round(passengers), 9)
      }
      if (typeof incoming.cabin === 'string' && CABINS.includes(incoming.cabin as CabinClass)) {
        slots.cabin = incoming.cabin as CabinClass
      }

      // Alojamiento (Duffel Stays): ciudad y fechas de la estancia.
      if (typeof incoming.city === 'string' && incoming.city.trim()) {
        slots.city = incoming.city.trim()
      }
      const checkInDate = toDate(incoming.checkInDate)
      if (checkInDate) slots.checkInDate = checkInDate
      const checkOutDate = toDate(incoming.checkOutDate)
      if (checkOutDate) slots.checkOutDate = checkOutDate
      const guests = Number(incoming.guests)
      if (Number.isFinite(guests) && guests >= 1) {
        slots.guests = Math.min(Math.round(guests), 9)
      }
      const rooms = Number(incoming.rooms)
      if (Number.isFinite(rooms) && rooms >= 1) {
        slots.rooms = Math.min(Math.round(rooms), 5)
      }

      // Herramienta (Tool): el offer_id real siempre gana; luego alojamiento o el radar.
      const offerId =
        detectOfferId(ctx.message) ??
        (typeof parsed.offerId === 'string' ? detectOfferId(parsed.offerId) : undefined)

      // Intención de alojamiento: si el LLM la pide o si el usuario menciona un hotel.
      const isStay = !offerId && (parsed.tool === 'search_stays' || wantsStays(ctx.message))

      const missing: AgentField[] = []
      if (isStay) {
        if (!slots.city) missing.push('city')
        if (!slots.checkInDate) missing.push('checkInDate')
        if (!slots.checkOutDate) missing.push('checkOutDate')
      } else {
        if (!slots.origin) missing.push('origin')
        if (!slots.destination) missing.push('destination')
        if (!slots.departureDate) missing.push('departureDate')
      }

      // El radar solo aplica cuando NO hay ruta completa. Si el usuario ya dio
      // origen y destino, queremos pedirle la fecha, no enseñar ofertas sueltas.
      const routeIncomplete = missing.includes('origin') || missing.includes('destination')

      let tool: AgentToolName = 'search_flexible_last_minute'
      if (offerId && isDuffelEnabled()) {
        tool = 'prepare_duffel_payment'
      } else if (isStay) {
        tool = 'search_stays'
      } else if (routeIncomplete && (parsed.tool === 'get_hot_deals' || wantsHotDeals(ctx.message))) {
        tool = 'get_hot_deals'
      }

      const suggestions: AgentSuggestion[] = Array.isArray(parsed.suggestions)
        ? parsed.suggestions
            .filter(s => s && typeof s.label === 'string' && typeof s.value === 'string')
            .slice(0, 6)
            .map(s => ({ label: s.label as string, value: s.value as string }))
        : []

      const reply = typeof parsed.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : ''

      return {
        reply,
        slots,
        missing,
        ready: missing.length === 0,
        suggestions,
        tool,
        offerId
      }
    }
  }
}
