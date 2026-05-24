'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const onboardingSchema = z.object({
  role: z.enum(['passenger', 'pilot', 'both'], {
    errorMap: () => ({ message: 'Elegí cómo vas a usar AirLink.' })
  }),
  full_name: z.string().trim().min(2, 'Nombre demasiado corto.').max(120),
  dni: z
    .string()
    .trim()
    .regex(/^[0-9]{7,8}$/, 'DNI debe tener 7 u 8 dígitos.'),
  phone: z.string().trim().min(6, 'Teléfono inválido.').max(30),
  terms: z.literal('on', { errorMap: () => ({ message: 'Tenés que aceptar los Términos y Condiciones.' }) })
});

export async function completeOnboarding(formData: FormData): Promise<{ error: string } | void> {
  const parsed = onboardingSchema.safeParse({
    role: formData.get('role'),
    full_name: formData.get('full_name'),
    dni: formData.get('dni'),
    phone: formData.get('phone'),
    terms: formData.get('terms')
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesión expirada. Volvé a iniciar sesión.' };

  const now = new Date().toISOString();

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.full_name,
      dni: parsed.data.dni,
      phone: parsed.data.phone,
      role: parsed.data.role,
      terms_accepted_at: now,
      onboarded_at: now
    })
    .eq('id', user.id);

  if (error) {
    return { error: 'No pudimos guardar tu perfil: ' + error.message };
  }

  redirect('/');
}
