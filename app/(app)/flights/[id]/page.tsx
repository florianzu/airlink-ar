import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, MapPin, Users, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { PilotBadge } from '@/components/pilot-badge';
import { RouteDisplay } from '@/components/route-display';
import { BookingDialog } from '@/components/booking-dialog';
import { getFlightById } from '@/lib/queries/flights';
import { createClient } from '@/lib/supabase/server';
import { formatARS, formatDateLong, formatRelative, formatTime } from '@/lib/formatters';
import { cn } from '@/lib/utils';

export default async function FlightDetailPage({ params }: { params: { id: string } }) {
  const flight = await getFlightById(params.id);
  if (!flight || !flight.pilot || !flight.aircraft) notFound();

  // Chequeos para el botón de reserva.
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isOwnFlight = user?.id === flight.pilot.id;

  let alreadyBookedId: string | null = null;
  if (user && !isOwnFlight) {
    const { data: existing } = await supabase
      .from('bookings')
      .select('id')
      .eq('flight_id', flight.id)
      .eq('passenger_id', user.id)
      .maybeSingle();
    alreadyBookedId = existing?.id ?? null;
  }

  const bookingDisabledReason = isOwnFlight
    ? 'Es tu propio vuelo'
    : alreadyBookedId
      ? 'Ya tenés una reserva'
      : null;

  const seatRow = Array.from({ length: flight.seats_total }, (_, i) => {
    const seatNumber = i + 1;
    const isAvailable = seatNumber <= flight.seats_available;
    return { seatNumber, isAvailable };
  });

  const totalRevenue = Number(flight.price_per_seat) * flight.seats_total;

  return (
    <div className="container max-w-4xl space-y-6 py-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver al feed
      </Link>

      {/* Encabezado: ruta + fecha */}
      <Card>
        <CardHeader className="space-y-6">
          <RouteDisplay origin={flight.origin} destination={flight.destination} size="lg" />

          <div className="grid grid-cols-2 gap-4 border-t pt-4 text-sm sm:grid-cols-3">
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <Calendar className="size-3" /> Fecha
              </p>
              <p className="font-medium capitalize">{formatDateLong(flight.departure_at)}</p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <Clock className="size-3" /> Salida
              </p>
              <p className="font-medium">{formatTime(flight.departure_at)} hs</p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <Users className="size-3" /> Asientos
              </p>
              <p className="font-medium">
                {flight.seats_available} de {flight.seats_total} disponibles
              </p>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Columna principal */}
        <div className="space-y-6 md:col-span-2">
          {flight.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Sobre el vuelo</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-sm text-muted-foreground">{flight.notes}</CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Avión</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Modelo</p>
                  <p className="font-medium">{flight.aircraft.model}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Matrícula</p>
                  <p className="font-medium">{flight.aircraft.registration}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Capacidad</p>
                  <p className="font-medium">{flight.aircraft.seats} asientos</p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-xs uppercase tracking-wide text-muted-foreground">
                    <MapPin className="size-3" /> Base
                  </p>
                  <p className="font-medium">{flight.aircraft.base_airport}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Mapa de asientos */}
          <Card>
            <CardHeader>
              <CardTitle>Disponibilidad de asientos</CardTitle>
              <CardDescription>Los asientos vacíos están abiertos para reserva.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {seatRow.map(({ seatNumber, isAvailable }) => (
                  <div
                    key={seatNumber}
                    className={cn(
                      'flex size-16 flex-col items-center justify-center rounded-lg border-2 text-center',
                      isAvailable
                        ? 'border-sky bg-sky-light text-sky-dark'
                        : 'border-muted bg-muted/50 text-muted-foreground'
                    )}
                  >
                    <span className="text-xs font-medium uppercase tracking-wide">Asiento</span>
                    <span className="text-lg font-bold">{seatNumber}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="size-3 rounded border-2 border-sky bg-sky-light" /> Libre
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-3 rounded border-2 border-muted bg-muted/50" /> Reservado
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar: piloto + precio + CTA */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Piloto</CardTitle>
            </CardHeader>
            <CardContent>
              <PilotBadge
                pilot={flight.pilot}
                verified={flight.pilot_verification.verified}
                licenseType={flight.pilot_verification.license_type}
                variant="full"
              />
            </CardContent>
          </Card>

          <Card className="border-sky/30 bg-sky-light/30">
            <CardHeader className="space-y-1 pb-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Precio por asiento</p>
              <CardTitle className="text-3xl text-sky-dark">{formatARS(flight.price_per_seat)}</CardTitle>
              <CardDescription>
                Costo total del vuelo: {formatARS(totalRevenue)} entre {flight.seats_total} asientos
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <BookingDialog
                flightId={flight.id}
                origin={flight.origin}
                destination={flight.destination}
                departureAt={flight.departure_at}
                pricePerSeat={Number(flight.price_per_seat)}
                pilotName={flight.pilot.full_name ?? 'Piloto'}
                seatsAvailable={flight.seats_available}
                disabledReason={bookingDisabledReason}
              />
              {alreadyBookedId && (
                <Link
                  href={`/bookings/${alreadyBookedId}`}
                  className="block text-center text-xs text-sky-dark underline"
                >
                  Ver tu comprobante
                </Link>
              )}
              <p className="text-center text-xs text-muted-foreground">
                Sale {formatRelative(flight.departure_at)}
              </p>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="flex gap-2 pt-6 text-xs text-amber-900">
              <AlertTriangle className="size-4 shrink-0" />
              <p>
                AirLink prohíbe acuerdos por fuera de la app. Cualquier pago o coordinación se
                hace dentro de la plataforma.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
