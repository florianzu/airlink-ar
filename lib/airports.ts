// Helpers para parsear strings de aeropuerto. La DB guarda "Aeroparque (AEP)" o
// "San Carlos de Bariloche (BRC)" — esto extrae código + nombre para la UI.

export interface AirportLabel {
  code: string | null;
  name: string;
}

export function parseAirport(value: string): AirportLabel {
  const match = value.match(/^(.+?)\s*\(([A-Z]{3,4})\)\s*$/);
  if (match) {
    return { name: match[1].trim(), code: match[2] };
  }
  return { name: value.trim(), code: null };
}
