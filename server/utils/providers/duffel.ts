// Claudia 2025-12-05: Proveedor real de Duffel (vuelos).
// Usa el token del servidor (.env). El modo test (duffel_test_...) devuelve datos
// de la aerolínea sandbox "Duffel Airways" y NO genera ningún cargo.
// El flujo es: offer_request -> offers. El mock sigue disponible como respaldo
// poniendo FLIGHT_PROVIDER=mock.
// Docs: https://duffel.com/docs/api/offer-requests

import type { BaggageOption } from '../pricingRules'
import { buildAviasalesSearchUrl } from './affiliate'

const DUFFEL_API = 'https://api.duffel.com'
const API_VERSION = 'v2'
const LAST_MINUTE_WINDOW_DAYS = 7

// --- Tipos mínimos de la respuesta de Duffel (solo lo que consumimos) ---

interface DuffelPlace {
  iata_code: string | null
  name: string | null
  city_name: string | null
}

interface DuffelCarrier {
  iata_code: string | null
  name: string | null
}

interface DuffelSegment {
  origin: DuffelPlace
  destination: DuffelPlace
  departing_at: string
  arriving_at: string
  duration: string | null
  marketing_carrier: DuffelCarrier | null
  marketing_carrier_flight_number: string | null
}

interface DuffelSlice {
  duration: string | null
  segments: DuffelSegment[]
}

interface DuffelOffer {
  id: string
  total_amount: string
  total_currency: string
  slices: DuffelSlice[]
}

interface DuffelResponse {
  data: {
    id: string
    offers: DuffelOffer[]
  }
  errors?: { title?: string; message?: string }[]
}

// --- Tipos de Duffel para lugares, servicios y pagos (herramientas del agente) ---

interface DuffelPlaceSuggestion {
  type: 'airport' | 'city'
  iata_code: string | null
  iata_country_code: string | null
  name: string | null
  city_name: string | null
  latitude: number | null
  longitude: number | null
}

interface DuffelAvailableService {
  id: string
  type: string
  total_amount: string
  total_currency: string
}

interface DuffelOfferDetail {
  id: string
  total_amount: string
  total_currency: string
  available_services?: DuffelAvailableService[]
}

interface DuffelPaymentIntent {
  id: string
  client_token: string
  amount: string
  currency: string
  status: string
}

interface DuffelOrder {
  id: string
  booking_reference: string
  total_amount: string
  total_currency: string
  passengers?: { id: string }[]
}

