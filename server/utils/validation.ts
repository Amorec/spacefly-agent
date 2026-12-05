// Claudia 2025-12-05: Validación estricta de las entradas de búsqueda.
// Toda petición se valida antes de llegar al proveedor: nunca confiamos en el cliente.

import { z } from 'zod'

const iataCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'El código de aeropuerto debe tener 3 letras (IATA).')

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener el formato AAAA-MM-DD.')

export const flightSearchSchema = z
  .object({
    origin: iataCode,
    destination: iataCode,
    departureDate: isoDate,
    returnDate: isoDate.optional(),
    passengers: z.coerce.number().int().min(1, 'Mínimo 1 pasajero.').max(9, 'Máximo 9 pasajeros.'),
    cabin: z
      .enum(['economy', 'premium_economy', 'business', 'first'])
      .default('economy')
  })
  .refine(data => data.origin !== data.destination, {
    message: 'El origen y el destino no pueden ser iguales.',
    path: ['destination']
  })
  .refine(data => !data.returnDate || data.returnDate >= data.departureDate, {
    message: 'La fecha de vuelta no puede ser anterior a la de ida.',
    path: ['returnDate']
  })

export type FlightSearchInput = z.infer<typeof flightSearchSchema>

export const staySearchSchema = z
  .object({
    city: z.string().trim().min(2, 'Indica una ciudad.').max(80),
    checkInDate: isoDate,
    checkOutDate: isoDate,
    guests: z.coerce.number().int().min(1, 'Mínimo 1 huésped.').max(9, 'Máximo 9 huéspedes.'),
    rooms: z.coerce.number().int().min(1, 'Mínimo 1 habitación.').max(5, 'Máximo 5 habitaciones.')
  })
  .refine(data => data.checkOutDate > data.checkInDate, {
    message: 'La fecha de salida debe ser posterior a la de entrada.',
    path: ['checkOutDate']
  })

export type StaySearchInput = z.infer<typeof staySearchSchema>
