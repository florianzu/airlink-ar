import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Clock,
  Hash,
  MapPin,
  Phone,
  Plane,
  Users
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OwnerActions } from './owner-actions';
import { getRentalById } from '@/lib/queries/rentals';
import { createClient } from '@/lib/supabase/server';
import { formatARS, formatRelative, initials } from '@/lib/formatters';

export default async function RentalDetailPage({ params }: { params: { id: string } }) {
  const rental = await getRentalById(params.id);
  if (!rental || !rental.aircraft || !rental.owner) notFound();

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const isOwner = rental.owner_id === user.id;

  return (
    <div className="container max-w-4xl space-y-6 py-8">
      <Link
        href="/rentals"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Volver a alquileres
      </Link>

      {/* Encabezado */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                <Plane className="size-6 -rotate-45 text-sky-dark" strokeWidth={2.5} />
                {rental.aircraft.model}
              </p>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Hash className="size-3.5" />
                {rental.aircraft.registration}
              </p>
            </div>
            {rental.available ? (
              <Badge variant="success" className="text-sm">Disponible</Badge>
            ) : (
              <Badge variant="muted" className="text-sm">Pausado</Badge>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 border-t pt-4 text-sm sm:grid-cols-3">
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <MapPin className="size-3" /> Ubicación
              </p>
              <p className="font-medium">{rental.location}</p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <Users className="size-3" /> Capacidad
              </p>
              <p className="font-medium">{rental.aircraft.seats} asientos</p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                Publicado
              </p>
              <p className="font-medium">{formatRelative(rental.created_at)}</p>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Columna principal */}
        <div className="space-y-6 md:col-span-2">
          {rental.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas del dueño</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-sm text-muted-foreground">
                {rental.notes}
              </CardContent>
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
                  <p className="font-medium">{rental.aircraft.model}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Matrícula</p>
                  <p className="font-medium">{rental.aircraft.registration}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Asientos</p>
                  <p className="font-medium">{rental.aircraft.seats}</p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-xs uppercase tracking-wide text-muted-foreground">
                    <MapPin className="size-3" /> Base
                  </p>
                  <p className="font-medium">{rental.aircraft.base_airport}</p>
                </div>
              </div>
              <div className="border-t pt-3 text-xs text-muted-foreground">
                Costo operativo del dueño: {formatARS(rental.aircraft.hourly_cost)} / hora — solo para referencia.
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar: precio + dueño + CTA */}
        <div className="space-y-6">
          <Card className="border-sky/30 bg-sky-light/30">
            <CardHeader className="space-y-1 pb-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Tarifas</p>
            </CardHeader>
            <CardContent className="space-y-2">
              {rental.hourly_price != null && (
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock className="size-4" /> Por hora
                  </p>
                  <p className="text-xl font-bold tracking-tight text-sky-dark">
                    {formatARS(rental.hourly_price)}
                  </p>
                </div>
              )}
              {rental.daily_price != null && (
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarDays className="size-4" /> Por día
                  </p>
                  <p className="text-xl font-bold tracking-tight text-sky-dark">
                    {formatARS(rental.daily_price)}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dueño</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <Avatar className="size-12">
                  {rental.owner.avatar_url && (
                    <AvatarImage src={rental.owner.avatar_url} alt={rental.owner.full_name ?? ''} />
                  )}
                  <AvatarFallback>{initials(rental.owner.full_name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium">{rental.owner.full_name ?? 'Dueño'}</p>
                  <p className="text-xs text-muted-foreground">
                    {rental.owner.rating_avg != null && rental.owner.rating_count > 0
                      ? `${rental.owner.rating_avg.toFixed(2)} ★ (${rental.owner.rating_count})`
                      : 'Sin ratings todavía'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {rental.owner.completed_flights}{' '}
                    {rental.owner.completed_flights === 1 ? 'vuelo completado' : 'vuelos completados'}
                  </p>
                </div>
              </div>

              {!isOwner && rental.available && (
                rental.owner.phone ? (
                  <a
                    href={`tel:${rental.owner.phone}`}
                    className="flex w-full items-center justify-center gap-2 rounded-md border bg-background px-3 py-2 text-sm font-medium text-sky-dark transition-colors hover:bg-muted"
                  >
                    <Phone className="size-4" />
                    {rental.owner.phone}
                  </a>
                ) : (
                  <p className="text-center text-xs text-muted-foreground">
                    El dueño no cargó teléfono.
                  </p>
                )
              )}

              {!isOwner && !rental.available && (
                <p className="rounded-md border bg-muted/40 p-3 text-center text-xs text-muted-foreground">
                  La publicación está pausada. Volvé más tarde o buscá otra opción.
                </p>
              )}

              {isOwner && <OwnerActions rentalId={rental.id} available={rental.available} />}
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="flex gap-2 pt-6 text-xs text-amber-900">
              <AlertTriangle className="size-4 shrink-0" />
              <p>
                Coordiná inspección, seguro y forma de pago directamente con el dueño. AirLink no
                interviene en los acuerdos de alquiler entre pilotos.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