function daysUntil(dateStr: string): number {
  const target = new Date(`${dateStr}T00:00:00Z`).getTime()
  const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`).getTime()
  return Math.round((target - today) / 86400000)
}

/** Convierte una duración ISO 8601 de Duffel (p. ej. "PT2H30M") a minutos. */
function parseIsoDurationToMinutes(duration: string | null): number {
  if (!duration) return 0
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(duration)
  if (!match) return 0
  const days = Number(match[1] ?? 0)
  const hours = Number(match[2] ?? 0)
  const minutes = Number(match[3] ?? 0)
  return days * 1440 + hours * 60 + minutes
}

export class DuffelFlightProvider implements FlightProvider {
  readonly name = 'duffel'

  constructor(
    private readonly token: string,
    // Marker de Travelpayouts para el respaldo por afiliado (opcional).
    private readonly travelpayoutsMarker = ''
  ) {}

  async searchFlights(params: FlightSearchParams): Promise<FlightOffer[]> {
    if (!this.token) {
      throw new Error('DUFFEL_TOKEN no está configurado en el servidor.')
    }

    // Ida, y vuelta si la hay (mismo pasajero, sentido inverso).
    const slices = [
      {
        origin: params.origin,
        destination: params.destination,
        departure_date: params.departureDate
      }
    ]
    if (params.returnDate) {
      slices.push({
        origin: params.destination,
        destination: params.origin,
        departure_date: params.returnDate
      })
    }

    const body = {
      data: {
        slices,
        passengers: Array.from({ length: params.passengers }, () => ({ type: 'adult' as const })),
        cabin_class: params.cabin
      }
    }

    let response: DuffelResponse
    try {
      response = await $fetch<DuffelResponse>(
        `${DUFFEL_API}/air/offer_requests?return_offers=true&supplier_timeout=10000`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.token}`,
            'Duffel-Version': API_VERSION,
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body
        }
      )
    } catch (error) {
      throw new Error(this.describeError(error))
    }

    const isLastMinute = daysUntil(params.departureDate) <= LAST_MINUTE_WINDOW_DAYS
    const offers = (response.data?.offers ?? []).map(offer => this.toOffer(offer, params, isLastMinute))

    // Orden por mejor precio (lo que el usuario espera ver primero).
    return offers.sort((a, b) => a.totalAmount - b.totalAmount)
  }

  /**
   * Respaldo por afiliado: si Duffel no devuelve ninguna oferta, construimos el
   * mismo enlace de búsqueda en Aviasales (con nuestro marker) para no dejar al
   * usuario sin salida. Se usa desde flightSearch y el agente cuando count = 0.
   */
  buildSearchUrl(params: FlightSearchParams): string {
    return buildAviasalesSearchUrl(params, this.travelpayoutsMarker)
  }

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      'Duffel-Version': API_VERSION,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    }
  }

  /**
   * Aeropuertos a `radiusKm` km del aeropuerto indicado (incluye el original).
   * Usa el endpoint de sugerencias de Duffel con lat/lng + rad (en metros).
   */
  async nearbyAirports(iata: string, radiusKm = 200): Promise<string[]> {
    try {
      const resolved = await $fetch<{ data: DuffelPlaceSuggestion[] }>(
        `${DUFFEL_API}/places/suggestions?query=${encodeURIComponent(iata)}`,
        { headers: this.headers() }
      )
      const place =
        resolved.data?.find(suggestion => suggestion.iata_code === iata) ?? resolved.data?.[0]
      if (!place?.latitude || !place?.longitude) return [iata]

      const nearby = await $fetch<{ data: DuffelPlaceSuggestion[] }>(
        `${DUFFEL_API}/places/suggestions?lat=${place.latitude}&lng=${place.longitude}&rad=${radiusKm * 1000}`,
        { headers: this.headers() }
      )
      const codes = (nearby.data ?? [])
        .filter(suggestion => suggestion.type === 'airport' && suggestion.iata_code)
        .map(suggestion => suggestion.iata_code as string)

      // El aeropuerto original siempre primero; luego los cercanos sin repetir.
      return [iata, ...codes.filter(code => code !== iata)]
    } catch {
      // Si el endpoint falla, seguimos solo con el aeropuerto original.
      return [iata]
    }
  }

  /**
   * Ciudades y aeropuertos que coinciden con el texto buscado (autocompletado).
   * Duffel indexa por nombres en inglés/romanizados, así que "italy" o "naples"
   * funcionan bien; los nombres locales los cubre la lista curada como respaldo.
   */
  async suggestPlaces(query: string, limit = 8): Promise<Airport[]> {
    const q = query.trim()
    if (!this.token || q.length < 2) return []

    let response: { data?: DuffelPlaceSuggestion[] }
    try {
      response = await $fetch<{ data?: DuffelPlaceSuggestion[] }>(
        `${DUFFEL_API}/places/suggestions?query=${encodeURIComponent(q)}`,
        { headers: this.headers() }
      )
    } catch {
      return []
    }

    const seen = new Set<string>()
    const places: Airport[] = []
    for (const suggestion of response.data ?? []) {
      const code = suggestion.iata_code
      if (!code || seen.has(code)) continue
      seen.add(code)
      places.push({
        code,
        city: suggestion.city_name || suggestion.name || code,
        name: suggestion.name || suggestion.city_name || code,
        country: suggestion.iata_country_code || ''
      })
      if (places.length >= limit) break
    }
    return places
  }

  /**
   * Detalle real de una oferta y, si se pide, el precio de la maleta facturada
   * más barata (available_services de tipo baggage).
   */
  async getOffer(
    offerId: string,
    withServices = false
  ): Promise<{ offer: DuffelOfferDetail; baggage: BaggageOption | null }> {
    if (!this.token) {
      throw new Error('DUFFEL_TOKEN no está configurado en el servidor.')
    }

    const query = withServices ? '?return_available_services=true' : ''
    let response: { data: DuffelOfferDetail }
    try {
      response = await $fetch<{ data: DuffelOfferDetail }>(
        `${DUFFEL_API}/air/offers/${offerId}${query}`,
        { headers: this.headers() }
      )
    } catch (error) {
      throw new Error(this.describeError(error))
    }

    const detail = response.data
    const baggage =
      (detail?.available_services ?? [])
        .filter(service => service.type === 'baggage')
        .map(service => ({
          pricePerBag: Math.round(Number.parseFloat(service.total_amount)),
          currency: service.total_currency || 'EUR'
        }))
        .filter(option => option.pricePerBag > 0)
        .sort((a, b) => a.pricePerBag - b.pricePerBag)[0] ?? null

    return { offer: detail, baggage }
  }

  /**
   * Crea un PaymentIntent de Duffel Payments (recarga el saldo para pagar
   * una oferta). NO crea ni confirma ninguna orden.
   */
  async createPaymentIntent(
    amount: number,
    currency: string
  ): Promise<{ id: string; clientToken: string; amount: string; currency: string; status: string }> {
    if (!this.token) {
      throw new Error('DUFFEL_TOKEN no está configurado en el servidor.')
    }

    let response: { data: DuffelPaymentIntent }
    try {
      response = await $fetch<{ data: DuffelPaymentIntent }>(
        `${DUFFEL_API}/payments/payment_intents`,
        {
          method: 'POST',
          headers: this.headers(),
          body: { data: { amount: amount.toFixed(2), currency } }
        }
      )
    } catch (error) {
      throw new Error(this.describeError(error))
    }

    const intent = response.data
    return {
      id: intent.id,
      clientToken: intent.client_token,
      amount: intent.amount,
      currency: intent.currency,
      status: intent.status
    }
  }

  /**
   * Crea (y paga) la orden en Duffel para una oferta y sus pasajeros.
   * En modo test el pago se hace con `balance` (saldo ilimitado); en live
   * habría que sustituirlo por el pago con tarjeta del usuario.
   */
  async createOrder(offerId: string, passengers: OrderPassenger[]): Promise<OrderConfirmation> {
    if (!this.token) {
      throw new Error('DUFFEL_TOKEN no está configurado en el servidor.')
    }

    // El importe se toma del propio Duffel (no del cliente) para evitar manipulaciones.
    const { offer } = await this.getOffer(offerId)

    const body = {
      data: {
        type: 'instant' as const,
        selected_offers: [offerId],
        passengers: passengers.map(passenger => ({
          type: 'adult' as const,
          title: passenger.title,
          given_name: passenger.givenName,
          family_name: passenger.familyName,
          born_on: passenger.bornOn,
          gender: passenger.gender,
          email: passenger.email,
          phone_number: passenger.phoneNumber
        })),
        payments: [
          {
            type: 'balance' as const,
            amount: offer.total_amount,
            currency: offer.total_currency || 'EUR'
          }
        ]
      }
    }

    let response: { data: DuffelOrder }
    try {
      response = await $fetch<{ data: DuffelOrder }>(`${DUFFEL_API}/air/orders`, {
        method: 'POST',
        headers: this.headers(),
        body
      })
    } catch (error) {
      throw new Error(this.describeError(error))
    }

    const order = response.data
    return {
      id: order.id,
      bookingReference: order.booking_reference,
      totalAmount: Math.round(Number.parseFloat(order.total_amount)),
      currency: order.total_currency || 'EUR',
      passengerCount: order.passengers?.length ?? passengers.length
    }
  }

  private toOffer(offer: DuffelOffer, params: FlightSearchParams, isLastMinute: boolean): FlightOffer {
    const totalAmount = Math.round(Number.parseFloat(offer.total_amount))
    const slices = offer.slices ?? []

    const outbound = (slices[0]?.segments ?? []).map(segment => this.toSegment(segment))
    const inbound = slices[1] ? slices[1].segments.map(segment => this.toSegment(segment)) : null

    const stops = slices.reduce(
      (sum, slice) => sum + Math.max((slice.segments?.length ?? 1) - 1, 0),
      0
    )
    const totalDurationMinutes = slices.reduce(
      (sum, slice) => sum + parseIsoDurationToMinutes(slice.duration),
      0
    )

    return {
      id: offer.id,
      provider: this.name,
      currency: offer.total_currency || 'EUR',
      totalAmount,
      pricePerPassenger: Math.round(totalAmount / params.passengers),
      isLastMinute,
      seatsLeft: null,
      stops,
      totalDurationMinutes,
      outbound,
      inbound
    }
  }

  private toSegment(segment: DuffelSegment): FlightSegment {
    const carrier = segment.marketing_carrier
    return {
      origin: segment.origin?.iata_code ?? '',
      destination: segment.destination?.iata_code ?? '',
      departureAt: segment.departing_at,
      arrivalAt: segment.arriving_at,
      carrier: carrier?.iata_code ?? '',
      carrierName: carrier?.name ?? '',
      flightNumber: segment.marketing_carrier_flight_number ?? '',
      durationMinutes: parseIsoDurationToMinutes(segment.duration)
    }
  }

  /** Devuelve un mensaje claro con el error que reporta Duffel. */
  private describeError(error: unknown): string {
    const data = (error as { data?: DuffelResponse })?.data
    const first = data?.errors?.[0]
    if (first?.message) {
      return `Duffel: ${first.message}`
    }
    return error instanceof Error ? error.message : 'Duffel no respondió correctamente.'
  }
}
