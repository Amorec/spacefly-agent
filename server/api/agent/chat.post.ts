// Claudia 2025-12-05: Endpoint del agente conversacional.
// Recibe el mensaje del usuario (+ estado de la conversación), lo interpreta
// y, cuando ya hay datos suficientes, lanza la búsqueda real (proveedor + algoritmo).

import { z } from 'zod'
import type { AgentToolName, HotDeal, PaymentPreparation } from '#shared/types/agent'

const agentChatSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  locale: z.string().optional(),
  slots: z
    .object({
      origin: z.string().optional(),
      destination: z.string().optional(),
      departureDate: z.string().optional(),
      returnDate: z.string().optional(),
      passengers: z.number().optional(),
      cabin: z.enum(['economy', 'premium_economy', 'business', 'first']).optional()
    })
    .optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000)
      })
    )
    .max(20)
    .optional()
})

export default defineEventHandler(async event => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'desconocido'
  const limit = checkRateLimit(`agent:${ip}`, 20, 60_000)
  if (!limit.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Demasiados mensajes seguidos. Espera ${limit.retryAfterSeconds}s.`
    })
  }

  const body = await readBody(event)
  const parsedMsg = agentChatSchema.safeParse(body)
  if (!parsedMsg.success) {
    throw createError({ statusCode: 400, statusMessage: 'Petición del agente no válida.' })
  }

  const locale =
    parsedMsg.data.locale && isSupportedLocale(parsedMsg.data.locale) ? parsedMsg.data.locale : 'es'

  const { engine, interpretation } = await runAgent({
    message: parsedMsg.data.message,
    history: parsedMsg.data.history ?? [],
    slots: parsedMsg.data.slots ?? {},
    locale
  })

  const { slots, missing, ready, suggestions, tool } = interpretation
  let reply = interpretation.reply
  let searchParams: FlightSearchParams | null = null
  let result: FlightSearchResult | null = null
  let stayResult: StaySearchResult | null = null
  let hotDeals: HotDeal[] | undefined
  let payment: PaymentPreparation | undefined
  let usedTool: AgentToolName | undefined

  try {
    if (tool === 'prepare_duffel_payment' && interpretation.offerId) {
      // Cierre seguro: prepara el pago, pero la IA nunca confirma la orden.
      usedTool = 'prepare_duffel_payment'
      payment = await prepareDuffelPayment(interpretation.offerId)
      reply = translate(locale, 'agent.paymentReady', {
        amount: payment.amount,
        currency: payment.currency
      })
    } else if (tool === 'get_hot_deals') {
      // Radar instantáneo: lee el caché de Nitro y responde al momento.
      usedTool = 'get_hot_deals'
      const radar = await getHotDeals(5)
      hotDeals = radar.deals
      reply =
        radar.count > 0
          ? translate(locale, 'agent.hotDeals', { count: radar.count })
          : translate(locale, 'agent.hotDealsEmpty')
    } else if (tool === 'search_stays' && ready && slots.city && slots.checkInDate && slots.checkOutDate) {
      // Alojamiento (Duffel Stays): producto separado de los vuelos.
      usedTool = 'search_stays'
      const provider = getStaysProvider()
      const validated = staySearchSchema.safeParse({
        city: slots.city,
        checkInDate: slots.checkInDate,
        checkOutDate: slots.checkOutDate,
        guests: slots.guests ?? 1,
        rooms: slots.rooms ?? 1
      })
      if (!provider) throw new Error('El proveedor de alojamiento no está configurado.')
      if (!validated.success) throw new Error('Parámetros de alojamiento no válidos.')

      const offers = await provider.searchStays(validated.data)
      const nights = Math.max(
        Math.round(
          (new Date(`${validated.data.checkOutDate}T00:00:00Z`).getTime() -
            new Date(`${validated.data.checkInDate}T00:00:00Z`).getTime()) /
            86400000
        ),
        1
      )
      stayResult = {
        provider: provider.name,
        city: validated.data.city,
        checkInDate: validated.data.checkInDate,
        checkOutDate: validated.data.checkOutDate,
        nights,
        count: offers.length,
        offers
      }
      reply =
        offers.length > 0
          ? translate(locale, 'agent.stayFound', { count: offers.length })
          : translate(locale, 'agent.stayNoResults')
    } else if (ready && slots.origin && slots.destination && slots.departureDate) {
      const candidate = {
        origin: slots.origin,
        destination: slots.destination,
        departureDate: slots.departureDate,
        returnDate: slots.returnDate,
        passengers: slots.passengers ?? 1,
        cabin: slots.cabin ?? 'economy'
      }
      const validated = flightSearchSchema.safeParse(candidate)
      if (validated.success) {
        searchParams = validated.data
        usedTool = 'search_flexible_last_minute'
        // Cazador de precios: ±2 días, aeropuertos a 200 km y precio real con equipaje.
        const flex = await searchFlexibleLastMinute({
          ...validated.data,
          includeBaggage: wantsBaggage(parsedMsg.data.message),
          flexDays: 2,
          radiusKm: 200
        })
        result = {
          provider: flex.provider,
          currency: flex.bestOptions[0]?.currency ?? 'EUR',
          count: flex.count,
          lastMinuteCount: flex.bestOptions.filter(offer => offer.isLastMinute).length,
          filteredOut: 0,
          offers: flex.bestOptions
        }
        // Respaldo: si no hay ofertas propias (afiliado, o Duffel sin resultados), enlazamos al socio.
        const provider = getFlightProvider()
        if (result.offers.length === 0 && provider.buildSearchUrl) {
          result.fallbackUrl = provider.buildSearchUrl(validated.data)
        }
        reply = result.fallbackUrl
          ? translate(locale, 'results.fallback')
          : flex.count > 0
            ? translate(locale, 'agent.found', { count: flex.count })
            : translate(locale, 'agent.noResults')
      }
    }
  } catch {
    reply =
      tool === 'prepare_duffel_payment'
        ? translate(locale, 'agent.paymentError')
        : translate(locale, 'agent.error')
  }

  const response: AgentResponse = {
    engine,
    reply,
    slots,
    missing,
    ready,
    searchParams,
    result,
    suggestions,
    tool: usedTool,
    hotDeals,
    payment,
    stayResult
  }
  return response
})
