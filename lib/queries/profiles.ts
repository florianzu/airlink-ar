import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Aircraft, PilotCredential, Profile, Rating, Flight } from '@/lib/types/database';

// Trae el perfil + email del usuario logueado. Si no hay sesión, devuelve null.
export async function getCurrentUser(): Promise<{ profile: Profile; email: string | null } | null> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) return null;

  return { profile, email: user.email ?? null };
}

export async function getMyAircraft(userId: string): Promise<Aircraft[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('aircraft')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function getMyCredentials(userId: string): Promise<PilotCredential[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('pilot_credentials')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return data ?? [];
}

export interface RatingWithAuthor extends Rating {
  from_profile: Pick<Profile, 'id' | 'full_name' | 'avatar_url'> | null;
}

export async function getMyRatings(userId: string): Promise<RatingWithAuthor[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('ratings')
    .select(`
      id, booking_id, from_user, to_user, stars, comment, created_at,
      from_profile:profiles!ratings_from_user_fkey ( id, full_name, avatar_url )
    `)
    .eq('to_user', userId)
    .order('created_at', { ascending: false });
  return (data as unknown as RatingWithAuthor[]) ?? [];
}

// Devuelve true si el piloto tiene al menos una credencial verified=true.
// La regla "verified comercial" es más estricta y se chequea en RLS / queries específicas.
export function isPilotVerified(credentials: PilotCredential[]): boolean {
  return credentials.some((c) => c.verified);
}

// Vuelos publicados por el piloto (todos los estados).
export async function getMyPublishedFlights(userId: string): Promise<Flight[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('flights')
    .select('*')
    .eq('pilot_id', userId)
    .order('departure_at', { ascending: false });
  return data ?? [];
}
