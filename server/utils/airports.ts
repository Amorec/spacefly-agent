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
  { code: 'SYD', city: 'Sídney', name: 'Kingsford Smith', country: 'Australia' },

  // Claudia 2025-12-06: ampliación con destinos habituales de ocio.
  // El agente solo puede devolver códigos que estén en esta lista; por eso
  // incluimos los aeropuertos más pedidos (Palermo, Nápoles, etc.).

  // España (más)
  { code: 'ALC', city: 'Alicante', name: 'Alicante-Elche', country: 'España' },
  { code: 'IBZ', city: 'Ibiza', name: 'Ibiza', country: 'España' },
  { code: 'MAH', city: 'Menorca', name: 'Menorca', country: 'España' },
  { code: 'TFS', city: 'Tenerife', name: 'Tenerife Sur', country: 'España' },
  { code: 'FUE', city: 'Fuerteventura', name: 'Fuerteventura', country: 'España' },
  { code: 'ACE', city: 'Lanzarote', name: 'Lanzarote', country: 'España' },
  { code: 'SCQ', city: 'Santiago de Compostela', name: 'Rosalía de Castro', country: 'España' },
  { code: 'OVD', city: 'Asturias', name: 'Asturias', country: 'España' },
  { code: 'SDR', city: 'Santander', name: 'Seve Ballesteros', country: 'España' },
  { code: 'ZAZ', city: 'Zaragoza', name: 'Zaragoza', country: 'España' },
  { code: 'LEI', city: 'Almería', name: 'Almería', country: 'España' },
  { code: 'XRY', city: 'Jerez', name: 'Jerez', country: 'España' },
  { code: 'GRO', city: 'Girona', name: 'Girona-Costa Brava', country: 'España' },
  { code: 'REU', city: 'Reus', name: 'Reus', country: 'España' },
  { code: 'VGO', city: 'Vigo', name: 'Peinador', country: 'España' },

  // Italia (más)
  { code: 'PMO', city: 'Palermo', name: 'Falcone-Borsellino', country: 'Italia' },
  { code: 'CTA', city: 'Catania', name: 'Fontanarossa', country: 'Italia' },
  { code: 'NAP', city: 'Nápoles', name: 'Capodichino', country: 'Italia' },
  { code: 'FLR', city: 'Florencia', name: 'Peretola', country: 'Italia' },
  { code: 'PSA', city: 'Pisa', name: 'Galileo Galilei', country: 'Italia' },
  { code: 'BLQ', city: 'Bolonia', name: 'Marconi', country: 'Italia' },
  { code: 'TRN', city: 'Turín', name: 'Caselle', country: 'Italia' },
  { code: 'BRI', city: 'Bari', name: 'Karol Wojtyla', country: 'Italia' },
  { code: 'BDS', city: 'Bríndisi', name: 'Papola Casale', country: 'Italia' },
  { code: 'SUF', city: 'Lamezia Terme', name: 'Lamezia Terme', country: 'Italia' },
  { code: 'CAG', city: 'Cagliari', name: 'Elmas', country: 'Italia' },
  { code: 'OLB', city: 'Olbia', name: 'Costa Smeralda', country: 'Italia' },
  { code: 'VRN', city: 'Verona', name: 'Villafranca', country: 'Italia' },
  { code: 'BGY', city: 'Bérgamo', name: 'Il Caravaggio', country: 'Italia' },
  { code: 'GOA', city: 'Génova', name: 'Cristoforo Colombo', country: 'Italia' },
  { code: 'TRS', city: 'Trieste', name: 'Ronchi dei Legionari', country: 'Italia' },
  { code: 'RMI', city: 'Rímini', name: 'Federico Fellini', country: 'Italia' },

  // Grecia (más)
  { code: 'SKG', city: 'Salónica', name: 'Makedonia', country: 'Grecia' },
  { code: 'HER', city: 'Heraclión', name: 'Nikos Kazantzakis', country: 'Grecia' },
  { code: 'RHO', city: 'Rodas', name: 'Diagoras', country: 'Grecia' },
  { code: 'CFU', city: 'Corfú', name: 'Ioannis Kapodistrias', country: 'Grecia' },
  { code: 'KGS', city: 'Cos', name: 'Kos', country: 'Grecia' },
  { code: 'JTR', city: 'Santorini', name: 'Santorini', country: 'Grecia' },
  { code: 'JMK', city: 'Miconos', name: 'Miconos', country: 'Grecia' },
  { code: 'CHQ', city: 'Chania', name: 'Chania', country: 'Grecia' },

  // Portugal (más)
  { code: 'FAO', city: 'Faro', name: 'Faro', country: 'Portugal' },
  { code: 'FNC', city: 'Funchal', name: 'Cristiano Ronaldo', country: 'Portugal' },
  { code: 'PDL', city: 'Ponta Delgada', name: 'João Paulo II', country: 'Portugal' },

  // Francia (más)
  { code: 'MRS', city: 'Marsella', name: 'Provenza', country: 'Francia' },
  { code: 'LYS', city: 'Lyon', name: 'Saint-Exupéry', country: 'Francia' },
  { code: 'TLS', city: 'Toulouse', name: 'Blagnac', country: 'Francia' },
  { code: 'BOD', city: 'Burdeos', name: 'Mérignac', country: 'Francia' },
  { code: 'NTE', city: 'Nantes', name: 'Atlantique', country: 'Francia' },
  { code: 'MPL', city: 'Montpellier', name: 'Montpellier', country: 'Francia' },
  { code: 'BIA', city: 'Bastia', name: 'Poretta', country: 'Francia' },
  { code: 'AJA', city: 'Ajaccio', name: 'Campo dell Oro', country: 'Francia' },

  // Alemania / Austria / Suiza (más)
  { code: 'DUS', city: 'Düsseldorf', name: 'Düsseldorf', country: 'Alemania' },
  { code: 'HAM', city: 'Hamburgo', name: 'Helmut Schmidt', country: 'Alemania' },
  { code: 'CGN', city: 'Colonia', name: 'Köln/Bonn', country: 'Alemania' },
  { code: 'STR', city: 'Stuttgart', name: 'Stuttgart', country: 'Alemania' },
  { code: 'NUE', city: 'Núremberg', name: 'Núremberg', country: 'Alemania' },
  { code: 'SZG', city: 'Salzburgo', name: 'W. A. Mozart', country: 'Austria' },
  { code: 'GVA', city: 'Ginebra', name: 'Ginebra', country: 'Suiza' },
  { code: 'BSL', city: 'Basilea', name: 'EuroAirport', country: 'Suiza' },

  // Reino Unido / Irlanda (más)
  { code: 'MAN', city: 'Mánchester', name: 'Mánchester', country: 'Reino Unido' },
  { code: 'EDI', city: 'Edimburgo', name: 'Edimburgo', country: 'Reino Unido' },
  { code: 'GLA', city: 'Glasgow', name: 'Glasgow', country: 'Reino Unido' },
  { code: 'BRS', city: 'Bristol', name: 'Bristol', country: 'Reino Unido' },
  { code: 'BHX', city: 'Birmingham', name: 'Birmingham', country: 'Reino Unido' },
  { code: 'ORK', city: 'Cork', name: 'Cork', country: 'Irlanda' },

  // Nórdicos / Países Bajos (más)
  { code: 'HEL', city: 'Helsinki', name: 'Vantaa', country: 'Finlandia' },
  { code: 'BGO', city: 'Bergen', name: 'Flesland', country: 'Noruega' },
  { code: 'GOT', city: 'Gotemburgo', name: 'Landvetter', country: 'Suecia' },
  { code: 'BLL', city: 'Billund', name: 'Billund', country: 'Dinamarca' },

  // Este de Europa (más)
  { code: 'BUD', city: 'Budapest', name: 'Ferenc Liszt', country: 'Hungría' },
  { code: 'OTP', city: 'Bucarest', name: 'Otopeni', country: 'Rumanía' },
  { code: 'SOF', city: 'Sofía', name: 'Sofía', country: 'Bulgaria' },
  { code: 'BEG', city: 'Belgrado', name: 'Nikola Tesla', country: 'Serbia' },
  { code: 'ZAG', city: 'Zagreb', name: 'Franjo Tuđman', country: 'Croacia' },
  { code: 'SPU', city: 'Split', name: 'Split', country: 'Croacia' },
  { code: 'DBV', city: 'Dubrovnik', name: 'Dubrovnik', country: 'Croacia' },
  { code: 'LJU', city: 'Liubliana', name: 'Jože Pučnik', country: 'Eslovenia' },
  { code: 'TIA', city: 'Tirana', name: 'Nënë Tereza', country: 'Albania' },
  { code: 'SKP', city: 'Skopie', name: 'Skopie', country: 'Macedonia del Norte' },

  // Turquía (más)
  { code: 'AYT', city: 'Antalya', name: 'Antalya', country: 'Turquía' },
  { code: 'ADB', city: 'Esmirna', name: 'Adnan Menderes', country: 'Turquía' },
  { code: 'DLM', city: 'Dalaman', name: 'Dalaman', country: 'Turquía' },

  // África (más)
  { code: 'TUN', city: 'Túnez', name: 'Túnez-Cartago', country: 'Túnez' },
  { code: 'DJE', city: 'Djerba', name: 'Djerba-Zarzis', country: 'Túnez' },
  { code: 'AGA', city: 'Agadir', name: 'Al Massira', country: 'Marruecos' },
  { code: 'SSH', city: 'Sharm el-Sheij', name: 'Sharm el-Sheij', country: 'Egipto' },
  { code: 'HRG', city: 'Hurgada', name: 'Hurgada', country: 'Egipto' },

  // Oriente Medio / Asia (más)
  { code: 'TLV', city: 'Tel Aviv', name: 'Ben Gurión', country: 'Israel' },
  { code: 'AUH', city: 'Abu Dabi', name: 'Zayed', country: 'EAU' },
  { code: 'MLE', city: 'Malé', name: 'Velana', country: 'Maldivas' },
  { code: 'DPS', city: 'Bali', name: 'Ngurah Rai', country: 'Indonesia' },
  { code: 'KUL', city: 'Kuala Lumpur', name: 'KLIA', country: 'Malasia' },
  { code: 'HKG', city: 'Hong Kong', name: 'Hong Kong', country: 'Hong Kong' },
  { code: 'ICN', city: 'Seúl', name: 'Incheon', country: 'Corea del Sur' },
  { code: 'PVG', city: 'Shanghái', name: 'Pudong', country: 'China' },
  { code: 'KIX', city: 'Osaka', name: 'Kansai', country: 'Japón' },
  { code: 'DEL', city: 'Delhi', name: 'Indira Gandhi', country: 'India' },
  { code: 'BOM', city: 'Bombay', name: 'Chhatrapati Shivaji', country: 'India' },
  { code: 'HAN', city: 'Hanói', name: 'Noi Bai', country: 'Vietnam' },
  { code: 'SGN', city: 'Ho Chi Minh', name: 'Tan Son Nhat', country: 'Vietnam' },
  { code: 'MNL', city: 'Manila', name: 'Ninoy Aquino', country: 'Filipinas' },

  // América (más)
  { code: 'YYZ', city: 'Toronto', name: 'Pearson', country: 'Canadá' },
  { code: 'YUL', city: 'Montreal', name: 'Trudeau', country: 'Canadá' },
  { code: 'ORD', city: 'Chicago', name: "O'Hare", country: 'EE. UU.' },
  { code: 'SFO', city: 'San Francisco', name: 'San Francisco', country: 'EE. UU.' },
  { code: 'IAD', city: 'Washington', name: 'Dulles', country: 'EE. UU.' },
  { code: 'BOS', city: 'Boston', name: 'Logan', country: 'EE. UU.' },
  { code: 'MCO', city: 'Orlando', name: 'Orlando', country: 'EE. UU.' },
  { code: 'LAS', city: 'Las Vegas', name: 'Harry Reid', country: 'EE. UU.' },
  { code: 'ATL', city: 'Atlanta', name: 'Hartsfield-Jackson', country: 'EE. UU.' },
  { code: 'PUJ', city: 'Punta Cana', name: 'Punta Cana', country: 'Rep. Dominicana' },
  { code: 'HAV', city: 'La Habana', name: 'José Martí', country: 'Cuba' },
  { code: 'GIG', city: 'Río de Janeiro', name: 'Galeão', country: 'Brasil' },
  { code: 'LIM', city: 'Lima', name: 'Jorge Chávez', country: 'Perú' },
  { code: 'SCL', city: 'Santiago de Chile', name: 'Arturo Merino Benítez', country: 'Chile' },
  { code: 'UIO', city: 'Quito', name: 'Mariscal Sucre', country: 'Ecuador' },
  { code: 'MVD', city: 'Montevideo', name: 'Carrasco', country: 'Uruguay' },
  { code: 'PTY', city: 'Panamá', name: 'Tocumen', country: 'Panamá' },
  { code: 'SJO', city: 'San José', name: 'Juan Santamaría', country: 'Costa Rica' },
  { code: 'GUA', city: 'Guatemala', name: 'La Aurora', country: 'Guatemala' },

  // Oceanía (más)
  { code: 'MEL', city: 'Melbourne', name: 'Tullamarine', country: 'Australia' },
  { code: 'BNE', city: 'Brisbane', name: 'Brisbane', country: 'Australia' },
  { code: 'AKL', city: 'Auckland', name: 'Auckland', country: 'Nueva Zelanda' }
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
