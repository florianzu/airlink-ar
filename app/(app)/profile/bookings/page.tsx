import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Calendar, Plane, Ticket, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/empty-state';
import { PendingRatingsBanner } from '@/components/pending-ratings-banner';
import { PilotBookingActions } from '@/components/pilot-booking-actions';
import { RouteDisplay } from '@/components/route-display';
import { getCurrentUser } from '@/lib/queries/profiles';
import { formatBookingNumber, getBookingsForMyFlights, getMyBookings } from '@/lib/queries/bookings';
import { formatARS, formatDateTime, initials } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { BookingStatus } from '@/lib/types/database';

const SEAT_STATUS_STYLES: Record<BookingStatus | 'empty', string> = {
  empty: 'border-dashed border-muted-foreground/30 bg-muted/10 text-muted-foreground',
  reserved: 'border-amber-300 bg-amber-50 text-amber-900',
  paid: 'border-sky bg-sky-light text-sky-dark',
  flown: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  cancelled: 'border-muted bg-muted/40 text-muted-foreground line-through',
  no_show: 'border-destructive/40 bg-destructive/10 text-destructive'
};

const SEAT_STATUS_LABEL: Record<BookingStatus | 'empty', string> = {
  empty: 'Libre',
  reserved: 'Reservado',
  paid: 'Pagado',
  flown: 'Volado',
  cancelled: 'Cancelado',
  no_show: 'No-show'
};

