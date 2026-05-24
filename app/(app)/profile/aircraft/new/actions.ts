'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const aircraftSchema = z.object({
  model: z.string().trim().min(2, 'Modelo demasiado corto.').max(80),
  registration: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,10}$/, 'Matrícula inválida. Ejemplo: LV-CTA.'),
  seats: z.coerce.number().int().min(1).max(20),
  hourly_cost: z.coerce.number().min(0),
  base_airport: z.string().trim().min(2).max(80)
});

export async function createAircraft(formData: FormData): Promise<{ error: string } | void> {
  const parsed = aircraftSchema.safeParse({
    model: formData.get('model'),
    registration: formData.get('registration'),
    seats: formData.get('seats'),
    hourly_cost: formData.get('hourly_cost'),
    base_airport: formData.get('base_airport')
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesión expirada.' };

  const { error } = await supabase.from('aircraft').insert({
    owner_id: user.id,
    model: parsed.data.model,
    registration: parsed.data.registration,
    seats: parsed.data.seats,
    hourly_cost: parsed.data.hourly_cost,
    base_airport: parsed.data.base_airport
  });

  if (error) {
    if (error.code === '23505') {
      return { error: 'Esa matrícula ya está registrada en AirLink.' };
    }
    return { error: 'No pudimos guardar el avión: ' + error.message };
  }

  revalidatePath('/profile');
  redirect('/profile');
}
