import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { FlightRequest, Profile, PilotCredential } from '@/lib/types/database';

export interface RequestWithProfiles extends FlightRequest {
  passenger: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'rating_avg' | 'rating_count' | 'completed_flights' | 'phone'> | null;
  accepted_by_profile: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'rating_avg' | 'rating_count' | 'phone'> | null;
}

const REQUEST_SELECT = `
  id, passenger_id, origin, destination, desired_date, offered_amount,
  status, accepted_by, requires_commercial, notes, created_at,
  passenger:profiles!flight_requests_passenger_id_fkey (
    id, full_name, avatar_url, rating_avg, rating_count, completed_flights, phone
  ),
  accepted_by_profile:profiles!flight_requests_accepted_by_fkey (
    id, full_name, avatar_url, rating_avg, rating_count, phone
  )
` as const;

export async function getOpenRequests(): Promise<RequestWithProfiles[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('flight_requests')
    .select(REQUEST_SELECT)
    .eq('status', 'open')
    .gte('desired_date', new Date().toISOString().slice(0, 10))
    .order('desired_date', { ascending: true });
  return (data as unknown as RequestWithProfiles[]) ?? [];
}

export async function getMyRequests(userId: string): Promise<RequestWithProfiles[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('flight_requests')
    .select(REQUEST_SELECT)
    .eq('passenger_id', userId)
    .order('created_at', { ascending: false });
  return (data as unknown as RequestWithProfiles[]) ?? [];
}

export async function getRequestsAcceptedByMe(pilotId: string): Promise<RequestWithProfiles[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('flight_requests')
    .select(REQUEST_SELECT)
    .eq('accepted_by', pilotId)
    .order('desired_date', { ascending: true });
  return (data as unknown as RequestWithProfiles[]) ?? [];
}

export async function getRequestById(id: string): Promise<RequestWithProfiles | null> {
  const supabase = createClient();
  const { data } = await supabase.from('flight_requests').select(REQUEST_SELECT).eq('id', id).single();
  return (data as unknown as RequestWithProfiles | null) ?? null;
}

// Determina si un usuario puede aceptar un pedido específico, replicando la
// lógica RLS (flight_requests_accept_by_pilot) en TS para la UI.
//
// Reglas:
// - El pedido tiene que estar 'open'
// - No podés aceptar tu propio pedido
// - Si requires_commercial=true → necesitás credencial commercial verified
// - Si requires_commercial=false → cualquier piloto verified puede aceptar
export function canAcceptRequest(
  request: Pick<FlightRequest, 'status' | 'passenger_id' | 'requires_commercial'>,
  user: { id: string; credentials: Pick<PilotCredential, 'license_type' | 'verified'>[] }
): { allowed: boolean; reason?: string } {
  if (request.status !== 'open') return { allowed: false, reason: 'El pedido ya no está abierto.' };
  if (request.passenger_id === user.id) return { allowed: false, reason: 'No podés aceptar tu propio pedido.' };

  if (request.requires_commercial) {
    const hasCommercial = user.credentials.some((c) => c.license_type === 'commercial' && c.verified);
    if (!hasCommercial) {
      return {
        allowed: false,
        reason: 'Este pedido requiere licencia comercial verificada.'
      };
    }
  } else {
    const hasAny = user.credentials.some((c) => c.verified);
    if (!hasAny) {
      return {
        allowed: false,
        reason: 'Necesitás una licencia de piloto verificada para aceptar pedidos.'
      };
    }
  }
  return { allowed: true };
}
