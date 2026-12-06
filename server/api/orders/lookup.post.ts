// Claudia 2025-12-07: Consulta de una reserva hecha en Spacefly ("Mis reservas").
// Se busca por correo + referencia; devuelve la reserva más reciente que coincida.

import { z } from 'zod'

const lookupSchema = z.object({
  email: z
    .string()
    .trim()
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)
    .max(120),
  reference: z.string().trim().min(3).max(30)
})

export default defineEventHandler(async event => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'desconocido'
  const limit = checkRateLimit(`lookup:${ip}`, 20, 60_000)
  if (!limit.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Demasiadas consultas seguidas. Espera ${limit.retryAfterSeconds}s.`
    })
  }

  const parsed = lookupSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Revisa el correo y la referencia de reserva.' })
  }

  const results = await findReservations(parsed.data.email, parsed.data.reference)
  if (results.length === 0) {
    throw createError({
      statusCode: 404,
      statusMessage: 'No encontramos ninguna reserva con esos datos.'
    })
  }

  // La más reciente primero.
  return results.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
})
