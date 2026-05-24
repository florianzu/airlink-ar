import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, BadgeAlert, PlaneTakeoff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/empty-state';
import { NewFlightForm } from './new-flight-form';
import { getCurrentUser, getMyAircraft, getMyCredentials, isPilotVerified } from '@/lib/queries/profiles';

export default async function NewFlightPage() {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  const isPilot = me.profile.role === 'pilot' || me.profile.role === 'both';
  if (!isPilot) {
    return (
      <div className="container max-w-2xl py-8">
        <EmptyState
          icon={BadgeAlert}
          title="Esta sección es para pilotos"
          description="Si querés publicar vuelos, actualizá tu rol en el perfil."
          action={
            <Button asChild variant="outline">
              <Link href="/profile">Ir a mi perfil</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const [aircraft, credentials] = await Promise.all([
    getMyAircraft(me.profile.id),
    getMyCredentials(me.profile.id)
  ]);
  const verified = isPilotVerified(credentials);

  return (
    <div className="container max-w-3xl space-y-6 py-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Volver al feed
      </Link>

      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Publicá tu vuelo</h1>
        <p className="text-muted-foreground">
          Compartí el costo de tu vuelo con pasajeros. Recordá: los pilotos privados no pueden lucrar — el monto total ofrecido no puede superar el costo operativo estimado.
        </p>
      </div>

      {!verified ? (
        <Card className="border-amber-200 bg-amber-50/30">
          <CardHeader>
            <CardTitle className="text-amber-900">Tu licencia está pendiente de verificación</CardTitle>
            <CardDescription className="text-amber-800">
              Solo pilotos con licencia verificada pueden publicar vuelos compartidos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href={credentials.length === 0 ? '/profile/credentials/new' : '/profile'}>
                {credentials.length === 0 ? 'Cargar mi licencia' : 'Ir a mi perfil'}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : aircraft.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Necesitás cargar un avión</CardTitle>
            <CardDescription>
              Para publicar un vuelo necesitás tener al menos un avión asociado a tu perfil.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/profile/aircraft/new">
                <PlaneTakeoff /> Agregar avión
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <NewFlightForm aircraft={aircraft} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
