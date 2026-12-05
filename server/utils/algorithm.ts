// Claudia 2025-12-05: Algoritmo de valor del agente (2 capas).
//
// Capa 1 — Filtros: elimina ruido para que el usuario no compare basura
//          (escalas excesivas, duraciones desproporcionadas, precios atípicos).
// Capa 2 — Puntuación: da a cada oferta una nota de valor (0-100) que combina
//          precio, duración y escalas. "Barato" no siempre es "bueno".
//
// El resultado se ordena por esa nota: la mejor opción primero, sin importar
// de qué proveedor (mock o Duffel) vengan los datos.

// --- Reglas del algoritmo (fáciles de ajustar) ---
const MAX_STOPS = 3 // Más de 3 escalas no es un vuelo razonable.
const MAX_DURATION_RATIO = 2.5 // No aceptamos vuelos que tripliquen la mejor duración.
const MAX_PRICE_RATIO = 3 // Descartamos precios que tripliquen la mediana (outliers).
const MIN_OFFERS = 3 // Nunca dejamos menos de estas opciones en pantalla.

// Pesos de la nota de valor (suman 1). Precio manda, pero no lo es todo.
const WEIGHT_PRICE = 0.5
const WEIGHT_DURATION = 0.3
const WEIGHT_STOPS = 0.2

function median(values: number[]): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/** Capa 1: quita las ofertas que no merece la pena comparar. */
function filterNoise(offers: FlightOffer[]): FlightOffer[] {
  if (offers.length <= MIN_OFFERS) return offers

  const valid = offers.filter(offer => offer.totalAmount > 0 && offer.outbound.length > 0)
  if (valid.length <= MIN_OFFERS) return valid.length ? valid : offers

  const minDuration = Math.min(...valid.map(offer => offer.totalDurationMinutes))
  const durationCeiling = Math.max(minDuration * MAX_DURATION_RATIO, minDuration + 360)
  const priceCeiling = median(valid.map(offer => offer.totalAmount)) * MAX_PRICE_RATIO

  const filtered = valid.filter(
    offer =>
      offer.stops <= MAX_STOPS &&
      offer.totalDurationMinutes <= durationCeiling &&
      offer.totalAmount <= priceCeiling
  )

  // Si el filtro se pasa de listo y deja casi nada, preferimos no filtrar.
  return filtered.length >= MIN_OFFERS ? filtered : valid
}

/** Capa 2: nota de valor 0-100 (mayor = mejor relación precio/tiempo/escalas). */
function scoreOffers(offers: FlightOffer[]): FlightOffer[] {
  if (!offers.length) return offers

  const minPrice = Math.min(...offers.map(offer => offer.totalAmount)) || 1
  const minDuration = Math.min(...offers.map(offer => offer.totalDurationMinutes)) || 1
  const maxStops = Math.max(...offers.map(offer => offer.stops))

  return offers.map(offer => {
    // Ratio contra el mejor de la ruta: el más barato/rápido puntúa 100.
    const priceScore = (minPrice / Math.max(offer.totalAmount, 1)) * 100
    const durationScore = (minDuration / Math.max(offer.totalDurationMinutes, 1)) * 100
    const stopsScore = maxStops === 0 ? 100 : (1 - offer.stops / maxStops) * 100

    const valueScore = Math.round(
      WEIGHT_PRICE * priceScore + WEIGHT_DURATION * durationScore + WEIGHT_STOPS * stopsScore
    )

    return { ...offer, valueScore }
  })
}

export interface RankedOffers {
  offers: FlightOffer[]
  filteredOut: number
}

/** Aplica las dos capas y devuelve las ofertas ordenadas por nota de valor. */
export function rankOffers(offers: FlightOffer[]): RankedOffers {
  const cleaned = filterNoise(offers)
  const scored = scoreOffers(cleaned)
  scored.sort((a, b) => (b.valueScore ?? 0) - (a.valueScore ?? 0))
  return { offers: scored, filteredOut: offers.length - cleaned.length }
}
