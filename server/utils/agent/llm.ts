// Claudia 2025-12-05: Motor LLM del agente (opcional).
// Usa una API compatible con OpenAI (OpenAI, Azure, Groq, local...).
// Solo se activa si hay LLM_API_KEY; si falla, el selector cae al motor de reglas.

import type { AgentContext, AgentEngine, AgentInterpretation } from './types'
import type { AgentField, AgentSlots, AgentSuggestion, AgentToolName } from '#shared/types/agent'
import type { CabinClass } from '#shared/types/flight'
import { detectOfferId, wantsHotDeals } from '../agentTools'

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

function toCode(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const code = value.trim().toUpperCase()
  return AIRPORTS.some(a => a.code === code) ? code : undefined
}

function toDate(value: unknown): string | undefined {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined
}

export function createLlmEngine(config: LlmConfig): AgentEngine {
  return {
    name: 'llm',

    async interpret(ctx: AgentContext): Promise<AgentInterpretation> {
      const system = [
        'You are a friendly flight-booking assistant inside a travel app.',
        `Always answer in the user's language (locale: ${ctx.locale}).`,
        'Your job: understand the user, collect the flight search fields, and reply briefly.',
        'Return ONLY a JSON object with exactly this shape:',
        '{"reply": string, "tool": "search|get_hot_deals|prepare_duffel_payment", "offerId": string, "slots": {"origin": string, "destination": string, "departureDate": "YYYY-MM-DD", "passengers": number, "cabin": "economy|premium_economy|business|first"}, "suggestions": [{"label": string, "value": string}]}',
        'origin and destination MUST be 3-letter IATA codes chosen from this list:',
        buildCatalog(),
        'If a field is not yet known, omit it from "slots".',
        'Choose "tool":',
        '- "get_hot_deals" when the user asks for cheap last-minute deals/offers WITHOUT giving a full route (e.g. "what is cheap to leave right now?").',
        '- "prepare_duffel_payment" ONLY when the user provides a real offer id starting with "off_" (also copy it into "offerId").',
        '- otherwise "search".',
        'Ask a short question for the FIRST missing field (origin, then destination, then departureDate).',
        'When something is missing, add up to 6 quick-reply "suggestions" (label shown as a button; value is the text sent back).',
        'Be concise and warm. Never invent flights, prices, or offer ids.'
      ].join('\n')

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

      const origin = toCode(incoming.origin)
      if (origin) slots.origin = origin
      const destination = toCode(incoming.destination)
      if (destination) slots.destination = destination
      const departureDate = toDate(incoming.departureDate)
      if (departureDate) slots.departureDate = departureDate

      const passengers = Number(incoming.passengers)
      if (Number.isFinite(passengers) && passengers >= 1) {
        slots.passengers = Math.min(Math.round(passengers), 9)
      }
      if (typeof incoming.cabin === 'string' && CABINS.includes(incoming.cabin as CabinClass)) {
        slots.cabin = incoming.cabin as CabinClass
      }

      const missing: AgentField[] = []
      if (!slots.origin) missing.push('origin')
      if (!slots.destination) missing.push('destination')
      if (!slots.departureDate) missing.push('departureDate')

      // Herramienta (Tool): el offer_id real siempre gana; el radar, si no hay ruta completa.
      const offerId =
        detectOfferId(ctx.message) ??
        (typeof parsed.offerId === 'string' ? detectOfferId(parsed.offerId) : undefined)
      let tool: AgentToolName = 'search_flexible_last_minute'
      if (offerId) {
        tool = 'prepare_duffel_payment'
      } else if (parsed.tool === 'get_hot_deals' || (missing.length > 0 && wantsHotDeals(ctx.message))) {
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
