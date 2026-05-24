import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Plane, Star, Ticket } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PilotBadge } from '@/components/pilot-badge';
import { PilotBookingActions } from '@/components/pilot-booking-actions';
import { RatingForm } from '@/components/rating-form';
import { RouteDisplay } from '@/components/route-display';
import { PrintButton } from './print-button';
import { createClient } from '@/lib/supabase/server';
import { formatBookingNumber, getBookingById } from '@/lib/queries/bookings';
import { getRatingsForBooking } from '@/lib/queries/ratings';
import { formatARS, formatDateLong, formatTime, initials } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { BookingStatus } from '@/lib/types/database';

const STATUS_LABEL: Record<BookingStatus, { label: string; variant: 'success' | 'info' | 'warning' | 'muted' | 'destructive' }> = {
  reserved: { label: 'Reservada (pago pendiente)', variant: 'warning' },
  paid: { label: 'Pagada', variant: 'success' },
  flown: { label: 'Volada', variant: 'info' },
  cancelled: { label: 'Cancelada', variant: 'destructive' },
  no_show: { label: 'No-show', variant: 'destructive' }
};

export default async function BookingPage({ params }: { params: { id: string } }) {
  const booking = await getBookingById(params.id);
  if (!booking || !booking.flight || !booking.flight.pilot || !booking.flight.aircraft) {
    notFound();
  }

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // La RLS ya restringe getBookingById al pasajero o al piloto del vuelo.
  // Pero por defensa: si llegó hasta acá, validamos visualmente quién es.
  const isPassenger = booking.passenger_id === user.id;
  const isPilot = booking.flight.pilot.id === user.id;
  const departed = new Date(booking.flight.departure_at).getTime() <= Date.now();
  const canClose = isPilot && departed && (booking.status === 'paid' || booking.status === 'reserved');

  const ratings = booking.status === 'flown' ? await getRatingsForBooking(booking.id) : [];
  const myRating = ratings.find((r) => r.from_user === user.id) ?? null;
  const otherRating = ratings.find((r) => r.from_user !== user.id) ?? null;

  const counterpartName = isPassenger
    ? booking.flight.pilot.full_name ?? 'Piloto'
    : booking.passenger?.full_name ?? 'Pasajero';
  const counterpartAvatar = isPassenger
    ? booking.flight.pilot.avatar_url
    : booking.passenger?.avatar_url ?? null;
  const counterpartRole: 'piloto' | 'pasajero' = isPassenger ? 'piloto' : 'pasajero';

  const status = STATUS_LABEL[booking.status];
  const bookingNumber = formatBookingNumber(booking.id);

  return (
    <div className="container max-w-3xl space-y-6 py-8 print:max-w-full print:py-0">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/profile/bookings"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Mis reservas
        </Link>
        <PrintButton />
      </div>

      {/* Comprobante */}
      <Card className="overflow-hidden print:shadow-none print:border-0">
        <CardHeader className="space-y-4 border-b bg-sky-light/30 print:bg-white">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <Plane className="size-6 -rotate-45 text-sky-dark" strokeWidth={2.5} />
              <span className="text-2xl font-bold tracking-tight text-sky-dark">AirLink</span>
            </div>
            <Badge variant={status.variant} className="text-sm">
              {booking.status === 'paid' && <CheckCircle2 className="size-3.5" />}
              {status.label}
            </Badge>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="flex items-center gap-1 text-xs uppercase tracking-wide text-muted-foreground">
                <Ticket className="size-3" /> Número de reserva
              </p>
              <p className="font-mono text-2xl font-bold tracking-tight">{bookingNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Asiento</p>
              <p className="text-3xl font-bold tracking-tight">#{booking.seat_number}</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <RouteDisplay origin={booking.flight.origin} destination={booking.flight.destination} size="lg" />

          <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t pt-6 text-sm sm:grid-cols-3">
            <div className="space-y-0.5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Fecha</p>
              <p className="font-medium capitalize">{formatDateLong(booking.flight.departure_at)}</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Hora de salida</p>
              <p className="font-medium">{formatTime(booking.flight.departure_at)} hs</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Avión</p>
              <p className="font-medium">{booking.flight.aircraft.model}</p>
              <p className="text-xs text-muted-foreground">{booking.flight.aircraft.registration}</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Pasajero</p>
              <p className="font-medium">{booking.passenger?.full_name ?? '—'}</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Precio pagado</p>
              <p className="font-medium">{formatARS(booking.flight.price_per_seat)}</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Pago confirmado</p>
              <p className="font-medium">
                {booking.payment_simulated_at ? formatDateLong(booking.payment_simulated_at) : '—'}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t pt-6">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Piloto</p>
            <PilotBadge
              pilot={booking.flight.pilot}
              verified={true}
              licenseType={null}
              variant="full"
            />
          </div>

          <div className="rounded-md border border-sky/30 bg-sky-light/30 p-4 text-xs text-sky-dark">
            <p className="font-medium">Recordá llegar 30 minutos antes de la salida.</p>
            <p className="mt-1">
              Presentá este comprobante (impreso o en pantalla) al piloto. Cualquier coordinación
              adicional se hace por la app — está prohibido cerrar acuerdos por fuera.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Pilot: cierre de vuelo */}
      {canClose && booking.passenger && (
        <Card className="border-sky/40 print:hidden">
          <CardHeader>
            <CardTitle className="text-base">Cerrá la reserva</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              El vuelo ya salió. Marcá si {booking.passenger.full_name ?? 'el pasajero'} efectivamente
              voló o reportá un no-show. Una vez marcado como volado, ambos van a poder calificarse.
            </p>
            <PilotBookingActions
              bookingId={booking.id}
              passengerName={booking.passenger.full_name ?? 'el pasajero'}
              variant="block"
            />
          </CardContent>
        </Card>
      )}

      {/* Rating bidireccional (booking flown) */}
      {booking.status === 'flown' && (
        <Card className="border-amber-200 print:hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Star className="size-5 fill-amber-400 text-amber-400" />
              Calificación
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {myRating ? (
              <div className="space-y-2 rounded-md border bg-emerald-50/40 p-3">
                <p className="text-xs uppercase tracking-wide text-emerald-900">
                  Ya calificaste al {counterpartRole}
                </p>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={cn(
                        'size-4',
                        i < myRating.stars
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-muted text-muted-foreground/40'
                      )}
                    />
                  ))}
                </div>
                {myRating.comment && (
                  <p className="whitespace-pre-line text-sm text-muted-foreground">
                    {myRating.comment}
                  </p>
                )}
              </div>
            ) : (
              <RatingForm
                bookingId={booking.id}
                counterpartName={counterpartName}
                counterpartAvatarUrl={counterpartAvatar}
                counterpartRole={counterpartRole}
              />
            )}

            {/* Lo que dijo la contraparte (si ya rateó) */}
            {otherRating && (
              <div className="space-y-2 rounded-md border bg-card p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar className="size-7">
                      {otherRating.from_profile?.avatar_url && (
                        <AvatarImage
                          src={otherRating.from_profile.avatar_url}
                          alt={otherRating.from_profile.full_name ?? ''}
                        />
                      )}
                      <AvatarFallback className="text-xs">
                        {initials(otherRating.from_profile?.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">
                      {otherRating.from_profile?.full_name ?? 'Usuario'}
                    </span>
                    <span className="text-xs text-muted-foreground">te calificó</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          'size-3.5',
                          i < otherRating.stars
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-muted text-muted-foreground/40'
                        )}
                      />
                    ))}
                  </div>
                </div>
                {otherRating.comment && (
                  <p className="whitespace-pre-line text-sm text-muted-foreground">
                    {otherRating.comment}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {booking.status === 'no_show' && isPassenger && (
        <Card className="border-destructive/30 print:hidden">
          <CardHeader>
            <CardTitle className="text-base text-destructive">Reserva marcada como no-show</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>
              El piloto reportó que no te presentaste. Si creés que es un error, contactá a soporte
              para disputar la decisión.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
