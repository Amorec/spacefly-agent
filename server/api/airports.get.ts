// Claudia 2025-12-06: Endpoint de aeropuertos para el autocompletado del buscador.
// Combina la lista curada local (nombres en español y países) con la búsqueda
// real de lugares de Duffel (ciudades de todo el mundo, nombres en inglés).
// Así "italia" o "milán" encuentran resultados locales y "naples" o "florence"
// encuentran ciudades reales vía Duffel.

export default defineEventHandler(async (event): Promise<{ airports: Airport[] }> => {
  const { q } = getQuery(event)
  const query = typeof q === 'string' ? q : ''

  const local = searchAirports(query)

  // Proveedor de lugares: independiente del modo de vuelos, para no degradar
  // el autocompletado cuando FLIGHT_PROVIDER=affiliate.
  const provider = getPlacesProvider()
  if (!provider || query.trim().length < 2) {
    return { airports: local.slice(0, 8) }
  }

  const remoteAll = await provider.suggestPlaces(query).catch(() => [])

  // Duffel hace coincidencias difusas y a veces cuela resultados sin relación
  // (p. ej. "roma" → Koror). Si hay coincidencias reales por nombre, nos
  // quedamos solo con ellas; si no (búsquedas por país como "italy"), las
  // dejamos todas para no vaciar la lista.
  const needle = normalizeText(query.trim())
  const matches = remoteAll.filter(airport =>
    normalizeText(`${airport.code}${airport.city}${airport.name}`).includes(needle)
  )
  const remote = matches.length ? matches : remoteAll

  const seen = new Set(local.map(airport => airport.code))
  const merged = [...local, ...remote.filter(airport => !seen.has(airport.code))]

  return { airports: merged.slice(0, 8) }
})
