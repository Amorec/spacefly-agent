// Claudia 2025-12-05: Búsqueda de vuelos reutilizable.
// La usan tanto el endpoint /api/flights/search como el agente conversacional,
// para que exista una única fuente de verdad (proveedor + algoritmo).

import { rememberHotDeals } from './agentTools'

export async function runFlightSearch(params: FlightSearchParams): Promise<FlightSearchResult> {
  const provider = getFlightProvider()
  const rawOffers = await provider.searchFlights(params)
  // El algoritmo (filtros + puntuación) decide el orden: la mejor opción primero.
  const { offers, filteredOut } = rankOffers(rawOffers)
  // Alimenta el radar de ofertas calientes (caché 2 h) sin romper la respuesta.
  await rememberHotDeals(params, offers).catch(() => {})
  const result: FlightSearchResult = {
    provider: provider.name,
    currency: 'EUR',
    count: offers.length,
    lastMinuteCount: offers.filter(offer => offer.isLastMinute).length,
    filteredOut,
    offers
  }
  // Respaldo: si no hay ofertas propias (p. ej. el afiliado, o Duffel sin
  // resultados), añade un enlace de búsqueda en el socio para no dejar al
  // usuario sin salida.
  if (offers.length === 0 && provider.buildSearchUrl) {
    result.fallbackUrl = provider.buildSearchUrl(params)
  }
  return result
}
