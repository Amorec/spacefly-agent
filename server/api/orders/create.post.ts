// Claudia 2025-12-06: Creación de la reserva (orden) en Duffel.
// Solo disponible con el proveedor Duffel. En modo test el pago usa el saldo
// de prueba de Duffel (no se cobra ningún importe real).

import { z } from 'zod'

const passengerSchema = z.object({
  title: z.enum(['mr', 'ms', 'mrs', 'miss', 'dr']),
  givenName: z.string().trim().min(1).max(60),
  familyName: z.string().trim().min(1).max(60),
  bornOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['m', 'f']),
  email: z.string().trim().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/).max(120),
  phoneNumber: z.string().trim().min(5).max(30)
})

const orderSchema = z.object({
  offerId: z.string().trim().min(1),
  passengers: z.array(passengerSchema).min(1).max(9),
  // Claudia 2025-12-07: ruta/fechas para mostrar en "Mis reservas"; no fijan el precio.
  origin: z.string().trim().max(4).optional(),
  destination: z.string().trim().max(4).optional(),
  departureDate: z.string().trim().max(10).optional(),
  returnDate: z.string().trim().max(10).optional()
})

export default defineEventHandler(async event => {
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'desconocido'
  const limit = checkRateLimit(`orders:${ip}`, 10, 60_000)
  if (!limit.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Demasiadas reservas seguidas. Espera ${limit.retryAfterSeconds}s.`
    })
  }

  if (!isDuffelEnabled()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Las reservas solo están disponibles con el proveedor Duffel.'
    })
  }

  const parsed = orderSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Datos de reserva no válidos.' })
  }

  const provider = getDuffelProvider()
  if (!provider) {
    throw createError({ statusCode: 503, statusMessage: 'El proveedor de vuelos no está disponible.' })
  }

  let confirmation: OrderConfirmation
  try {
    confirmation = await provider.createOrder(parsed.data.offerId, parsed.data.passengers)
  } catch (error) {
    throw createError({
      statusCode: 502,
      statusMessage: error instanceof Error ? error.message : 'No se pudo completar la reserva.'
    })
  }

  // Claudia 2025-12-07: guardar la reserva y avisar por correo. Ni lo uno ni lo
  // otro deben bloquear una reserva que ya está confirmada.
  const email = parsed.data.passengers[0]?.email ?? ''
  const reservation: StoredReservation = {
    ...confirmation,
    email,
    origin: parsed.data.origin,
    destination: parsed.data.destination,
    departureDate: parsed.data.departureDate,
    returnDate: parsed.data.returnDate,
    createdAt: new Date().toISOString()
  }
  try {
    await saveReservation(reservation)
  } catch (error) {
    console.error('[orders] No se pudo guardar la reserva:', error)
  }
  void sendBookingConfirmation(reservation)

  return confirmation
})
