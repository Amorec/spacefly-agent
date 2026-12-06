// Claudia 2025-12-07: Almacén de reservas confirmadas ("Mis reservas").
// Guarda cada reserva como una línea JSONL para poder recuperarla después por
// correo + referencia. Es un almacén sencillo, sin dependencias externas; el día
// que exista base de datos (p. ej. Postgres) basta con sustituir estas funciones.
// Nota: en un despliegue sin disco persistente el fichero se pierde al recrear
// el contenedor; se solventa montando un disco o cambiando a base de datos.

import { appendFile, mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

/** Ruta del fichero de reservas (configurable con RESERVATIONS_DIR). */
function storePath(): string {
  const dir = process.env.RESERVATIONS_DIR || '.data'
  return join(dir, 'reservations.jsonl')
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** Añade una reserva al almacén. El correo se normaliza para poder buscarlo luego. */
export async function saveReservation(reservation: StoredReservation): Promise<void> {
  const path = storePath()
  await mkdir(dirname(path), { recursive: true })
  const line = JSON.stringify({ ...reservation, email: normalizeEmail(reservation.email) })
  await appendFile(path, `${line}\n`, 'utf8')
}

/** Reservas que coinciden con un correo y una referencia (normalmente 0 o 1). */
export async function findReservations(
  email: string,
  reference: string
): Promise<StoredReservation[]> {
  let content: string
  try {
    content = await readFile(storePath(), 'utf8')
  } catch {
    // Todavía no hay fichero: no hay reservas guardadas.
    return []
  }

  const wantedEmail = normalizeEmail(email)
  const wantedReference = reference.trim().toUpperCase()

  return content
    .split('\n')
    .filter(Boolean)
    .map(line => {
      try {
        return JSON.parse(line) as StoredReservation
      } catch {
        return null
      }
    })
    .filter((item): item is StoredReservation => item !== null)
    .filter(
      item =>
        item.email === wantedEmail && item.bookingReference.toUpperCase() === wantedReference
    )
}
