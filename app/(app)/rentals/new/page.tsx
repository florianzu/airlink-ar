import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, BadgeAlert, PlaneTakeoff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/empty-state';
import { NewRentalForm } from './new-rental-form';
import { getCurrentUser, getMyAircraft } from '@/lib/queries/profiles';

export default async function NewRentalPage() {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  const isPilot = me.profile.role === 'pilot' || me.profile.role === 'both';
  if (!isPilot) {
    return (
      <div className="container max-w-2xl py-8">
        <EmptyState
          icon={BadgeAlert}
          title="Solo pilotos pueden publicar alquileres"
          description="Tenés que tener rol de piloto (o ambos) para ofrecer aviones en alquiler."
          action={
            <Button asChild variant="outline">
              <Link href="/profile">Ir a mi perfil</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const aircraft = await getMyAircraft(me.profile.id);

  return (
    <div className="container max-w-3xl space-y-6 py-8">
      <Link
        href="/rentals"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Volver a alquileres
      </Link>

      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Publicar avión en alquiler</h1>
        <p className="text-muted-foreground">
          Definí tarifa, ubicación y notas. La publicación queda visible para todos los pilotos
          autenticados. Coordinás los términos del alquiler directamente con quien te contacte.
        </p>
      </div>

      {aircraft.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Necesitás cargar un avión primero</CardTitle>
            <CardDescription>
              Para publicar un alquiler tenés que tener al menos un avión asociado a tu perfil.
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
            <NewRentalForm aircraft={aircraft} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
