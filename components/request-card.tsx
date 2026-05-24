import Link from 'next/link';
import { BriefcaseBusiness, Calendar, HandCoins } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { RouteDisplay } from '@/components/route-display';
import { formatARS, formatDateLong, formatRelative, initials } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { RequestStatus } from '@/lib/types/database';
import type { RequestWithProfiles } from '@/lib/queries/flight-requests';

interface RequestCardProps {
  request: RequestWithProfiles;
  /** Si true, no es link y se renderiza sin hover (para vistas embebidas). */
  static?: boolean;
}

const STATUS_BADGE: Record<RequestStatus, { label: string; variant: 'info' | 'success' | 'muted' | 'destructive' }> = {
  open: { label: 'Abierto', variant: 'info' },
  accepted: { label: 'Aceptado', variant: 'success' },
  cancelled: { label: 'Cancelado', variant: 'destructive' },
  completed: { label: 'Completado', variant: 'muted' }
};

export function RequestCard({ request, static: isStatic = false }: RequestCardProps) {
  const status = STATUS_BADGE[request.status];

  const content = (
    <article
      className={cn(
        'flex h-full flex-col gap-4 rounded-xl border bg-card p-5',
        !isStatic && 'transition-shadow hover:shadow-md'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <RouteDisplay origin={request.origin} destination={request.destination} size="md" />
        <Badge variant={status.variant}>{status.label}</Badge>
      </div>

      <div className="flex items-center gap-3 text-sm">
        <Avatar className="size-9">
          {request.passenger?.avatar_url && (
            <AvatarImage src={request.passenger.avatar_url} alt={request.passenger.full_name ?? ''} />
          )}
          <AvatarFallback>{initials(request.passenger?.full_name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{request.passenger?.full_name ?? 'Pasajero'}</p>
          <p className="text-xs text-muted-foreground">
            {request.passenger?.completed_flights ?? 0} vuelos completados
          </p>
        </div>
      </div>

      <div className="space-y-2 border-t pt-3 text-sm">
        <p className="flex items-center gap-1.5 text-muted-foreground">
          <Calendar className="size-3.5" /> {formatDateLong(request.desired_date)}
        </p>
        <p className="flex items-center gap-1.5">
          <HandCoins className="size-3.5 text-emerald-600" />
          <span className="font-semibold text-foreground">{formatARS(request.offered_amount)}</span>
          <span className="text-muted-foreground">ofrecidos</span>
        </p>
        {request.requires_commercial && (
          <Badge variant="warning" className="text-[10px]">
            <BriefcaseBusiness className="size-3" />
            Requiere licencia comercial
          </Badge>
        )}
      </div>

      <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
        <span>Publicado {formatRelative(request.created_at)}</span>
        {!isStatic && <span className="font-medium text-sky-dark">Ver pedido →</span>}
      </div>
    </article>
  );

  if (isStatic) return content;
  return (
    <Link href={`/requests/${request.id}`} className="block">
      {content}
    </Link>
  );
}
