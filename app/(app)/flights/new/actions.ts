'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const flightSchema = z.object({
  origin: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(120),
  departure_at: z.string().min(10),
  aircraft_id: z.string().uuid('Seleccioná un avión válido.'),
  seats_total: z.coerce.number().int().min(1).max(20),
  price_per_seat: z.coerce.number().min(0),
  total_cost: z.coerce.number().min(0),
  notes: z.string().trim().max(500).optional().or(z.literal(''))
});

export async function createFlight(formData: FormData): Promise<{ error: string } | void> {
  const parsed = flightSchema.safeParse({
    origin: formData.get('origin'),
    destination: formData.get('destination'),
    departure_at: formData.get('departure_at'),
    aircraft_id: formData.get('aircraft_id'),
    seats_total: formData.get('seats_total'),
    price_per_seat: formData.get('price_per_seat'),
    total_cost: formData.get('total_cost'),
    notes: formData.get('notes') ?? ''
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  // La fecha del input datetime-local viene sin timezone — el navegador la trata
  // como local del usuario. La convertimos a ISO para Postgres.
  const departureAt = new Date(parsed.data.departure_at);
  if (Number.isNaN(departureAt.getTime())) {
    return { error: 'Fecha inválida.' };
  }
  if (departureAt.getTime() < Date.now()) {
    return { error: 'La fecha tiene que ser futura.' };
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesión expirada.' };

  // Re-chequear que el avión sea del piloto (defensa en profundidad — la RLS también lo enforce).
  const { data: aircraft } = await supabase
    .from('aircraft')
    .select('id, seats, hourly_cost')
    .eq('id', parsed.data.aircraft_id)
    .eq('owner_id', user.id)
    .single();
  if (!aircraft) return { error: 'No encontramos ese avión entre los tuyos.' };

  if (parsed.data.seats_total > aircraft.seats - 1) {
    return { error: `Tu avión tiene ${aircraft.seats} asientos. Vos sos el piloto, así que el máximo es ${aircraft.seats - 1}.` };
  }

  // Validación dura del precio computado: total_cost / seats_total = price_per_seat
  // (con tolerancia de ±1 por redondeo).
  const computed = Math.round(parsed.data.total_cost / parsed.data.seats_total);
  if (Math.abs(computed - parsed.data.price_per_seat) > 1) {
    return { error: 'El precio por asiento no coincide con la división del costo total.' };
  }

  const { data: flight, error } = await supabase
    .from('flights')
    .insert({
      pilot_id: user.id,
      aircraft_id: parsed.data.aircraft_id,
      origin: parsed.data.origin,
      destination: parsed.data.destination,
      departure_at: departureAt.toISOString(),
      seats_total: parsed.data.seats_total,
      seats_available: parsed.data.seats_total,
      price_per_seat: parsed.data.price_per_seat,
      status: 'open',
      notes: parsed.data.notes && parsed.data.notes.length > 0 ? parsed.data.notes : null
    })
    .select('id')
    .single();

  if (error || !flight) {
    return { error: 'No pudimos publicar el vuelo: ' + (error?.message ?? 'desconocido') };
  }

  revalidatePath('/');
  redirect(`/flights/${flight.id}`);
}
