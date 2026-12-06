// Claudia 2025-12-07: Envío del correo de confirmación de reserva.
// Usa Resend por HTTP (sin dependencias). Si no hay RESEND_API_KEY, no se envía
// nada y solo queda constancia en el log: el flujo de reserva no se ve afectado.
// Se activa poniendo RESEND_API_KEY (y, si se quiere, EMAIL_FROM / EMAIL_FROM_NAME).

function formatAmount(amount: number, currency: string): string {
  return `${amount} ${currency}`
}

/** Envía el correo de confirmación. Devuelve true si se llegó a enviar. */
export async function sendBookingConfirmation(reservation: StoredReservation): Promise<boolean> {
  const config = useRuntimeConfig()
  const apiKey = config.resendApiKey as string
  if (!apiKey) {
    console.info('[email] RESEND_API_KEY no configurada: no se envía el correo de confirmación.')
    return false
  }

  const fromName = (config.emailFromName as string) || 'Spacefly'
  const fromAddress = (config.emailFrom as string) || 'no-responder@spacefly.io'
  const siteUrl = (config.public?.siteUrl as string) || 'https://spacefly.io'

  const lines = [
    '¡Gracias por reservar con Spacefly!',
    '',
    `Referencia de reserva: ${reservation.bookingReference}`,
    ...(reservation.origin && reservation.destination
      ? [`Ruta: ${reservation.origin} → ${reservation.destination}`]
      : []),
    ...(reservation.departureDate ? [`Fecha de ida: ${reservation.departureDate}`] : []),
    ...(reservation.returnDate ? [`Fecha de vuelta: ${reservation.returnDate}`] : []),
    `Pasajeros: ${reservation.passengerCount}`,
    `Importe: ${formatAmount(reservation.totalAmount, reservation.currency)}`,
    '',
    `Puedes consultar tu reserva en ${siteUrl}/mis-reservas con tu correo y la referencia.`
  ]

  try {
    await $fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: {
        from: `${fromName} <${fromAddress}>`,
        to: reservation.email,
        subject: `Tu reserva ${reservation.bookingReference} está confirmada — Spacefly`,
        text: lines.join('\n')
      }
    })
    return true
  } catch (error) {
    console.error('[email] No se pudo enviar el correo de confirmación:', error)
    return false
  }
}
