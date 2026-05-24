import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Booking, Flight, Profile, Rating } from '@/lib/types/database';

export interface RatingForBooking extends Rating {
  from_profile: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null;
  to_profile: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null;
}

// Trae todos los ratings de una booking. Hay como máximo 2: pasajero→piloto y piloto→pasajero.
export async function getRatingsForBooking(bookingId: string): Promise<RatingForBooking[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('ratings')
    .select(`
      id, booking_id, from_user, to_user, stars, comment, created_at,
      from_profile:profiles!ratings_from_user_fkey ( id, full_name, avatar_url ),
      to_profile:profiles!ratings_to_user_fkey ( id, full_name, avatar_url )
    `)
    .eq('booking_id', bookingId);
  return (data as unknown as RatingForBooking[]) ?? [];
}

// Devuelve true si el usuario ya rateó a la contraparte en esa booking.
export async function hasUserRatedBooking(bookingId: string, userId: string): Promise<boolean> {
  const supabase = createClient();
  const { data } = await supabase
    .from('ratings')
    .select('id')
    .eq('booking_id', bookingId)
    .eq('from_user', userId)
    .maybeSingle();
  return !!data;
}

export interface PendingRating {
  bookingId: string;
  flightId: string;
  origin: string;
  destination: string;
  departureAt: string;
  // A quién hay que ratear (la contraparte del usuario).
  counterpart: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null;
  /** Rol del usuario en esta booking. */
  myRole: 'passenger' | 'pilot';
}

// Lista bookings flown del usuario en las que falta su rating a la contraparte.
// Mezcla los dos lados: como pasajero (bookings.passenger_id = me) y como piloto
// (flights.pilot_id = me). Se usa para el banner "tenés N calificaciones pendientes".
export async function getPendingRatings(userId: string): Promise<PendingRating[]> {
  const supabase = createClient();

  // Como pasajero: bookings flown donde el to_user (piloto) todavía no fue rateado por mí.
  const { data: asPassenger } = await supabase
    .from('bookings')
    .select(`
      id, flight_id, status, flown_at,
      flight:flights!bookings_flight_id_fkey (
        id, origin, destination, departure_at, pilot_id,
        pilot:profiles!flights_pilot_id_fkey ( id, full_name, avatar_url )
      )
    `)
    .eq('passenger_id', userId)
    .eq('status', 'flown')
    .order('flown_at', { ascending: false, nullsFirst: false });

  // Como piloto: bookings flown en mis vuelos donde el to_user (pasajero) todavía no fue rateado por mí.
  const { data: pilotFlights } = await supabase
    .from('flights')
    .select(`
      id, origin, destination, departure_at,
      bookings:bookings!bookings_flight_id_fkey (
        id, passenger_id, status, flown_at,
        passenger:profiles!bookings_passenger_id_fkey ( id, full_name, avatar_url )
      )
    `)
    .eq('pilot_id', userId);

  // Mis ratings ya emitidos — los usamos para filtrar.
  const { data: myRatings } = await supabase
    .from('ratings')
    .select('booking_id')
    .eq('from_user', userId);
  const alreadyRated = new Set((myRatings ?? []).map((r) => r.booking_id));

  const items: PendingRating[] = [];

  type AsPassengerRow = {
    id: string;
    flight_id: string;
    status: string;
    flown_at: string | null;
    flight: {
      id: string;
      origin: string;
      destination: string;
      departure_at: string;
      pilot_id: string;
      pilot: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null;
    } | null;
  };

  for (const b of (asPassenger as unknown as AsPassengerRow[] | null) ?? []) {
    if (!b.flight) continue;
    if (alreadyRated.has(b.id)) continue;
    items.push({
      bookingId: b.id,
      flightId: b.flight.id,
      origin: b.flight.origin,
      destination: b.flight.destination,
      departureAt: b.flight.departure_at,
      counterpart: b.flight.pilot,
      myRole: 'passenger'
    });
  }

  type AsPilotRow = {
    id: string;
    origin: string;
    destination: string;
    departure_at: string;
    bookings: Array<{
      id: string;
      passenger_id: string;
      status: string;
      flown_at: string | null;
      passenger: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null;
    }> | null;
  };

  for (const f of (pilotFlights as unknown as AsPilotRow[] | null) ?? []) {
    for (const b of f.bookings ?? []) {
      if (b.status !== 'flown') continue;
      if (alreadyRated.has(b.id)) continue;
      items.push({
        bookingId: b.id,
        flightId: f.id,
        origin: f.origin,
        destination: f.destination,
        departureAt: f.departure_at,
        counterpart: b.passenger,
        myRole: 'pilot'
      });
    }
  }

  // Más recientes primero.
  return items.sort((a, b) => (a.departureAt < b.departureAt ? 1 : -1));
}
