// Claudia 2025-12-05: Reglas de precio del agente.
//
// Convierte el precio "de escaparate" en el precio REAL que paga el usuario:
// tarifa + equipaje facturado (cuando el usuario lo pide). Descarta precios
// atípicos y ordena de más barato a más caro por ese precio real.
//
// Es distinto del algoritmo de valor (algorithm.ts): aquí manda el precio,
// no la relación calidad/precio.

const MAX_PRICE_RATIO = 3 // Fuera de 3x la mediana = precio atípico (outlier).

/** Precio de una maleta facturada (por pasajero) en una oferta concreta. */
export interface BaggageOption {
  pricePerBag: number
  currency: string
}

export interface PricingOptions {
  /** true si el usuario pidió equipaje facturado. */
  includeBaggage: boolean
  /** Maletas facturadas por pasajero (por defecto 1). */
  baggagePerPassenger?: number
  /** Nº de pasajeros (para multiplicar el equipaje). */
  passengers?: number
}

function median(values: number[]): number {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/** Precio real de una oferta = tarifa + equipaje facturado (si procede). */
export function computeRealPrice(
  offer: FlightOffer,
  baggage: BaggageOption | null,
  options: PricingOptions
): number {
  if (!options.includeBaggage || !baggage) return offer.totalAmount
  const perPassenger = Math.max(1, options.baggagePerPassenger ?? 1)
  const passengers =
    options.passengers ??
    Math.max(1, Math.round(offer.totalAmount / Math.max(offer.pricePerPassenger, 1)))
  return offer.totalAmount + Math.round(baggage.pricePerBag * perPassenger * passengers)
}

/**
 * Añade `realAmount` a cada oferta, descarta outliers frente a la mediana y
 * ordena por precio real (más barato primero). Devuelve las mejores `limit`.
 *
 * `baggage` puede ser un valor fijo o una función que devuelve el equipaje de
 * cada oferta (cada aerolínea tiene su propio precio de maleta).
 */
export function rankByRealPrice(
  offers: FlightOffer[],
  baggage: BaggageOption | null | ((offer: FlightOffer) => BaggageOption | null),
  options: PricingOptions,
  limit = 3
): FlightOffer[] {
  const resolve = typeof baggage === 'function' ? baggage : () => baggage
  const priced = offers.map(offer => ({
    ...offer,
    realAmount: computeRealPrice(offer, resolve(offer), options)
  }))

  const positive = priced.filter(offer => (offer.realAmount ?? 0) > 0)
  const base = positive.length ? positive : priced
  if (!base.length) return []

  const ceiling = median(base.map(offer => offer.realAmount ?? offer.totalAmount)) * MAX_PRICE_RATIO
  const withinRange = base.filter(offer => (offer.realAmount ?? offer.totalAmount) <= ceiling)
  const result = withinRange.length ? withinRange : base

  return result
    .sort((a, b) => (a.realAmount ?? 0) - (b.realAmount ?? 0))
    .slice(0, limit)
}
