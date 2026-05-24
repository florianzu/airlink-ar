import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Aircraft, AircraftRental, Profile } from '@/lib/types/database';

// Resultado enriquecido de un alquiler: dueño + avión.
export interface RentalWithDetails extends AircraftRental {
  owner: Pick<
    Profile,
    'id' | 'full_name' | 'avatar_url' | 'rating_avg' | 'rating_count' | 'completed_flights' | 'phone'
  > | null;
  aircraft: Pick<Aircraft, 'id' | 'model' | 'registration' | 'seats' | 'base_airport' | 'hourly_cost'> | null;
}

export interface RentalFilters {
  /** Busca en location, aircraft.model, aircraft.registration, notes. */
  search?: string;
  /** Filtro por substring en location. */
  location?: string;
  /** 'price_asc' | 'price_desc' | 'newest' */
  sort?: 'price_asc' | 'price_desc' | 'newest';
  /** Si true incluye no disponibles (default: false). */
  includeUnavailable?: boolean;
}

const RENTAL_SELECT = `
  id, owner_id, aircraft_id, hourly_price, daily_price, location, available, notes, created_at,
  owner:profiles!aircraft_rentals_owner_id_fkey (
    id, full_name, avatar_url, rating_avg, rating_count, completed_flights, phone
  ),
  aircraft:aircraft!aircraft_rentals_aircraft_id_fkey (
    id, model, registration, seats, base_airport, hourly_cost
  )
` as const;

// Devuelve el precio "de referencia" para sort/comparación: priorizamos hourly
// si existe, sino daily. Se usa solo para ordenar — la UI muestra ambos.
function refPrice(r: Pick<AircraftRental, 'hourly_price' | 'daily_price'>): number {
  if (r.hourly_price != null) return Number(r.hourly_price);
  if (r.daily_price != null) return Number(r.daily_price);
  return Number.MAX_SAFE_INTEGER;
}

export async function getAvailableRentals(filters: RentalFilters = {}): Promise<RentalWithDetails[]> {
  const supabase = createClient();
  let query = supabase.from('aircraft_rentals').select(RENTAL_SELECT);

  if (!filters.includeUnavailable) {
    query = query.eq('available', true);
  }
  if (filters.location) {
    query = query.ilike('location', `%${filters.location}%`);
  }
  if (filters.search) {
    const s = filters.search.replace(/[%,]/g, '');
    // Search en location y notes a nivel SQL — modelo/matrícula los filtramos
    // post-fetch porque van en la tabla joineada (PostgREST no permite or() across joins).
    query = query.or(`location.ilike.%${s}%,notes.ilike.%${s}%`);
  }
  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;
  if (error) {
    console.error('[getAvailableRentals]', error);
    return [];
  }
  let rentals = (data as unknown as RentalWithDetails[]) ?? [];

  // Filtro complementario por modelo/matrícula cuando hay search libre.
  if (filters.search) {
    const s = filters.search.toLowerCase();
    rentals = rentals.filter(
      (r) =>
        r.location.toLowerCase().includes(s) ||
        (r.notes?.toLowerCase().includes(s) ?? false) ||
        (r.aircraft?.model.toLowerCase().includes(s) ?? false) ||
        (r.aircraft?.registration.toLowerCase().includes(s) ?? false)
    );
  }

  if (filters.sort === 'price_asc') {
    rentals = [...rentals].sort((a, b) => refPrice(a) - refPrice(b));
  } else if (filters.sort === 'price_desc') {
    rentals = [...rentals].sort((a, b) => refPrice(b) - refPrice(a));
  }

  return rentals;
}

export async function getMyRentals(userId: string): Promise<RentalWithDetails[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('aircraft_rentals')
    .select(RENTAL_SELECT)
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });
  return (data as unknown as RentalWithDetails[]) ?? [];
}

export async function getRentalById(id: string): Promise<RentalWithDetails | null> {
  const supabase = createClient();
  const { data } = await supabase.from('aircraft_rentals').select(RENTAL_SELECT).eq('id', id).single();
  return (data as unknown as RentalWithDetails | null) ?? null;
}
