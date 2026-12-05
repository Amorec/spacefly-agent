// Claudia 2025-12-05: Selección del proveedor de vuelos según configuración del servidor.
// La app nunca decide el proveedor desde el cliente.

import { MockFlightProvider } from './mock'
import { DuffelFlightProvider } from './duffel'
import { DuffelStaysProvider } from './duffelStays'

export function getFlightProvider(): FlightProvider {
  const config = useRuntimeConfig()

  if (config.flightProvider === 'duffel') {
    return new DuffelFlightProvider(config.duffelToken as string)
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
