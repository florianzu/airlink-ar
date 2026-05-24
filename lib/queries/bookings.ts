import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Booking, Flight, Aircraft, Profile } from '@/lib/types/database';

export interface BookingWithFlight extends Booking {
  flight: (Flight & {
    pilot: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'rating_avg' | 'rating_count' | 'completed_flights'> | null;
    aircraft: Pick<Aircraft, 'id' | 'model' | 'registration' | 'seats' | 'base_airport'> | null;
  }) | null;
  passenger: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null;
}

const BOOKING_SELECT = `
  id, flight_id, passenger_id, seat_number, status, payment_simulated_at, flown_at, created_at,
  flight:flights!bookings_flight_id_fkey (
    id, pilot_id, aircraft_id, origin, destination, departure_at,
    seats_total, seats_available, price_per_seat, status, notes, created_at,
    pilot:profiles!flights_pilot_id_fkey ( id, full_name, avatar_url, rating_avg, rating_count, completed_flights ),
    aircraft:aircraft!flights_aircraft_id_fkey ( id, model, registration, seats, base_airport )
  ),
  passenger:profiles!bookings_passenger_id_fkey ( id, full_name, avatar_url )
` as const;

export async function getBookingById(id: string): Promise<BookingWithFlight | null> {
  const supabase = createClient();
  const { data } = await supabase.from('bookings').select(BOOKING_SELECT).eq('id', id).single();
  return (data as unknown as BookingWithFlight | null) ?? null;
}

// Reservas del usuario como pasajero.
export async function getMyBookings(userId: string): Promise<BookingWithFlight[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('bookings')
    .select(BOOKING_SELECT)
    .eq('passenger_id', userId)
    .order('created_at', { ascending: false });
  return (data as unknown as BookingWithFlight[]) ?? [];
}

export interface PilotFlightWithBookings {
  flight: Flight;
  bookings: (Booking & { passenger: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null })[];
}

// Vista del piloto: para cada vuelo suyo, las bookings con datos del pasajero.
export async function getBookingsForMyFlights(pilotId: string): Promise<PilotFlightWithBookings[]> {
  const supabase = createClient();

  const { data: flights } = await supabase
    .from('flights')
    .select('*')
    .eq('pilot_id', pilotId)
    .order('departure_at', { ascending: false });

  if (!flights || flights.length === 0) return [];

  const flightIds = flights.map((f) => f.id);
  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      id, flight_id, passenger_id, seat_number, status, payment_simulated_at, flown_at, created_at,
      passenger:profiles!bookings_passenger_id_fkey ( id, full_name, avatar_url )
    `)
    .in('flight_id', flightIds);

  const byFlight = new Map<string, PilotFlightWithBookings['bookings']>();
  for (const b of (bookings ?? []) as unknown as PilotFlightWithBookings['bookings']) {
    if (!byFlight.has(b.flight_id)) byFlight.set(b.flight_id, []);
    byFlight.get(b.flight_id)!.push(b);
  }

  return flights.map((flight) => ({
    flight,
    bookings: byFlight.get(flight.id) ?? []
  }));
}

// Formatea el UUID de una reserva como número de comprobante: primeros 8 chars sin guiones, mayúsculas.
// Ejemplo: e9b8ca13-4382-4521-... → "AIR-E9B8CA13"
export function formatBookingNumber(bookingId: string): string {
  return `AIR-${bookingId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}
