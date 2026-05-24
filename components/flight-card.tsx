import Link from 'next/link';
import { Calendar, Users } from 'lucide-react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PilotBadge } from '@/components/pilot-badge';
import { RouteDisplay } from '@/components/route-display';
import { formatARS, formatDateTime } from '@/lib/formatters';
import type { FlightWithDetails } from '@/lib/queries/flights';

interface FlightCardProps {
  flight: FlightWithDetails;
}

export function FlightCard({ flight }: FlightCardProps) {
  if (!flight.pilot || !flight.aircraft) return null;

  return (
    <Card className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
      <CardHeader className="space-y-4 pb-4">
        <RouteDisplay origin={flight.origin} destination={flight.destination} />

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Calendar className="size-3.5" />
            {formatDateTime(flight.departure_at)} hs
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-4 pb-4">
        <PilotBadge
          pilot={flight.pilot}
          verified={flight.pilot_verification.verified}
          licenseType={flight.pilot_verification.license_type}
        />

        <div className="space-y-1 rounded-md bg-muted/50 px-3 py-2 text-xs">
          <p className="font-medium">
            {flight.aircraft.model} <span className="text-muted-foreground">· {flight.aircraft.registration}</span>
          </p>
          <p className="text-muted-foreground">{flight.aircraft.base_airport}</p>
        </div>
      </CardContent>

      <CardFooter className="flex items-end justify-between gap-3 border-t bg-muted/20 pt-4">
        <div>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="size-3.5" />
            {flight.seats_available} {flight.seats_available === 1 ? 'asiento libre' : 'asientos libres'}
          </p>
          <p className="text-lg font-bold tracking-tight text-sky-dark">
            {formatARS(flight.price_per_seat)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">/ asiento</span>
          </p>
        </div>
        <Button asChild size="sm">
          <Link href={`/flights/${flight.id}`}>Ver detalle</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
