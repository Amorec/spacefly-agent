// Claudia 2025-12-05: Selección del proveedor de vuelos según configuración del servidor.
// La app nunca decide el proveedor desde el cliente.

import { MockFlightProvider } from './mock'
import { DuffelFlightProvider } from './duffel'
import { DuffelStaysProvider } from './duffelStays'
import { AffiliateFlightProvider } from './affiliate'

export function getFlightProvider(): FlightProvider {
  const config = useRuntimeConfig()

  if (config.flightProvider === 'duffel') {
    return new DuffelFlightProvider(config.duffelToken as string, config.travelpayoutsMarker as string)
  }

  // Respaldo por afiliado: sin ofertas propias, enlace de búsqueda al socio.
  if (config.flightProvider === 'affiliate') {
    return new AffiliateFlightProvider(config.travelpayoutsMarker as string)
  }

  return new MockFlightProvider()
}

/**
 * Proveedor de alojamiento (Duffel Stays). Usa el mismo token que los vuelos, pero
 * solo funciona si Duffel ha concedido acceso a la API de Stays a la organización.
 * Si aún no hay acceso, las llamadas devolverán un error claro desde Duffel.
 */
export function getStaysProvider(): StayProvider | null {
  const config = useRuntimeConfig()
  if (config.duffelToken) {
    return new DuffelStaysProvider(config.duffelToken as string)
  }
  return null
}

/**
 * Devuelve el proveedor de Duffel si está configurado, o null (p. ej. en modo mock).
 * Lo usan las herramientas del agente que son específicas de Duffel (radio,
 * equipaje, pagos).
 */
export function getDuffelProvider(): DuffelFlightProvider | null {
  const config = useRuntimeConfig()
  if (config.flightProvider === 'duffel') {
    return new DuffelFlightProvider(config.duffelToken as string)
  }
  return null
}

/**
 * Proveedor de lugares (autocompletado de aeropuertos). A diferencia de
 * getDuffelProvider(), NO depende del modo: solo necesita que exista un token
 * de Duffel. Así el buscador conserva el autocompletado global (ciudades de
 * todo el mundo) también cuando FLIGHT_PROVIDER=affiliate.
 */
export function getPlacesProvider(): DuffelFlightProvider | null {
  const config = useRuntimeConfig()
  if (config.duffelToken) {
    return new DuffelFlightProvider(config.duffelToken as string)
  }
  return null
}

/**
 * Interruptor único de Duffel, ligado a la env FLIGHT_PROVIDER.
 * Mientras no sea 'duffel' (p. ej. respaldo 'affiliate'), las capacidades
 * exclusivas de Duffel —como preparar el pago— quedan desactivadas.
 * El día que Duffel entre en producción basta con poner FLIGHT_PROVIDER=duffel
 * y se reactivan solas, sin tocar código.
 */
export function isDuffelEnabled(): boolean {
  return useRuntimeConfig().flightProvider === 'duffel'
}
