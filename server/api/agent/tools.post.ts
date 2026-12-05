// Claudia 2025-12-05: Dispatcher de las herramientas (Tools) del agente.
// La app (o el LLM) llama aquí indicando la herramienta y sus parámetros.
// Todas son de solo lectura salvo prepare_duffel_payment, que prepara el pago
// pero NUNCA confirma la orden.

import { z } from 'zod'

const toolsSchema = z.object({
  tool: z.enum(['search_flexible_last_minute', 'get_hot_deals', 'prepare_duffel_payment']),
  params: z.record(z.unknown()).optional()
})

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.min(Math.max(Math.round(num), min), max)
}

export default defineEventHandler(async event => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'desconocido'
  const limit = checkRateLimit(`agent-tools:${ip}`, 20, 60_000)
  if (!limit.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Demasiadas peticiones seguidas. Espera ${limit.retryAfterSeconds}s.`
    })
  }

  const body = await readBody(event)
  const parsed = toolsSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Herramienta no válida.' })
  }

  const params = (parsed.data.params ?? {}) as Record<string, unknown>

  try {
    if (parsed.data.tool === 'search_flexible_last_minute') {
      const core = flightSearchSchema.safeParse(params)
      if (!core.success) {
        throw createError({
          statusCode: 400,
          statusMessage: 'Parámetros de búsqueda no válidos.',
          data: core.error.flatten()
        })
      }
      return await searchFlexibleLastMinute({
        ...core.data,
        includeBaggage: params.includeBaggage === true,
        flexDays: clampNumber(params.flexDays, 0, 7, 2),
        radiusKm: clampNumber(params.radiusKm, 0, 500, 200)
      })
    }

    if (parsed.data.tool === 'get_hot_deals') {
      return await getHotDeals(clampNumber(params.limit, 1, 20, 5))
    }

    // prepare_duffel_payment
    const offerId = typeof params.offerId === 'string' ? params.offerId.trim() : ''
    if (!/^off_[A-Za-z0-9_]+$/.test(offerId)) {
      throw createError({ statusCode: 400, statusMessage: 'offer_id no válido.' })
    }
    return await prepareDuffelPayment(offerId)
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    throw createError({
      statusCode: 502,
      statusMessage: error instanceof Error ? error.message : 'La herramienta no pudo completarse.'
    })
  }
})
