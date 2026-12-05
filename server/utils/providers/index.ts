// Claudia 2025-12-05: Selección del proveedor de vuelos según configuración del servidor.
// La app nunca decide el proveedor desde el cliente.

import { MockFlightProvider } from './mock'
import { DuffelFlightProvider } from './duffel'

export function getFlightProvider(): FlightProvider {
  const config = useRuntimeConfig()

  if (config.flightProvider === 'duffel') {
    return new DuffelFlightProvider(config.duffelToken as string)
  }

  return new MockFlightProvider()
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
