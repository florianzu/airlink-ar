'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const submitRatingSchema = z.object({
  bookingId: z.string().uuid(),
  stars: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional().or(z.literal(''))
});

type Result = { ok: true } | { ok: false; error: string };

// Crea un rating de mí a la contraparte de la booking.
// Pre-chequeos (replican la RLS ratings_insert_after_flown):
//   - la booking existe y está 'flown'
//   - soy una de las dos partes (pasajero o piloto del vuelo)
//   - no rateé antes (unique constraint booking + from_user + to_user)
export async function submitRating(formData: FormData): Promise<Result> {
  const parsed = submitRatingSchema.safeParse({
    bookingId: formData.get('booking_id'),
    stars: formData.get('stars'),
    comment: formData.get('comment') ?? ''
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesión expirada.' };

  const { data: booking } = await supabase
    .from('bookings')
    .select(`
      id, status, passenger_id,
      flight:flights!bookings_flight_id_fkey ( id, pilot_id )
    `)
    .eq('id', parsed.data.bookingId)
    .single();

  if (!booking || !booking.flight) {
    return { ok: false, error: 'No encontramos la reserva.' };
  }
  if (booking.status !== 'flown') {
    return { ok: false, error: 'Solo se puede calificar después de un vuelo realizado.' };
  }

  const flight = booking.flight as unknown as { id: string; pilot_id: string };

  let toUser: string;
  if (user.id === booking.passenger_id) {
    toUser = flight.pilot_id;
  } else if (user.id === flight.pilot_id) {
    toUser = booking.passenger_id;
  } else {
    return { ok: false, error: 'No formás parte de esta reserva.' };
  }

  const { error } = await supabase.from('ratings').insert({
    booking_id: parsed.data.bookingId,
    from_user: user.id,
    to_user: toUser,
    stars: parsed.data.stars,
    comment:
      parsed.data.comment && parsed.data.comment.length > 0 ? parsed.data.comment : null
  });

  if (error) {
    if (error.code === '23505') {
      return { ok: false, error: 'Ya calificaste esta reserva.' };
    }
    return { ok: false, error: 'No pudimos guardar la calificación: ' + error.message };
  }

  revalidatePath(`/bookings/${parsed.data.bookingId}`);
  revalidatePath('/profile');
  revalidatePath('/profile/bookings');
  revalidatePath('/');
  return { ok: true };
}
