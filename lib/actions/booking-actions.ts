'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const simulatePaymentSchema = z.object({
  flightId: z.string().uuid()
});

const bookingIdSchema = z.string().uuid();

type Result =
  | { ok: true; bookingId: string }
  | { ok: false; error: string };

type SimpleResult = { ok: true } | { ok: false; error: string };

// Reserva un asiento en el vuelo y simula el pago en una sola operación.
//
// Flujo real (cuando integremos MercadoPago) cambia a 2 pasos:
//   1. createBooking() → status='reserved'  → devuelve init_point de MercadoPago
//   2. webhook MercadoPago → marca status='paid'
//
// Por ahora, el insert ya marca status='paid' + payment_simulated_at=now().
export async function simulatePayment(flightId: string): Promise<Result> {
  const parsed = simulatePaymentSchema.safeParse({ flightId });
  if (!parsed.success) return { ok: false, error: 'ID de vuelo inválido.' };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesión expirada. Volvé a iniciar sesión.' };

  // Validaciones de negocio. La RLS también las enforce, pero pre-validamos para
  // dar mensajes mejores.
  const { data: flight } = await supabase
    .from('flights')
    .select('id, pilot_id, status, seats_total, seats_available, departure_at, price_per_seat')
    .eq('id', parsed.data.flightId)
    .single();

  if (!flight) return { ok: false, error: 'No encontramos el vuelo.' };
  if (flight.status !== 'open') return { ok: false, error: 'Este vuelo ya no está abierto.' };
  if (flight.seats_available <= 0) return { ok: false, error: 'No quedan asientos disponibles.' };
  if (new Date(flight.departure_at).getTime() <= Date.now()) {
    return { ok: false, error: 'Este vuelo ya despegó o está por despegar.' };
  }
  if (flight.pilot_id === user.id) {
    return { ok: false, error: 'No podés reservar tu propio vuelo.' };
  }

  // Pasajero no puede reservar dos asientos en el mismo vuelo (también enforce
  // unique constraint en (flight_id, passenger_id)).
  const { data: existingBooking } = await supabase
    .from('bookings')
    .select('id')
    .eq('flight_id', flight.id)
    .eq('passenger_id', user.id)
    .maybeSingle();
  if (existingBooking) {
    return { ok: false, error: 'Ya tenés una reserva en este vuelo.' };
  }

  // Asignación del próximo seat_number libre (lowest unused 1..N).
  const { data: existingSeats } = await supabase
    .from('bookings')
    .select('seat_number')
    .eq('flight_id', flight.id);
  const used = new Set((existingSeats ?? []).map((b) => b.seat_number));
  let seatNumber = 1;
  while (used.has(seatNumber)) seatNumber++;
  if (seatNumber > flight.seats_total) {
    return { ok: false, error: 'No quedan asientos disponibles.' };
  }

  // ===========================================================================
  // TODO: integrate MercadoPago
  // ---------------------------------------------------------------------------
  // Cuando integremos MercadoPago, este bloque cambia a:
  //
  //   1. INSERT booking con status='reserved' (NO 'paid')
  //   2. Crear preference de MercadoPago:
  //        const preference = await mp.preferences.create({
  //          items: [{
  //            title: `Reserva vuelo ${flight.origin} → ${flight.destination}`,
  //            unit_price: Number(flight.price_per_seat),
  //            quantity: 1,
  //            currency_id: 'ARS'
  //          }],
  //          external_reference: booking.id,
  //          back_urls: {
  //            success: `${SITE_URL}/bookings/${booking.id}?status=paid`,
  //            failure: `${SITE_URL}/bookings/${booking.id}?status=failed`
  //          },
  //          notification_url: `${SITE_URL}/api/mercadopago/webhook`
  //        });
  //   3. return { ok: true, bookingId: booking.id, redirectTo: preference.init_point }
  //   4. El webhook en /api/mercadopago/webhook actualiza booking.status='paid'
  //      cuando MercadoPago confirma el pago.
  //
  // El usuario del cliente decide entre el flujo simulado y el real con un
  // feature flag en env (PAYMENTS_PROVIDER=mercadopago|simulated).
  // ===========================================================================

  const { data: booking, error } = await supabase
    .from('bookings')
    .insert({
      flight_id: flight.id,
      passenger_id: user.id,
      seat_number: seatNumber,
      status: 'paid',
      payment_simulated_at: new Date().toISOString()
    })
    .select('id')
    .single();

  if (error || !booking) {
    return { ok: false, error: 'No pudimos crear la reserva: ' + (error?.message ?? 'desconocido') };
  }

  return { ok: true, bookingId: booking.id };
}

// Marca una reserva como volada (el piloto la cierra post-vuelo). El trigger
// handle_booking_updated() bumpea completed_flights del pasajero. Solo el piloto
// del vuelo y solo si ya pasó la fecha de salida.
export async function markBookingFlown(bookingId: string): Promise<SimpleResult> {
  return updateBookingPostFlight(bookingId, 'flown');
}

// Marca como no_show (pasajero pagó pero no se presentó). No bumpea el contador.
export async function markBookingNoShow(bookingId: string): Promise<SimpleResult> {
  return updateBookingPostFlight(bookingId, 'no_show');
}

async function updateBookingPostFlight(
  bookingId: string,
  target: 'flown' | 'no_show'
): Promise<SimpleResult> {
  const valid = bookingIdSchema.safeParse(bookingId);
  if (!valid.success) return { ok: false, error: 'ID inválido.' };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesión expirada.' };

  const { data: booking } = await supabase
    .from('bookings')
    .select(`
      id, status,
      flight:flights!bookings_flight_id_fkey ( id, pilot_id, departure_at )
    `)
    .eq('id', bookingId)
    .single();

  if (!booking || !booking.flight) return { ok: false, error: 'No encontramos la reserva.' };

  const flight = booking.flight as unknown as { id: string; pilot_id: string; departure_at: string };
  if (flight.pilot_id !== user.id) {
    return { ok: false, error: 'Solo el piloto del vuelo puede cerrar la reserva.' };
  }
  if (new Date(flight.departure_at).getTime() > Date.now()) {
    return { ok: false, error: 'El vuelo todavía no salió.' };
  }
  if (booking.status !== 'paid' && booking.status !== 'reserved') {
    return { ok: false, error: 'La reserva ya está cerrada.' };
  }

  const { error } = await supabase
    .from('bookings')
    .update({ status: target })
    .eq('id', bookingId);

  if (error) return { ok: false, error: 'No pudimos actualizar la reserva: ' + error.message };

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath('/profile/bookings');
  revalidatePath('/profile');
  return { ok: true };
}
