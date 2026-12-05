// Claudia 2025-12-05: Endpoint interno de búsqueda de vuelos.
// El cliente llama aquí; el proveedor (mock o Duffel) se usa solo en el servidor.

export default defineEventHandler(async event => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'desconocido'
  const limit = checkRateLimit(`flights:${ip}`, 30, 60_000)
  if (!limit.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Demasiadas búsquedas seguidas. Espera ${limit.retryAfterSeconds}s e inténtalo de nuevo.`
    })
  }

  const body = await readBody(event)
  const parsed = flightSearchSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Parámetros de búsqueda no válidos.',
      data: parsed.error.flatten()
    })
  }

  try {
    return await runFlightSearch(parsed.data)
  } catch (error) {
    throw createError({
      statusCode: 502,
      statusMessage:
        error instanceof Error ? error.message : 'El proveedor de vuelos no respondió correctamente.'
    })
  }
})
