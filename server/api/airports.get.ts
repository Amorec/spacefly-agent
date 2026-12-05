// Claudia 2025-12-05: Endpoint de aeropuertos para el autocompletado del buscador.

export default defineEventHandler(event => {
  const { q } = getQuery(event)
  return {
    airports: searchAirports(typeof q === 'string' ? q : '')
  }
})
