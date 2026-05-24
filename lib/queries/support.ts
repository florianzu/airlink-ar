import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { SupportTicket } from '@/lib/types/database';

export async function getMyTickets(userId: string): Promise<SupportTicket[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return data ?? [];
}

export async function getTicketById(id: string): Promise<SupportTicket | null> {
  const supabase = createClient();
  const { data } = await supabase.from('support_tickets').select('*').eq('id', id).maybeSingle();
  return data ?? null;
}

// Formatea el UUID de un ticket como número corto: "TKT-XXXXXXXX".
export function formatTicketNumber(id: string): string {
  return `TKT-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}
