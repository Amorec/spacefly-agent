// Claudia 2025-12-06: Proveedor de respaldo por afiliado (Aviasales / Travelpayouts).
// No emite billetes ni genera ofertas propias: entrega un enlace de búsqueda con la
// ruta y las fechas precargadas para que el usuario cierre la compra en el socio.
// Se activa con FLIGHT_PROVIDER=affiliate y TRAVELPAYOUTS_MARKER=<tu id de partner>.

/** Convierte 'AAAA-MM-DD' a 'DDMM' (formato de fecha que exige Aviasales). */
function ddmm(isoDate: string): string {
  const [, month, day] = isoDate.split('-')
  return `${day}${month}`
}

/**
 * Enlace de búsqueda en Aviasales con la ruta y fechas precargadas.
 * Formato: /search/{ORIGEN}{DDMM}{DESTINO}[{DDMM}{ORIGEN}], con tu marker de afiliado.
 * Compartido por el proveedor de afiliado y el respaldo de Duffel.
 */
export function buildAviasalesSearchUrl(params: FlightSearchParams, marker: string): string {
  const origin = params.origin.toUpperCase()
  const destination = params.destination.toUpperCase()
  let path = `${origin}${ddmm(params.departureDate)}${destination}`
  if (params.returnDate) path += `${ddmm(params.returnDate)}${origin}`

  const url = new URL(`https://www.aviasales.com/search/${path}`)
  if (marker) url.searchParams.set('marker', marker)
  return url.toString()
}

export class AffiliateFlightProvider implements FlightProvider {
  readonly name = 'affiliate'

  constructor(private readonly marker: string) {}

  // Sin ofertas propias: el respaldo viaja como enlace (ver buildSearchUrl).
  async searchFlights(_params: FlightSearchParams): Promise<FlightOffer[]> {
    return []
  }

  buildSearchUrl(params: FlightSearchParams): string {
    return buildAviasalesSearchUrl(params, this.marker)
  }
}
