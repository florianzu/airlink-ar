'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const idSchema = z.string().uuid();

const createRentalSchema = z
  .object({
    aircraft_id: z.string().uuid(),
    hourly_price: z
      .union([z.coerce.number().min(0), z.literal('').transform(() => null), z.null()])
      .optional(),
    daily_price: z
      .union([z.coerce.number().min(0), z.literal('').transform(() => null), z.null()])
      .optional(),
    location: z.string().trim().min(2).max(120),
    notes: z.string().trim().max(500).optional().or(z.literal(''))
  })
  .refine((d) => (d.hourly_price ?? null) !== null || (d.daily_price ?? null) !== null, {
    message: 'Tenés que cargar al menos un precio (por hora o por día).',
    path: ['hourly_price']
  });

export async function createRental(formData: FormData): Promise<{ error: string } | void> {
  const parsed = createRentalSchema.safeParse({
    aircraft_id: formData.get('aircraft_id'),
    hourly_price: formData.get('hourly_price') ?? null,
    daily_price: formData.get('daily_price') ?? null,
    location: formData.get('location'),
    notes: formData.get('notes') ?? ''
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesión expirada.' };

  // Confirmamos que el avión sea del usuario antes del insert (también lo enforce
  // la RLS aircraft_rentals_insert_own, pero damos mejor error).
  const { data: aircraft } = await supabase
    .from('aircraft')
    .select('id')
    .eq('id', parsed.data.aircraft_id)
    .eq('owner_id', user.id)
    .maybeSingle();
  if (!aircraft) return { error: 'Ese avión no figura como tuyo.' };

  const { data: rental, error } = await supabase
    .from('aircraft_rentals')
    .insert({
      owner_id: user.id,
      aircraft_id: parsed.data.aircraft_id,
      hourly_price: parsed.data.hourly_price ?? null,
      daily_price: parsed.data.daily_price ?? null,
      location: parsed.data.location,
      notes: parsed.data.notes && parsed.data.notes.length > 0 ? parsed.data.notes : null,
      available: true
    })
    .select('id')
    .single();

  if (error || !rental) {
    return { error: 'No pudimos publicar el alquiler: ' + (error?.message ?? 'desconocido') };
  }

  revalidatePath('/rentals');
  revalidatePath('/profile');
  redirect(`/rentals/${rental.id}`);
}

export async function toggleRentalAvailable(
  rentalId: string,
  available: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  const valid = idSchema.safeParse(rentalId);
  if (!valid.success) return { ok: false, error: 'ID inválido.' };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesión expirada.' };

  const { error } = await supabase
    .from('aircraft_rentals')
    .update({ available })
    .eq('id', rentalId)
    .eq('owner_id', user.id);

  if (error) return { ok: false, error: 'No pudimos actualizar el alquiler: ' + error.message };

  revalidatePath('/rentals');
  revalidatePath(`/rentals/${rentalId}`);
  revalidatePath('/profile');
  return { ok: true };
}

export async function deleteRental(rentalId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const valid = idSchema.safeParse(rentalId);
  if (!valid.success) return { ok: false, error: 'ID inválido.' };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesión expirada.' };

  const { error } = await supabase
    .from('aircraft_rentals')
    .delete()
    .eq('id', rentalId)
    .eq('owner_id', user.id);

  if (error) return { ok: false, error: 'No pudimos eliminar el alquiler: ' + error.message };

  revalidatePath('/rentals');
  revalidatePath('/profile');
  return { ok: true };
}
