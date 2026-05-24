import Link from 'next/link';
import { CalendarDays, Clock, MapPin, Plane, Users } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatARS, initials } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { RentalWithDetails } from '@/lib/queries/rentals';

interface RentalCardProps {
  rental: RentalWithDetails;
  /** Si true, no es link y se renderiza sin hover. */
  static?: boolean;
}

export function RentalCard({ rental, static: isStatic = false }: RentalCardProps) {
  if (!rental.aircraft) return null;

  const content = (
    <article
      className={cn(
        'flex h-full flex-col gap-4 rounded-xl border bg-card p-5',
        !isStatic && 'transition-shadow hover:shadow-md',
        !rental.available && 'opacity-70'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <p className="flex items-center gap-1.5 font-semibold tracking-tight">
            <Plane className="size-4 -rotate-45 text-sky-dark" strokeWidth={2.5} />
            {rental.aircraft.model}
          </p>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {rental.aircraft.registration}
          </p>
        </div>
        {rental.available ? (
          <Badge variant="success">Disponible</Badge>
        ) : (
          <Badge variant="muted">Pausado</Badge>
        )}
      </div>

      <div className="space-y-1.5 text-sm">
        <p className="flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="size-3.5" /> {rental.location}
        </p>
        <p className="flex items-center gap-1.5 text-muted-foreground">
          <Users className="size-3.5" /> {rental.aircraft.seats} asientos · Base {rental.aircraft.base_airport}
        </p>
      </div>

      <div className="space-y-1.5 border-t pt-3 text-sm">
        {rental.hourly_price != null && (
          <p className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="size-3.5" /> Por hora
            </span>
            <span className="font-bold text-sky-dark">{formatARS(rental.hourly_price)}</span>
          </p>
        )}
        {rental.daily_price != null && (
          <p className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <CalendarDays className="size-3.5" /> Por día
            </span>
            <span className="font-bold text-sky-dark">{formatARS(rental.daily_price)}</span>
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t pt-3 text-xs">
        <div className="flex items-center gap-2">
          <Avatar className="size-6">
            {rental.owner?.avatar_url && (
              <AvatarImage src={rental.owner.avatar_url} alt={rental.owner.full_name ?? ''} />
            )}
            <AvatarFallback className="text-[10px]">{initials(rental.owner?.full_name)}</AvatarFallback>
          </Avatar>
          <span className="truncate text-muted-foreground">{rental.owner?.full_name ?? 'Dueño'}</span>
        </div>
        {!isStatic && <span className="font-medium text-sky-dark">Ver detalle →</span>}
      </div>
    </article>
  );

  if (isStatic) return content;
  return (
    <Link href={`/rentals/${rental.id}`} className="block">
      {content}
    </Link>
  );
}
