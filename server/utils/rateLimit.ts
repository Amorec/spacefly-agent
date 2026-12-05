// Claudia 2025-12-05: Limitador de peticiones en memoria.
// Protege el saldo del proveedor de vuelos y evita abusos desde el primer día.
// Nota: en producción con varias instancias se sustituirá por un almacén compartido (Redis).

const buckets = new Map<string, number[]>()

export function checkRateLimit(
  key: string,
  max = 30,
  windowMs = 60_000
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now()
  const recent = (buckets.get(key) ?? []).filter(timestamp => now - timestamp < windowMs)

  if (recent.length >= max) {
    const oldest = recent[0] ?? now
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000))
    buckets.set(key, recent)
    return { allowed: false, retryAfterSeconds }
  }

  recent.push(now)
  buckets.set(key, recent)
  return { allowed: true, retryAfterSeconds: 0 }
}
