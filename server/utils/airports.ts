// Claudia 2025-12-05: Catálogo de aeropuertos para el autocompletado del buscador.
// Lista curada al inicio; se ampliará o se sustituirá por un dataset completo más adelante.

export const AIRPORTS: Airport[] = [
  // España
  { code: 'MAD', city: 'Madrid', name: 'Adolfo Suárez Madrid-Barajas', country: 'España' },
  { code: 'BCN', city: 'Barcelona', name: 'Josep Tarradellas El Prat', country: 'España' },
  { code: 'AGP', city: 'Málaga', name: 'Costa del Sol', country: 'España' },
  { code: 'PMI', city: 'Palma de Mallorca', name: 'Son Sant Joan', country: 'España' },
  { code: 'VLC', city: 'Valencia', name: 'Manises', country: 'España' },
  { code: 'SVQ', city: 'Sevilla', name: 'San Pablo', country: 'España' },
  { code: 'BIO', city: 'Bilbao', name: 'Loiu', country: 'España' },
  { code: 'LPA', city: 'Las Palmas', name: 'Gran Canaria', country: 'España' },
  { code: 'TFN', city: 'Tenerife', name: 'Tenerife Norte', country: 'España' },

  // Países Bajos / Bélgica
  { code: 'AMS', city: 'Ámsterdam', name: 'Schiphol', country: 'Países Bajos' },
  { code: 'RTM', city: 'Róterdam', name: 'Róterdam-La Haya', country: 'Países Bajos' },
  { code: 'EIN', city: 'Eindhoven', name: 'Eindhoven', country: 'Países Bajos' },
  { code: 'BRU', city: 'Bruselas', name: 'Bruselas-Zaventem', country: 'Bélgica' },

  // Portugal / Francia / Italia / Alemania
  { code: 'LIS', city: 'Lisboa', name: 'Humberto Delgado', country: 'Portugal' },
  { code: 'OPO', city: 'Oporto', name: 'Francisco Sá Carneiro', country: 'Portugal' },
  { code: 'CDG', city: 'París', name: 'Charles de Gaulle', country: 'Francia' },
  { code: 'ORY', city: 'París', name: 'Orly', country: 'Francia' },
  { code: 'NCE', city: 'Niza', name: 'Costa Azul', country: 'Francia' },
  { code: 'FCO', city: 'Roma', name: 'Fiumicino', country: 'Italia' },
  { code: 'MXP', city: 'Milán', name: 'Malpensa', country: 'Italia' },
  { code: 'VCE', city: 'Venecia', name: 'Marco Polo', country: 'Italia' },
  { code: 'FRA', city: 'Fráncfort', name: 'Fráncfort', country: 'Alemania' },
  { code: 'MUC', city: 'Múnich', name: 'Múnich', country: 'Alemania' },
  { code: 'BER', city: 'Berlín', name: 'Brandeburgo', country: 'Alemania' },

  // Reino Unido / Irlanda
  { code: 'LHR', city: 'Londres', name: 'Heathrow', country: 'Reino Unido' },
  { code: 'LGW', city: 'Londres', name: 'Gatwick', country: 'Reino Unido' },
  { code: 'DUB', city: 'Dublín', name: 'Dublín', country: 'Irlanda' },

  // Resto de Europa
  { code: 'ATH', city: 'Atenas', name: 'Eleftherios Venizelos', country: 'Grecia' },
  { code: 'IST', city: 'Estambul', name: 'Estambul', country: 'Turquía' },
  { code: 'ZRH', city: 'Zúrich', name: 'Zúrich', country: 'Suiza' },
  { code: 'VIE', city: 'Viena', name: 'Viena', country: 'Austria' },
  { code: 'CPH', city: 'Copenhague', name: 'Kastrup', country: 'Dinamarca' },
  { code: 'ARN', city: 'Estocolmo', name: 'Arlanda', country: 'Suecia' },
  { code: 'OSL', city: 'Oslo', name: 'Gardermoen', country: 'Noruega' },
  { code: 'WAW', city: 'Varsovia', name: 'Chopin', country: 'Polonia' },
  { code: 'PRG', city: 'Praga', name: 'Václav Havel', country: 'Chequia' },

  // América
  { code: 'JFK', city: 'Nueva York', name: 'John F. Kennedy', country: 'EE. UU.' },
  { code: 'MIA', city: 'Miami', name: 'Miami', country: 'EE. UU.' },
  { code: 'LAX', city: 'Los Ángeles', name: 'Los Ángeles', country: 'EE. UU.' },
  { code: 'CUN', city: 'Cancún', name: 'Cancún', country: 'México' },
  { code: 'MEX', city: 'Ciudad de México', name: 'Benito Juárez', country: 'México' },
  { code: 'BOG', city: 'Bogotá', name: 'El Dorado', country: 'Colombia' },
  { code: 'EZE', city: 'Buenos Aires', name: 'Ezeiza', country: 'Argentina' },
  { code: 'GRU', city: 'São Paulo', name: 'Guarulhos', country: 'Brasil' },

  // África / Asia / Oceanía
  { code: 'CMN', city: 'Casablanca', name: 'Mohammed V', country: 'Marruecos' },
  { code: 'RAK', city: 'Marrakech', name: 'Menara', country: 'Marruecos' },
  { code: 'CAI', city: 'El Cairo', name: 'El Cairo', country: 'Egipto' },
  { code: 'DXB', city: 'Dubái', name: 'Dubái', country: 'EAU' },
  { code: 'DOH', city: 'Doha', name: 'Hamad', country: 'Catar' },
  { code: 'SIN', city: 'Singapur', name: 'Changi', country: 'Singapur' },
  { code: 'BKK', city: 'Bangkok', name: 'Suvarnabhumi', country: 'Tailandia' },
  { code: 'NRT', city: 'Tokio', name: 'Narita', country: 'Japón' },
  { code: 'SYD', city: 'Sídney', name: 'Kingsford Smith', country: 'Australia' }
]

export function findAirport(code: string): Airport | undefined {
  return AIRPORTS.find(a => a.code === code.toUpperCase())
}

/** Minúsculas y sin acentos, para que "milan" encuentre "Milán". */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function searchAirports(query: string, limit = 8): Airport[] {
  const q = normalizeText(query.trim())
  if (!q) return AIRPORTS.slice(0, limit)
  return AIRPORTS.filter(
    a =>
      normalizeText(a.code).includes(q) ||
      normalizeText(a.city).includes(q) ||
      normalizeText(a.name).includes(q) ||
      normalizeText(a.country).includes(q)
  ).slice(0, limit)
}