export default async function MyBookingsPage() {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  const isPassenger = me.profile.role === 'passenger' || me.profile.role === 'both';
  const isPilot = me.profile.role === 'pilot' || me.profile.role === 'both';

  const [passengerBookings, pilotFlights] = await Promise.all([
    isPassenger ? getMyBookings(me.profile.id) : Promise.resolve([]),
    isPilot ? getBookingsForMyFlights(me.profile.id) : Promise.resolve([])
  ]);

  const reserved = passengerBookings.filter((b) => b.status === 'reserved' || b.status === 'paid');
  const flown = passengerBookings.filter((b) => b.status === 'flown');

  return (
    <div className="container max-w-5xl space-y-8 py-8">
      <Link
        href="/profile"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Volver al perfil
      </Link>

      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Mis reservas</h1>
        <p className="text-muted-foreground">
          {isPilot && isPassenger
            ? 'Reservas que hiciste como pasajero y reservas en los vuelos que publicaste.'
            : isPilot
              ? 'Reservas en los vuelos que publicaste.'
              : 'Tus reservas actuales y los vuelos que ya volaste.'}
        </p>
      </div>

      <PendingRatingsBanner />

      {/* ===== Vista pasajero ===== */}
      {isPassenger && (
        <section className="space-y-4">
          {isPilot && <h2 className="text-xl font-semibold">Como pasajero</h2>}

          <Tabs defaultValue="reserved" className="w-full">
            <TabsList>
              <TabsTrigger value="reserved">Reservadas ({reserved.length})</TabsTrigger>
              <TabsTrigger value="flown">Voladas ({flown.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="reserved">
              {reserved.length === 0 ? (
                <EmptyState
                  icon={Ticket}
                  title="Todavía no tenés reservas"
                  description="Buscá vuelos en el feed y reservá tu asiento."
                  action={
                    <Button asChild>
                      <Link href="/">Ver vuelos disponibles</Link>
                    </Button>
                  }
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {reserved.map((b) => (
                    <Link
                      key={b.id}
                      href={`/bookings/${b.id}`}
                      className="block rounded-xl border bg-card p-4 transition-shadow hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-2">
                          <p className="font-mono text-xs text-muted-foreground">{formatBookingNumber(b.id)}</p>
                          {b.flight && (
                            <RouteDisplay
                              origin={b.flight.origin}
                              destination={b.flight.destination}
                              size="sm"
                            />
                          )}
                        </div>
                        <Badge variant={b.status === 'paid' ? 'success' : 'warning'}>
                          {SEAT_STATUS_LABEL[b.status]}
                        </Badge>
                      </div>
                      {b.flight && (
                        <div className="mt-3 flex items-center justify-between border-t pt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="size-3" /> {formatDateTime(b.flight.departure_at)}
                          </span>
                          <span>Asiento #{b.seat_number} · {formatARS(b.flight.price_per_seat)}</span>
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="flown">
              {flown.length === 0 ? (
                <EmptyState
                  icon={Plane}
                  title="Tu historial está vacío"
                  description="Acá vas a ver los vuelos que ya volaste con AirLink."
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {flown.map((b) => (
                    <Link
                      key={b.id}
                      href={`/bookings/${b.id}`}
                      className="block rounded-xl border bg-card p-4 transition-shadow hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-2">
                          <p className="font-mono text-xs text-muted-foreground">{formatBookingNumber(b.id)}</p>
                          {b.flight && (
                            <RouteDisplay
                              origin={b.flight.origin}
                              destination={b.flight.destination}
                              size="sm"
                            />
                          )}
                        </div>
                        <Badge variant="info">Volado</Badge>
                      </div>
                      {b.flight && (
                        <div className="mt-3 border-t pt-2 text-xs text-muted-foreground">
                          {formatDateTime(b.flight.departure_at)} · Asiento #{b.seat_number}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </section>
      )}

      {/* ===== Vista piloto ===== */}
      {isPilot && (
        <section className="space-y-4">
          {isPassenger && <h2 className="text-xl font-semibold">Como piloto</h2>}

          {pilotFlights.length === 0 ? (
            <EmptyState
              icon={Plane}
              title="Todavía no publicaste vuelos"
              description="Cuando publiques un vuelo y los pasajeros reserven, vas a ver acá la grilla de asientos."
              action={
                <Button asChild>
                  <Link href="/flights/new">Publicar mi primer vuelo</Link>
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {pilotFlights.map(({ flight, bookings }) => {
                const seats = Array.from({ length: flight.seats_total }, (_, i) => {
                  const seatNumber = i + 1;
                  const booking = bookings.find((b) => b.seat_number === seatNumber);
                  return { seatNumber, booking };
                });
                const departed = new Date(flight.departure_at).getTime() <= Date.now();

                return (
                  <Card key={flight.id}>
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
                      <div className="space-y-1">
                        <CardTitle className="text-lg">
                          {flight.origin} → {flight.destination}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Calendar className="size-3" /> {formatDateTime(flight.departure_at)} hs
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="size-3" /> {flight.seats_total - flight.seats_available} / {flight.seats_total} reservados
                          </span>
                        </CardDescription>
                      </div>
                      <Badge variant={flight.status === 'open' ? 'info' : flight.status === 'full' ? 'warning' : 'muted'}>
                        {flight.status === 'open' ? 'Abierto' : flight.status === 'full' ? 'Lleno' : flight.status}
                      </Badge>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {departed && bookings.some((b) => b.status === 'paid' || b.status === 'reserved') && (
                        <p className="rounded-md border border-sky/30 bg-sky-light/30 px-3 py-2 text-xs text-sky-dark">
                          Este vuelo ya partió. Cerrá las reservas que quedaron abiertas para habilitar las calificaciones.
                        </p>
                      )}
                      <div className="flex flex-wrap gap-3">
                        {seats.map(({ seatNumber, booking }) => {
                          const status: BookingStatus | 'empty' = booking?.status ?? 'empty';
                          const closable =
                            !!booking && departed && (booking.status === 'paid' || booking.status === 'reserved');
                          return (
                            <div
                              key={seatNumber}
                              className={cn(
                                'flex w-40 flex-col gap-1.5 rounded-lg border-2 p-3 text-xs',
                                SEAT_STATUS_STYLES[status]
                              )}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold uppercase tracking-wide">Asiento {seatNumber}</span>
                              </div>
                              {booking ? (
                                <>
                                  <div className="flex items-center gap-2">
                                    <Avatar className="size-6">
                                      {booking.passenger?.avatar_url && (
                                        <AvatarImage src={booking.passenger.avatar_url} alt={booking.passenger.full_name ?? ''} />
                                      )}
                                      <AvatarFallback className="text-[10px]">{initials(booking.passenger?.full_name)}</AvatarFallback>
                                    </Avatar>
                                    <span className="truncate text-xs font-medium">{booking.passenger?.full_name ?? '—'}</span>
                                  </div>
                                  <span className="text-[10px] font-medium uppercase tracking-wide">
                                    {SEAT_STATUS_LABEL[status]}
                                  </span>
                                  {closable && (
                                    <PilotBookingActions
                                      bookingId={booking.id}
                                      passengerName={booking.passenger?.full_name ?? 'el pasajero'}
                                    />
                                  )}
                                  {booking.status === 'flown' && (
                                    <Link
                                      href={`/bookings/${booking.id}`}
                                      className="text-[10px] font-medium text-sky-dark underline"
                                    >
                                      Calificar pasajero →
                                    </Link>
                                  )}
                                </>
                              ) : (
                                <span className="text-[10px] font-medium uppercase tracking-wide">Libre</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
