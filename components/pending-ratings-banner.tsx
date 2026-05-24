import 'server-only';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { getPendingRatings } from '@/lib/queries/ratings';
import { formatDate } from '@/lib/formatters';
import { createClient } from '@/lib/supabase/server';

// Server component que muestra un banner amarillo si el usuario tiene ratings
// pendientes de un vuelo flown. La política anti-cheater interna es: el rating es
// "obligatorio" — visualmente lo recordamos hasta que se complete.
export async function PendingRatingsBanner() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const pending = await getPendingRatings(user.id);
  if (pending.length === 0) return null;

  const first = pending[0];

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Star className="mt-0.5 size-5 shrink-0 fill-amber-400 text-amber-400" />
        <div className="space-y-0.5">
          <p className="font-medium">
            {pending.length === 1
              ? 'Tenés una calificación pendiente'
              : `Tenés ${pending.length} calificaciones pendientes`}
          </p>
          <p className="text-xs text-amber-900/90">
            {first.myRole === 'passenger'
              ? `Calificá a ${first.counterpart?.full_name ?? 'tu piloto'} por el vuelo del ${formatDate(first.departureAt)}.`
              : `Calificá a ${first.counterpart?.full_name ?? 'tu pasajero'} del vuelo ${first.origin} → ${first.destination} (${formatDate(first.departureAt)}).`}
          </p>
        </div>
      </div>
      <Link
        href={`/bookings/${first.bookingId}`}
        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-amber-900 px-3 py-2 text-xs font-medium text-amber-50 transition-colors hover:bg-amber-900/90"
      >
        Calificar ahora
      </Link>
    </div>
  );
}
