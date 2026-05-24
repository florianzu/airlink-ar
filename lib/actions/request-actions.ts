'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const createRequestSchema = z.object({
  origin: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(120),
  desired_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  offered_amount: z.coerce.number().min(0),
  requires_commercial: z.coerce.boolean().optional().default(true),
  notes: z.string().trim().max(500).optional().or(z.literal(''))
});

export async function createRequest(formData: FormData): Promise<{ error: string } | void> {
  const parsed = createRequestSchema.safeParse({
    origin: formData.get('origin'),
    destination: formData.get('destination'),
    desired_date: formData.get('desired_date'),
    offered_amount: formData.get('offered_amount'),
    requires_commercial: formData.get('requires_commercial') === 'on',
    notes: formData.get('notes') ?? ''
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' };
  }

  if (parsed.data.desired_date < new Date().toISOString().slice(0, 10)) {
    return { error: 'La fecha tiene que ser futura.' };
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sesión expirada.' };

  const { data: request, error } = await supabase
    .from('flight_requests')
    .insert({
      passenger_id: user.id,
      origin: parsed.data.origin,
      destination: parsed.data.destination,
      desired_date: parsed.data.desired_date,
      offered_amount: parsed.data.offered_amount,
      requires_commercial: parsed.data.requires_commercial,
      notes: parsed.data.notes && parsed.data.notes.length > 0 ? parsed.data.notes : null,
      status: 'open'
    })
    .select('id')
    .single();

  if (error || !request) {
    return { error: 'No pudimos publicar el pedido: ' + (error?.message ?? 'desconocido') };
  }

  revalidatePath('/requests');
  redirect(`/requests/${request.id}`);
}

const idSchema = z.string().uuid();

// Aceptar un pedido — la RLS de flight_requests_accept_by_pilot enforce que solo
// pilotos verified (y comerciales verified si requires_commercial=true) puedan
// hacer este UPDATE. Pre-validamos en el server para dar mensajes mejores.
export async function acceptRequest(requestId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const valid = idSchema.safeParse(requestId);
  if (!valid.success) return { ok: false, error: 'ID inválido.' };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesión expirada.' };

  // Pre-chequeo: el pedido tiene que estar abierto y no ser del mismo usuario.
  const { data: request } = await supabase
    .from('flight_requests')
    .select('id, status, passenger_id, requires_commercial')
    .eq('id', requestId)
    .single();
  if (!request) return { ok: false, error: 'No encontramos el pedido.' };
  if (request.status !== 'open') return { ok: false, error: 'Este pedido ya no está abierto.' };
  if (request.passenger_id === user.id) return { ok: false, error: 'No podés aceptar tu propio pedido.' };

  // Pre-chequeo de licencia comercial (la RLS también lo hace).
  if (request.requires_commercial) {
    const { data: cred } = await supabase
      .from('pilot_credentials')
      .select('id')
      .eq('user_id', user.id)
      .eq('license_type', 'commercial')
      .eq('verified', true)
      .maybeSingle();
    if (!cred) {
      return {
        ok: false,
        error: 'Este pedido requiere licencia comercial verificada. La tuya no aplica.'
      };
    }
  }

  const { error } = await supabase
    .from('flight_requests')
    .update({ status: 'accepted', accepted_by: user.id })
    .eq('id', requestId);

  if (error) {
    return { ok: false, error: 'No pudimos aceptar el pedido: ' + error.message };
  }

  revalidatePath('/requests');
  revalidatePath(`/requests/${requestId}`);
  return { ok: true };
}

export async function cancelRequest(requestId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const valid = idSchema.safeParse(requestId);
  if (!valid.success) return { ok: false, error: 'ID inválido.' };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Sesión expirada.' };

  const { error } = await supabase
    .from('flight_requests')
    .update({ status: 'cancelled' })
    .eq('id', requestId)
    .eq('passenger_id', user.id);

  if (error) {
    return { ok: false, error: 'No pudimos cancelar el pedido: ' + error.message };
  }

  revalidatePath('/requests');
  revalidatePath(`/requests/${requestId}`);
  return { ok: true };
}
