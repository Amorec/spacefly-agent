// Claudia 2025-12-07: RUTA TEMPORAL de prueba del envío de correo.
// Sirve para comprobar que el servidor tiene RESEND_API_KEY y que Resend envía.
// Queda desactivada si DEV_TEST_TOKEN está vacío. Se eliminará cuando Duffel esté
// en live y ya se puedan crear reservas reales.

export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const expected = config.devTestToken as string
  const { token, to } = getQuery(event)

  // Sin token configurado, o token incorrecto: la ruta no existe.
  if (!expected || token !== expected) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }

  const email = typeof to === 'string' ? to.trim() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Falta el parámetro "to" con un correo válido.'
    })
  }

  const result = await sendBookingConfirmation({
    id: 'test-email',
    bookingReference: 'TEST123',
    email,
    passengerCount: 1,
    totalAmount: 199.99,
    currency: 'EUR',
    origin: 'MAD',
    destination: 'PMO',
    departureDate: '2026-01-15',
    returnDate: '2026-01-22',
    createdAt: new Date().toISOString()
  })

  // Devuelve el detalle para poder diagnosticar sin mirar los logs.
  return { sent: result.ok, error: result.error, from: result.from, to: email }
})
