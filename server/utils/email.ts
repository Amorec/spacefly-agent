// Claudia 2025-12-07: Envío del correo de confirmación de reserva.
// Usa Resend por HTTP (sin dependencias). Si no hay RESEND_API_KEY, no se envía
// nada y solo queda constancia en el log: el flujo de reserva no se ve afectado.
// Se activa poniendo RESEND_API_KEY (y, si se quiere, EMAIL_FROM / EMAIL_FROM_NAME).

function formatAmount(amount: number, currency: string): string {
  return `${amount} ${currency}`
}

/** Resultado del intento de envío (motivo incluido si falló). */
export interface EmailSendResult {
  ok: boolean
  error?: string
  /** Remitente usado, para diagnosticar problemas de dominio. */
  from?: string
}

/** Mensaje legible del error que devuelve Resend. */
function describeError(error: unknown): string {
  const err = error as {
    data?: { message?: string }
    statusMessage?: string
    message?: string
  }
  return err?.data?.message || err?.statusMessage || err?.message || 'Error desconocido al enviar el correo.'
}

/** Envía el correo de confirmación. Indica si se llegó a enviar (y por qué no). */
export async function sendBookingConfirmation(
  reservation: StoredReservation
): Promise<EmailSendResult> {
  const config = useRuntimeConfig()
  const apiKey = config.resendApiKey as string

  const fromName = (config.emailFromName as string) || 'Spacefly'
  const fromAddress = (config.emailFrom as string) || 'no-responder@spacefly.io'
  const from = `${fromName} <${fromAddress}>`

  if (!apiKey) {
    console.info('[email] RESEND_API_KEY no configurada: no se envía el correo de confirmación.')
    return { ok: false, error: 'RESEND_API_KEY no configurada en el servidor.', from }
  }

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
        from,
        to: reservation.email,
        subject: `Tu reserva ${reservation.bookingReference} está confirmada — Spacefly`,
        text: lines.join('\n')
      }
    })
    return { ok: true, from }
  } catch (error) {
    const detail = describeError(error)
    console.error('[email] No se pudo enviar el correo de confirmación:', detail)
    return { ok: false, error: detail, from }
  }
}
