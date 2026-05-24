import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Flight, Aircraft, Profile, LicenseType } from '@/lib/types/database';

// Resultado enriquecido de un vuelo con datos del piloto, avión y verificación.
export interface FlightWithDetails extends Flight {
  pilot: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'rating_avg' | 'rating_count' | 'completed_flights'> | null;
  aircraft: Pick<Aircraft, 'id' | 'model' | 'registration' | 'seats' | 'base_airport'> | null;
  pilot_verification: {
    verified: boolean;
    license_type: LicenseType | null;
  };
}

export interface FlightFilters {
  origin?: string;
  destination?: string;
  /** Solo vuelos con departure_at >= esta fecha (YYYY-MM-DD). */
  fromDate?: string;
  /** Buscar en origin, destination y notes. */
  search?: string;
  /** Solo pilotos con al menos una credencial verified=true. */
  onlyVerified?: boolean;
}

// Trae los vuelos abiertos a futuro con asientos disponibles, filtrados.
// El piloto se trae via join FK (flights → profiles).
// Las credenciales se traen aparte y se mergean (Supabase no permite múltiples
// joins sobre la misma relación FK fácilmente).
export async function getFlights(filters: FlightFilters = {}): Promise<FlightWithDetails[]> {
  const supabase = createClient();

  let query = supabase
    .from('flights')
    .select(
      `
        id, pilot_id, aircraft_id, origin, destination, departure_at,
        seats_total, seats_available, price_per_seat, status, notes, created_at,
        pilot:profiles!flights_pilot_id_fkey (
          id, full_name, avatar_url, rating_avg, rating_count, completed_flights
        ),
        aircraft:aircraft!flights_aircraft_id_fkey (
          id, model, registration, seats, base_airport
        )
      `
    )
    .eq('status', 'open')
    .gt('seats_available', 0)
    .gte('departure_at', new Date().toISOString())
    .order('departure_at', { ascending: true });

  if (filters.origin) {
    query = query.ilike('origin', `%${filters.origin}%`);
  }
  if (filters.destination) {
    query = query.ilike('destination', `%${filters.destination}%`);
  }
  if (filters.fromDate) {
    query = query.gte('departure_at', `${filters.fromDate}T00:00:00`);
  }
  if (filters.search) {
    const s = filters.search.replace(/[%,]/g, '');
    query = query.or(`origin.ilike.%${s}%,destination.ilike.%${s}%,notes.ilike.%${s}%`);
  }

  const { data: flights, error } = await query;
  if (error) {
    console.error('[getFlights]', error);
    return [];
  }
  if (!flights || flights.length === 0) return [];

  // Trae el estado de verificación de los pilotos involucrados en un solo round-trip.
  const pilotIds = Array.from(new Set(flights.map((f) => f.pilot_id)));
  const { data: credentials } = await supabase
    .from('pilot_credentials')
    .select('user_id, license_type, verified')
    .in('user_id', pilotIds);

  // Si un piloto tiene comercial verificada gana sobre privada (badge "Verificado comercial").
  const verifMap = new Map<string, { verified: boolean; license_type: LicenseType | null }>();
  for (const c of credentials ?? []) {
    const existing = verifMap.get(c.user_id);
    if (!existing || (c.license_type === 'commercial' && c.verified)) {
      verifMap.set(c.user_id, { verified: c.verified, license_type: c.license_type });
    }
  }

  const enriched = flights.map((f) => ({
    ...f,
    pilot_verification: verifMap.get(f.pilot_id) ?? { verified: false, license_type: null }
  })) as FlightWithDetails[];

  // Filtro client-side de "solo verificados" — se podría empujar a SQL con un IN
  // sobre pilot_ids verificados, pero para MVP no agrega mucho.
  if (filters.onlyVerified) {
    return enriched.filter((f) => f.pilot_verification.verified);
  }

  return enriched;
}

// Trae un vuelo individual con sus detalles. Devuelve null si no existe o no
// pasa la RLS.
export async function getFlightById(id: string): Promise<FlightWithDetails | null> {
  const supabase = createClient();
  const { data: flight } = await supabase
    .from('flights')
    .select(
      `
        id, pilot_id, aircraft_id, origin, destination, departure_at,
        seats_total, seats_available, price_per_seat, status, notes, created_at,
        pilot:profiles!flights_pilot_id_fkey (
          id, full_name, avatar_url, rating_avg, rating_count, completed_flights
        ),
        aircraft:aircraft!flights_aircraft_id_fkey (
          id, model, registration, seats, base_airport, hourly_cost
        )
      `
    )
    .eq('id', id)
    .single();

  if (!flight) return null;

  const { data: credentials } = await supabase
    .from('pilot_credentials')
    .select('license_type, verified')
    .eq('user_id', flight.pilot_id);

  const verified = credentials?.find((c) => c.verified);
  return {
    ...flight,
    pilot_verification: {
      verified: !!verified,
      license_type: verified?.license_type ?? null
    }
  } as FlightWithDetails;
}
