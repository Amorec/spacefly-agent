// Claudia 2025-12-05: Tipos de dominio compartidos entre app (cliente) y servidor.
// Nuxt 4 los auto-importa en ambos entornos desde shared/types.

export type CabinClass = 'economy' | 'premium_economy' | 'business' | 'first'

export interface Airport {
  code: string
  city: string
  name: string
  country: string
}

export interface FlightSearchParams {
  origin: string
  destination: string
  departureDate: string
  returnDate?: string
  passengers: number
  cabin: CabinClass
}

export interface FlightSegment {
  origin: string
  destination: string
  departureAt: string
  arrivalAt: string
  carrier: string
  carrierName: string
  flightNumber: string
  durationMinutes: number
}

export interface FlightOffer {
  id: string
  provider: string
  currency: string
  /** Precio total del viaje (todos los pasajeros). */
  totalAmount: number
  /** Precio por pasajero. */
  pricePerPassenger: number
  isLastMinute: boolean
  seatsLeft: number | null
  stops: number
  totalDurationMinutes: number
  outbound: FlightSegment[]
  inbound: FlightSegment[] | null
  /** Nota de valor 0-100 del algoritmo (mayor = mejor relación precio/tiempo/escalas). */
  valueScore?: number
  /** Precio real que paga el usuario (tarifa + extras como equipaje). Lo calcula pricingRules. */
  realAmount?: number
}

export interface FlightSearchResult {
  provider: string
  currency: string
  count: number
  lastMinuteCount: number
  /** Ofertas descartadas por el filtro del algoritmo (ruido). */
  filteredOut?: number
  /**
   * Enlace de respaldo cuando el proveedor no genera ofertas propias (p. ej. un
   * proveedor de afiliado): envía al usuario a buscar y cerrar la compra en el socio.
   */
  fallbackUrl?: string
  offers: FlightOffer[]
}

export interface FlightProvider {
  readonly name: string
  searchFlights(params: FlightSearchParams): Promise<FlightOffer[]>
  /** Enlace de búsqueda del socio (solo proveedores de afiliado). */
  buildSearchUrl?(params: FlightSearchParams): string
}

// --- Reserva (creación de orden en Duffel) ---------------------------------

/** Tratamiento del pasajero, tal como lo exige Duffel. */
export type PassengerTitle = 'mr' | 'ms' | 'mrs' | 'miss' | 'dr'

/** Datos de un pasajero necesarios para crear la orden. */
export interface OrderPassenger {
  title: PassengerTitle
  givenName: string
  familyName: string
  /** Fecha de nacimiento en formato YYYY-MM-DD. */
  bornOn: string
  gender: 'm' | 'f'
  email: string
  phoneNumber: string
}

/** Confirmación de la reserva creada. */
export interface OrderConfirmation {
  id: string
  /** Referencia de reserva de la aerolínea (PNR). */
  bookingReference: string
  totalAmount: number
  currency: string
  passengerCount: number
}

/**
 * Reserva guardada en el servidor para poder recuperarla después ("Mis reservas").
 * Se busca por correo + referencia. La ruta y las fechas son solo informativas
 * (no intervienen en el precio, que lo fija el proveedor).
 */
export interface StoredReservation extends OrderConfirmation {
  /** Correo de contacto con el que se hizo la reserva (clave de búsqueda). */
  email: string
  origin?: string
  destination?: string
  departureDate?: string
  returnDate?: string
  /** Fecha de creación en formato ISO. */
  createdAt: string
}
