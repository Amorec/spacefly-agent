// Claudia 2025-12-06: Endpoint interno de búsqueda de alojamiento (Duffel Stays).
// El cliente llama aquí; el proveedor se usa solo en el servidor.
// Requiere que Duffel haya concedido acceso a la API de Stays a la organización.

export default defineEventHandler(async event => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'desconocido'
  const limit = checkRateLimit(`stays:${ip}`, 30, 60_000)
  if (!limit.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Demasiadas búsquedas seguidas. Espera ${limit.retryAfterSeconds}s e inténtalo de nuevo.`
    })
  }

  const body = await readBody(event)
  const parsed = staySearchSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Parámetros de búsqueda no válidos.',
      data: parsed.error.flatten()
    })
  }

  const provider = getStaysProvider()
  if (!provider) {
    throw createError({
      statusCode: 503,
      statusMessage: 'El proveedor de alojamiento no está configurado.'
    })
  }

  try {
    const offers = await provider.searchStays(parsed.data)
    const nights = Math.max(
      Math.round(
        (new Date(`${parsed.data.checkOutDate}T00:00:00Z`).getTime() -
          new Date(`${parsed.data.checkInDate}T00:00:00Z`).getTime()) /
          86400000
      ),
      1
    )
    const result: StaySearchResult = {
      provider: provider.name,
      city: parsed.data.city,
      checkInDate: parsed.data.checkInDate,
      checkOutDate: parsed.data.checkOutDate,
      nights,
      count: offers.length,
      offers
    }
    return result
  } catch (error) {
    throw createError({
      statusCode: 502,
      statusMessage:
        error instanceof Error
          ? error.message
          : 'El proveedor de alojamiento no respondió correctamente.'
    })
  }
})
