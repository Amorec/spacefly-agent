// Claudia 2025-12-05: Datos simulados realistas de vuelos.
// Permiten desarrollar y probar toda la app sin cuenta de Duffel ni coste alguno.
// Los precios son deterministas por ruta y fecha (misma búsqueda = mismo resultado),
// para que la experiencia sea coherente mientras no hay proveedor real.

const CARRIERS = [
  { code: 'IB', name: 'Iberia' },
  { code: 'VY', name: 'Vueling' },
  { code: 'FR', name: 'Ryanair' },
  { code: 'U2', name: 'easyJet' },
  { code: 'KL', name: 'KLM' },
  { code: 'AF', name: 'Air France' },
  { code: 'LH', name: 'Lufthansa' },
  { code: 'TP', name: 'TAP Air Portugal' },
  { code: 'AZ', name: 'ITA Airways' },
  { code: 'HV', name: 'Transavia' }
] as const

const CABIN_MULTIPLIER: Record<CabinClass, number> = {
  economy: 1,
  premium_economy: 1.6,
  business: 2.8,
  first: 4.5
}

const LAST_MINUTE_WINDOW_DAYS = 7

/** Hash simple y estable de una cadena a un entero positivo. */
function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** Generador pseudoaleatorio determinista (mulberry32). */
function createRng(seed: number) {
  let state = seed >>> 0
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)]!
}

function daysUntil(dateStr: string): number {
  const target = new Date(`${dateStr}T00:00:00Z`).getTime()
  const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`).getTime()
  return Math.round((target - today) / 86400000)
}

function addMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60000).toISOString()
}

export class MockFlightProvider implements FlightProvider {
  readonly name = 'mock'

  async searchFlights(params: FlightSearchParams): Promise<FlightOffer[]> {
    const rng = createRng(hashString(`${params.origin}-${params.destination}-${params.departureDate}`))

    // Distancia estimada de la ruta (60 a 780 minutos de vuelo directo).
    const baseDuration = 60 + Math.floor(rng() * 720)
    // Precio base por pasajero (39 a 520 EUR) según la ruta.
    const basePrice = 39 + Math.floor(rng() * 480)
    const cabinMultiplier = CABIN_MULTIPLIER[params.cabin]
    const isLastMinute = daysUntil(params.departureDate) <= LAST_MINUTE_WINDOW_DAYS

    const offerCount = 6 + Math.floor(rng() * 3)
    const offers: FlightOffer[] = []

    for (let i = 0; i < offerCount; i++) {
      const carrier = pick(rng, CARRIERS)
      const stops = pick(rng, [0, 0, 1, 1, 2] as const)

      // Un vuelo directo es más caro (prima de comodidad); las escalas abaratan.
      const stopsFactor = 1 - stops * 0.09
      const randomness = 0.85 + rng() * 0.3
      // Las salidas más próximas suben de precio.
      const urgencyFactor = isLastMinute ? 1.15 + (LAST_MINUTE_WINDOW_DAYS - Math.max(daysUntil(params.departureDate), 0)) * 0.03 : 1

      const pricePerPassenger = Math.max(
        19,
        Math.round(basePrice * cabinMultiplier * stopsFactor * randomness * urgencyFactor)
      )

      const outbound = this.buildLeg(rng, params.origin, params.destination, params.departureDate, carrier, stops, baseDuration)
      const inbound = params.returnDate
        ? this.buildLeg(rng, params.destination, params.origin, params.returnDate, carrier, stops, baseDuration)
        : null

      const tripMultiplier = inbound ? 1.85 : 1
      const totalAmount = Math.round(pricePerPassenger * params.passengers * tripMultiplier)

      const totalDurationMinutes =
        outbound.reduce((sum, s) => sum + s.durationMinutes, 0) +
        (inbound ? inbound.reduce((sum, s) => sum + s.durationMinutes, 0) : 0)

      const seatsLeftRoll = rng()
      const seatsLeft = seatsLeftRoll < 0.25 ? 1 + Math.floor(rng() * 5) : null

      offers.push({
        id: `mock_${params.origin}${params.destination}_${i}`,
        provider: this.name,
        currency: 'EUR',
        totalAmount,
        pricePerPassenger,
        isLastMinute,
        seatsLeft,
        stops,
        totalDurationMinutes,
        outbound,
        inbound
      })
    }

    // Orden por mejor precio (lo que el usuario espera ver primero).
    return offers.sort((a, b) => a.totalAmount - b.totalAmount)
  }

  private buildLeg(
    rng: () => number,
    origin: string,
    destination: string,
    date: string,
    carrier: { code: string; name: string },
    stops: number,
    baseDuration: number
  ): FlightSegment[] {
    const departureHour = 6 + Math.floor(rng() * 16)
    const departureMinute = Math.floor(rng() * 12) * 5
    const departureAt = new Date(
      `${date}T${String(departureHour).padStart(2, '0')}:${String(departureMinute).padStart(2, '0')}:00Z`
    ).toISOString()

    const segments: FlightSegment[] = []
    // Con escala dividimos el trayecto en tramos con una ciudad intermedia ficticia.
    const legCount = stops + 1
    let cursor = origin
    let currentTime = departureAt

    for (let i = 0; i < legCount; i++) {
      const isLast = i === legCount - 1
      const to = isLast ? destination : `${pick(rng, CARRIERS).code}${i + 1}`
      const legDuration = Math.max(45, Math.round(baseDuration / legCount))
      const arrivalAt = addMinutes(currentTime, legDuration)

      segments.push({
        origin: cursor,
        destination: to,
        departureAt: currentTime,
        arrivalAt,
        carrier: carrier.code,
        carrierName: carrier.name,
        flightNumber: `${carrier.code}${100 + Math.floor(rng() * 899)}`,
        durationMinutes: legDuration
      })

      // Espera de escala (45 a 180 min) salvo en el último tramo.
      const layover = isLast ? 0 : 45 + Math.floor(rng() * 136)
      currentTime = addMinutes(arrivalAt, layover)
      cursor = to
    }

    return segments
  }
}
