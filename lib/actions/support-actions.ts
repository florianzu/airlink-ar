'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const createTicketSchema = z.object({
  subject: z.string().trim().min(4, 'El asunto es muy corto.').max(120),
  message: z.string().trim().min(10, 'Contanos un poco más en el mensaje.').max(2000),
  is_emergency: z.coerce.boolean().optional().default(false)
});

export async function createTicket(formData: FormData): Promise<{ error: string } | void> {
  const parsed = createTicketSchema.safeParse({
    subject: formData.get('subject'),
    message: formData.get('message'),
    is_emergency: formData.get('is_emergency') === 'on'
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesión expirada.' };

  const { data: ticket, error } = await supabase
    .from('support_tickets')
    .insert({
      user_id: user.id,
      email: user.email ?? null,
      subject: parsed.data.subject,
      message: parsed.data.message,
      is_emergency: parsed.data.is_emergency,
      status: 'open'
    })
    .select('id')
    .single();

  if (error || !ticket) {
    return { error: 'No pudimos abrir el ticket: ' + (error?.message ?? 'desconocido') };
  }

  revalidatePath('/support');
  redirect(`/support/${ticket.id}`);
}
