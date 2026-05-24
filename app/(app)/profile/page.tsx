import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  BadgeCheck,
  CalendarDays,
  Clock,
  Clock3,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Plane,
  PlusCircle,
  ShieldAlert,
  Star,
  Hash,
  Ticket
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/empty-state';
import {
  getCurrentUser,
  getMyAircraft,
  getMyCredentials,
  getMyRatings,
  isPilotVerified
} from '@/lib/queries/profiles';
import { getMyRentals } from '@/lib/queries/rentals';
import { formatARS, formatDate, formatRelative, initials } from '@/lib/formatters';
import { cn } from '@/lib/utils';

export default async function ProfilePage() {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  const isPilot = me.profile.role === 'pilot' || me.profile.role === 'both';
  const [aircraft, credentials, ratings, rentals] = await Promise.all([
    isPilot ? getMyAircraft(me.profile.id) : Promise.resolve([]),
    isPilot ? getMyCredentials(me.profile.id) : Promise.resolve([]),
    getMyRatings(me.profile.id),
    isPilot ? getMyRentals(me.profile.id) : Promise.resolve([])
  ]);

  const verified = isPilotVerified(credentials);

  return (
    <div className="container max-w-5xl space-y-6 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-6 rounded-xl border bg-white p-6 shadow-sm">
        <Avatar className="size-20">
          {me.profile.avatar_url && <AvatarImage src={me.profile.avatar_url} alt={me.profile.full_name ?? ''} />}
          <AvatarFallback className="text-xl">{initials(me.profile.full_name)}</AvatarFallback>
        </Avatar>
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{me.profile.full_name}</h1>
            {verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-light px-2 py-0.5 text-xs font-medium text-sky-dark">
                <BadgeCheck className="size-3.5" strokeWidth={2.5} />
                Verificado
              </span>
            )}
          </div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="capitalize">{me.profile.role === 'both' ? 'Piloto + Pasajero' : me.profile.role}</span>
            {me.email && (
              <span className="flex items-center gap-1">
                <Mail className="size-3" /> {me.email}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Hash className="size-3" /> {me.profile.dni}
            </span>
            <span className="flex items-center gap-1">
              <Phone className="size-3" /> {me.profile.phone}
            </span>
          </p>
          <div className="flex gap-4 pt-1 text-sm">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Plane className="size-3.5" /> {me.profile.completed_flights} {me.profile.completed_flights === 1 ? 'vuelo completado' : 'vuelos completados'}
            </span>
            {me.profile.rating_avg != null && me.profile.rating_count > 0 && (
              <span className="flex items-center gap-1 text-muted-foreground">
                <Star className="size-3.5 fill-amber-400 text-amber-400" />
                {me.profile.rating_avg.toFixed(2)} ({me.profile.rating_count})
              </span>
            )}
          </div>
        </div>
        <Button asChild variant="outline">
          <Link href="/profile/bookings">
            <Ticket />
            Mis reservas
          </Link>
        </Button>
      </div>

      {isPilot && (
        <>
          {/* Credenciales */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle>Credenciales de piloto</CardTitle>
                <CardDescription>Tu licencia tiene que estar verificada para publicar vuelos.</CardDescription>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/profile/credentials/new">
                  <PlusCircle />
                  Cargar licencia
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {credentials.length === 0 ? (
                <EmptyState
                  icon={ShieldAlert}
                  title="Todavía no cargaste tu licencia"
                  description="Sin licencia verificada no podés publicar vuelos. Cargá los datos y nuestro equipo la revisa."
                />
              ) : (
                <div className="space-y-2">
                  {credentials.map((c) => (
                    <div
                      key={c.id}
                      className={cn(
                        'flex items-center justify-between rounded-md border bg-card p-4',
                        c.verified ? 'border-sky/40' : 'border-amber-200 bg-amber-50/40'
                      )}
                    >
                      <div className="space-y-0.5">
                        <p className="font-medium capitalize">
                          Licencia {c.license_type === 'commercial' ? 'comercial' : 'privada'}
                          <span className="ml-2 text-xs text-muted-foreground">#{c.license_number}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {c.license_expiry ? `Vence ${formatDate(c.license_expiry)}` : 'Sin vencimiento'}
                        </p>
                      </div>
                      {c.verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-light px-2 py-1 text-xs font-medium text-sky-dark">
                          <BadgeCheck className="size-3.5" /> Verificada
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900">
                          <Clock3 className="size-3.5" /> Pendiente
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Aviones */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle>Mis aviones</CardTitle>
                <CardDescription>Necesitás al menos uno para publicar vuelos o alquilar.</CardDescription>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/profile/aircraft/new">
                  <PlusCircle />
                  Agregar avión
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {aircraft.length === 0 ? (
                <EmptyState
                  icon={Plane}
                  title="Todavía no agregaste ningún avión"
                  description="Cargá el modelo, matrícula y costo operativo para empezar a publicar vuelos compartidos."
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {aircraft.map((a) => (
                    <div key={a.id} className="space-y-1 rounded-md border bg-card p-4">
                      <p className="font-medium">
                        {a.model}
                        <span className="ml-2 text-xs text-muted-foreground">{a.registration}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">{a.seats} asientos · Base {a.base_airport}</p>
                      <p className="text-xs text-muted-foreground">Costo operativo: {formatARS(a.hourly_cost)} / hora</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Alquileres publicados */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle>Mis publicaciones de alquiler</CardTitle>
                <CardDescription>
                  Aviones que tenés en el marketplace de alquiler. Pausá o eliminá desde el detalle.
                </CardDescription>
              </div>
              <Button asChild size="sm" variant="outline" disabled={aircraft.length === 0}>
                <Link href="/rentals/new">
                  <PlusCircle />
                  Publicar alquiler
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {rentals.length === 0 ? (
                <EmptyState
                  icon={KeyRound}
                  title="Todavía no publicaste ningún alquiler"
                  description={
                    aircraft.length === 0
                      ? 'Primero cargá un avión y después podés publicarlo en el marketplace.'
                      : 'Publicá tu avión por hora o por día para que otros pilotos puedan alquilarlo.'
                  }
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {rentals.map((r) => (
                    <Link
                      key={r.id}
                      href={`/rentals/${r.id}`}
                      className={cn(
                        'space-y-2 rounded-md border bg-card p-4 transition-shadow hover:shadow-sm',
                        !r.available && 'opacity-70'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium">
                          {r.aircraft?.model ?? 'Avión'}
                          <span className="ml-2 text-xs text-muted-foreground">
                            {r.aircraft?.registration}
                          </span>
                        </p>
                        <Badge variant={r.available ? 'success' : 'muted'} className="text-[10px]">
                          {r.available ? 'Disponible' : 'Pausado'}
                        </Badge>
                      </div>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="size-3" /> {r.location}
                      </p>
                      <div className="space-y-0.5 text-xs">
                        {r.hourly_price != null && (
                          <p className="flex items-center justify-between">
                            <span className="flex items-center gap-1 text-muted-foreground">
                              <Clock className="size-3" /> Hora
                            </span>
                            <span className="font-semibold">{formatARS(r.hourly_price)}</span>
                          </p>
                        )}
                        {r.daily_price != null && (
                          <p className="flex items-center justify-between">
                            <span className="flex items-center gap-1 text-muted-foreground">
                              <CalendarDays className="size-3" /> Día
                            </span>
                            <span className="font-semibold">{formatARS(r.daily_price)}</span>
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Ratings recibidos */}
      <Card>
        <CardHeader>
          <CardTitle>Calificaciones recibidas</CardTitle>
          <CardDescription>
            {ratings.length === 0
              ? 'Tus calificaciones van a aparecer acá cuando completes tu primer vuelo.'
              : `${ratings.length} ${ratings.length === 1 ? 'calificación' : 'calificaciones'} recibidas.`}
          </CardDescription>
        </CardHeader>
        {ratings.length > 0 && (
          <CardContent className="space-y-3">
            {ratings.map((r) => (
              <div key={r.id} className="space-y-2 rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Avatar className="size-7">
                      {r.from_profile?.avatar_url && (
                        <AvatarImage src={r.from_profile.avatar_url} alt={r.from_profile.full_name ?? ''} />
                      )}
                      <AvatarFallback className="text-xs">{initials(r.from_profile?.full_name)}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">{r.from_profile?.full_name ?? 'Usuario'}</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          'size-3.5',
                          i < r.stars ? 'fill-amber-400 text-amber-400' : 'fill-muted text-muted'
                        )}
                      />
                    ))}
                  </div>
                </div>
                {r.comment && <p className="text-sm text-muted-foreground">{r.comment}</p>}
                <p className="text-xs text-muted-foreground">{formatRelative(r.created_at)}</p>
              </div>
            ))}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
