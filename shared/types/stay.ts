// Claudia 2025-12-06: Tipos de dominio de alojamiento (Duffel Stays), compartidos
// entre app (cliente) y servidor. Se mantienen alojamiento y vuelos como productos
// SEPARADOS (no se empaquetan), para no asumir las obligaciones de organizador de
// viajes combinados de la Directiva (UE) 2015/2302.

export interface StaySearchParams {
  /** Ciudad a buscar (p. ej. "Lisboa"). Se resuelve a coordenadas en el servidor. */
  city: string
  checkInDate: string
  checkOutDate: string
  guests: number
  rooms: number
}

export interface StayOffer {
  /** search_result_id (srr_...): necesario para pedir las tarifas del alojamiento. */
  searchResultId: string
  /** accommodation_id (acc_...) estable entre búsquedas. */
  accommodationId: string
  provider: string
  name: string
  /** hotel | apartment | ... */
  type: string
  /** Estrellas del alojamiento (puede ser null). */
  rating: number | null
  reviewScore: number | null
  reviewCount: number | null
  cityName: string
  address: string
  photoUrl: string | null
  currency: string
  /** Precio total de la estancia (todas las noches, todos los huéspedes). */
  totalAmount: number
  nights: number
  /** Momento en que Duffel invalida esta disponibilidad (ISO), si lo indica. */
  availabilityExpiresAt: string | null
}

export interface StaySearchResult {
  provider: string
  city: string
  checkInDate: string
  checkOutDate: string
  nights: number
  count: number
  offers: StayOffer[]
}

export interface StayProvider {
  readonly name: string
  searchStays(params: StaySearchParams): Promise<StayOffer[]>
}
