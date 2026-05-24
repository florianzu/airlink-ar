'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const credentialsSchema = z.object({
  license_type: z.enum(['private', 'commercial']),
  license_number: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, 'Número demasiado corto.')
    .max(50),
  license_expiry: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida.')
});

export async function createCredentials(formData: FormData): Promise<{ error: string } | void> {
  const parsed = credentialsSchema.safeParse({
    license_type: formData.get('license_type'),
    license_number: formData.get('license_number'),
    license_expiry: formData.get('license_expiry')
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesión expirada.' };

  // verified queda en false. Solo el admin (service_role) puede marcarla como true
  // — el trigger protect_pilot_credentials_verified bloquea cualquier intento de
  // auto-verificación desde el cliente.
  const { error } = await supabase.from('pilot_credentials').insert({
    user_id: user.id,
    license_type: parsed.data.license_type,
    license_number: parsed.data.license_number,
    license_expiry: parsed.data.license_expiry,
    verified: false
  });

  if (error) {
    if (error.code === '23505') {
      return { error: `Ya cargaste una licencia ${parsed.data.license_type === 'commercial' ? 'comercial' : 'privada'}. Podés actualizarla desde tu perfil.` };
    }
    return { error: 'No pudimos guardar la licencia: ' + error.message };
  }

  revalidatePath('/profile');
  redirect('/profile');
}
