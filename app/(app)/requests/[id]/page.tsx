import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  BriefcaseBusiness,
  Calendar,
  HandCoins,
  MessageCircle,
  Phone
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RouteDisplay } from '@/components/route-display';
import { AcceptRequestButton } from './accept-button';
import { CancelRequestButton } from './cancel-button';
import {
  canAcceptRequest,
  getRequestById
} from '@/lib/queries/flight-requests';
import { getMyCredentials } from '@/lib/queries/profiles';
import { createClient } from '@/lib/supabase/server';
import { formatARS, formatDateLong, formatRelative, initials } from '@/lib/formatters';
import type { RequestStatus } from '@/lib/types/database';

const STATUS_BADGE: Record<
  RequestStatus,
  { label: string; variant: 'info' | 'success' | 'muted' | 'destructive' }
> = {
  open: { label: 'Abierto', variant: 'info' },
  accepted: { label: 'Aceptado', variant: 'success' },
  cancelled: { label: 'Cancelado', variant: 'destructive' },
  completed: { label: 'Completado', variant: 'muted' }
};

export default async function RequestDetailPage({ params }: { params: { id: string } }) {
  const request = await getRequestById(params.id);
  if (!request || !request.passenger) notFound();

  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const isOwnRequest = request.passenger_id === user.id;
  const isPilotAccepted = request.accepted_by === user.id;
  const status = STATUS_BADGE[request.status];

  // Pre-chequeo de permisos para mostrar el CTA correcto al piloto.
  const credentials = await getMyCredentials(user.id);
  const acceptCheck = canAcceptRequest(request, { id: user.id, credentials });

  return (
    <div className="container max-w-4xl space-y-6 py-8">
      <Link
        href="/requests"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Volver a pedidos
      </Link>

      {/* Encabezado: ruta + estado */}
      <Card>
        <CardHeader className="space-y-6">
          <div className="flex items-start justify-between gap-3">
            <RouteDisplay origin={request.origin} destination={request.destination} size="lg" />
            <Badge variant={status.variant} className="text-sm">
              {status.label}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t pt-4 text-sm sm:grid-cols-3">
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <Calendar className="size-3" /> Fecha deseada
              </p>
              <p className="font-medium capitalize">{formatDateLong(request.desired_date)}</p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <HandCoins className="size-3" /> Monto ofrecido
              </p>
              <p className="font-semibold text-emerald-700">{formatARS(request.offered_amount)}</p>
            </div>
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                Publicado
              </p>
              <p className="font-medium">{formatRelative(request.created_at)}</p>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Columna principal */}
        <div className="space-y-6 md:col-span-2">
          {request.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas del pasajero</CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-sm text-muted-foreground">
                {request.notes}
              </CardContent>
            </Card>
          )}

          {request.requires_commercial && (
            <Card className="border-amber-200 bg-amber-50/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-900">
                  <BriefcaseBusiness className="size-5" /> Requiere licencia comercial
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-amber-900">
                <p>
                  Este vuelo implica una contraprestación económica para el piloto. Solo pilotos con
                  licencia <strong>comercial verificada</strong> pueden aceptarlo. La regla se aplica a
                  nivel base de datos (RLS) — los pilotos privados no pueden aceptar aunque la UI se los
                  ofrezca por error.
                </p>
              </CardContent>
            </Card>
          )}

          {request.status === 'accepted' && request.accepted_by_profile && (
            <Card className="border-emerald-200 bg-emerald-50/30">
              <CardHeader>
                <CardTitle className="text-emerald-900">Pedido aceptado</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <p className="text-emerald-900">
                  {isOwnRequest
                    ? 'Un piloto aceptó tu pedido. Coordiná directamente por la app.'
                    : isPilotAccepted
                      ? 'Aceptaste este pedido. Coordiná con el pasajero los últimos detalles.'
                      : 'Este pedido ya fue tomado por otro piloto.'}
                </p>

                {(isOwnRequest || isPilotAccepted) && (
                  <div className="space-y-3 rounded-md border bg-background p-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-10">
                        {(isOwnRequest
                          ? request.accepted_by_profile.avatar_url
                          : request.passenger.avatar_url) && (
                          <AvatarImage
                            src={
                              (isOwnRequest
                                ? request.accepted_by_profile.avatar_url
                                : request.passenger.avatar_url) ?? undefined
                            }
                            alt=""
                          />
                        )}
                        <AvatarFallback>
                          {initials(
                            isOwnRequest
                              ? request.accepted_by_profile.full_name
                              : request.passenger.full_name
                          )}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          {isOwnRequest ? 'Piloto' : 'Pasajero'}
                        </p>
                        <p className="font-medium">
                          {(isOwnRequest
                            ? request.accepted_by_profile.full_name
                            : request.passenger.full_name) ?? '—'}
                        </p>
                      </div>
                    </div>

                    {(isOwnRequest
                      ? request.accepted_by_profile.phone
                      : request.passenger.phone) ? (
                      <a
                        href={`tel:${
                          isOwnRequest
                            ? request.accepted_by_profile.phone
                            : request.passenger.phone
                        }`}
                        className="flex items-center gap-2 text-sm font-medium text-sky-dark hover:underline"
                      >
                        <Phone className="size-4" />
                        {isOwnRequest
                          ? request.accepted_by_profile.phone
                          : request.passenger.phone}
                      </a>
                    ) : (
                      <p className="flex items-center gap-2 text-xs text-muted-foreground">
                        <MessageCircle className="size-4" /> Sin teléfono cargado. Coordinen por la app.
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar: pasajero + CTA */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Pasajero</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <Avatar className="size-12">
                  {request.passenger.avatar_url && (
                    <AvatarImage
                      src={request.passenger.avatar_url}
                      alt={request.passenger.full_name ?? ''}
                    />
                  )}
                  <AvatarFallback>{initials(request.passenger.full_name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium">{request.passenger.full_name ?? 'Pasajero'}</p>
                  <p className="text-xs text-muted-foreground">
                    {request.passenger.rating_avg != null && request.passenger.rating_count > 0
                      ? `${request.passenger.rating_avg.toFixed(2)} ★ (${request.passenger.rating_count})`
                      : 'Sin ratings todavía'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {request.passenger.completed_flights}{' '}
                    {request.passenger.completed_flights === 1 ? 'vuelo completado' : 'vuelos completados'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-sky/30 bg-sky-light/30">
            <CardHeader className="space-y-1 pb-3">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Monto ofrecido</p>
              <CardTitle className="text-3xl text-sky-dark">{formatARS(request.offered_amount)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isOwnRequest && request.status === 'open' && (
                <>
                  <p className="text-center text-xs text-muted-foreground">
                    Tu pedido está visible para todos los pilotos verificados.
                  </p>
                  <CancelRequestButton requestId={request.id} />
                </>
              )}

              {!isOwnRequest && request.status === 'open' && (
                <AcceptRequestButton
                  requestId={request.id}
                  origin={request.origin}
                  destination={request.destination}
                  desiredDate={request.desired_date}
                  offeredAmount={Number(request.offered_amount)}
                  passengerName={request.passenger.full_name ?? 'Pasajero'}
                  requiresCommercial={request.requires_commercial}
                  disabledReason={acceptCheck.allowed ? null : acceptCheck.reason ?? 'No podés aceptar este pedido'}
                />
              )}

              {request.status === 'cancelled' && (
                <p className="text-center text-xs text-muted-foreground">
                  Este pedido fue cancelado.
                </p>
              )}

              {request.status === 'completed' && (
                <p className="text-center text-xs text-muted-foreground">
                  Este pedido ya se completó.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="flex gap-2 pt-6 text-xs text-amber-900">
              <AlertTriangle className="size-4 shrink-0" />
              <p>
                AirLink prohíbe acuerdos por fuera de la app. Cualquier pago o coordinación se hace
                dentro de la plataforma.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
