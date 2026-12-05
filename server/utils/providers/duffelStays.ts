// Claudia 2025-12-06: Proveedor real de Duffel Stays (alojamiento).
// Usa el mismo token y la misma cuenta que los vuelos (Duffel Payments/KYC).
// Requiere que Duffel haya concedido acceso a la API de Stays a la organización.
// El flujo documentado es: search -> fetch_all_rates -> quote -> booking.
// Aquí solo se implementa la BÚSQUEDA (search), que es lo que necesita el agente.
// Docs: https://duffel.com/docs/guides/getting-started-with-stays

const DUFFEL_API = 'https://api.duffel.com'
const API_VERSION = 'v2'
// Radio de búsqueda alrededor de las coordenadas de la ciudad (km).
const SEARCH_RADIUS_KM = 5

// --- Tipos mínimos de la respuesta de Duffel Stays (solo lo que consumimos) ---

interface DuffelStayAddress {
  line_one?: string | null
  postal_code?: string | null
  city_name?: string | null
  country_code?: string | null
}

interface DuffelStayAccommodation {
  id: string
  name: string
  type: string | null
  rating: number | null
  review_score: number | null
  review_count: number | null
  photos?: { url: string }[] | null
  location?: {
    address?: DuffelStayAddress | null
  } | null
}

interface DuffelStayResult {
  id: string
  check_in_date: string
  check_out_date: string
  expires_at?: string | null
  cheapest_rate_total_amount: string
  cheapest_rate_currency: string
  accommodation: DuffelStayAccommodation
}

interface DuffelStaySearchResponse {
  data?: {
    results?: DuffelStayResult[]
  }
  errors?: { title?: string; message?: string }[]
}

interface DuffelPlaceSuggestion {
  latitude: number | null
  longitude: number | null
}

/** Nº de noches entre dos fechas AAAA-MM-DD. */
function nightsBetween(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00Z`).getTime()
  const end = new Date(`${checkOut}T00:00:00Z`).getTime()
  return Math.max(Math.round((end - start) / 86400000), 1)
}

export class DuffelStaysProvider implements StayProvider {
  readonly name = 'duffel'

  constructor(private readonly token: string) {}

  async searchStays(params: StaySearchParams): Promise<StayOffer[]> {
    if (!this.token) {
      throw new Error('DUFFEL_TOKEN no está configurado en el servidor.')
    }

    const coords = await this.resolveCoordinates(params.city)
    if (!coords) {
      throw new Error(`No he podido localizar "${params.city}". Prueba con otra ciudad.`)
    }

    const nights = nightsBetween(params.checkInDate, params.checkOutDate)
    const body = {
      data: {
        check_in_date: params.checkInDate,
        check_out_date: params.checkOutDate,
        rooms: params.rooms,
        guests: Array.from({ length: params.guests }, () => ({ type: 'adult' as const })),
        location: {
          radius: SEARCH_RADIUS_KM,
          geographic_coordinates: {
            latitude: coords.latitude,
            longitude: coords.longitude
          }
        }
      }
    }

    let response: DuffelStaySearchResponse
    try {
      response = await $fetch<DuffelStaySearchResponse>(`${DUFFEL_API}/stays/search`, {
        method: 'POST',
        headers: this.headers(),
        body
      })
    } catch (error) {
      throw new Error(this.describeError(error))
    }

    const offers = (response.data?.results ?? []).map(result => this.toOffer(result, nights))

    // Orden por mejor precio total (lo que el usuario espera ver primero).
    return offers.sort((a, b) => a.totalAmount - b.totalAmount)
  }

  /** Coordenadas de una ciudad usando las sugerencias de lugares de Duffel. */
  private async resolveCoordinates(
    city: string
  ): Promise<{ latitude: number; longitude: number } | null> {
    try {
      const response = await $fetch<{ data?: DuffelPlaceSuggestion[] }>(
        `${DUFFEL_API}/places/suggestions?query=${encodeURIComponent(city)}`,
        { headers: this.headers() }
      )
      const place = (response.data ?? []).find(p => p.latitude && p.longitude)
      if (!place?.latitude || !place?.longitude) return null
      return { latitude: place.latitude, longitude: place.longitude }
    } catch {
      return null
    }
  }

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      'Duffel-Version': API_VERSION,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    }
  }

  private toOffer(result: DuffelStayResult, nights: number): StayOffer {
    const acc = result.accommodation
    const address = acc.location?.address

    return {
      searchResultId: result.id,
      accommodationId: acc.id,
      provider: this.name,
      name: acc.name,
      type: acc.type ?? 'hotel',
      rating: acc.rating ?? null,
      reviewScore: acc.review_score ?? null,
      reviewCount: acc.review_count ?? null,
      cityName: address?.city_name ?? '',
      address: [address?.line_one, address?.postal_code, address?.city_name]
        .filter(Boolean)
        .join(', '),
      photoUrl: acc.photos?.[0]?.url ?? null,
      currency: result.cheapest_rate_currency || 'EUR',
      totalAmount: Math.round(Number.parseFloat(result.cheapest_rate_total_amount)),
      nights,
      availabilityExpiresAt: result.expires_at ?? null
    }
  }

  /** Devuelve un mensaje claro con el error que reporta Duffel. */
  private describeError(error: unknown): string {
    const data = (error as { data?: DuffelStaySearchResponse })?.data
    const first = data?.errors?.[0]
    if (first?.message) {
      return `Duffel Stays: ${first.message}`
    }
    return error instanceof Error ? error.message : 'Duffel Stays no respondió correctamente.'
  }
}
