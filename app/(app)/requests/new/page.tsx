import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, BadgeAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/empty-state';
import { NewRequestForm } from './new-request-form';
import { getCurrentUser } from '@/lib/queries/profiles';

export default async function NewRequestPage() {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  // Cualquier rol que incluya pasajero puede pedir vuelos.
  const canRequest = me.profile.role === 'passenger' || me.profile.role === 'both';
  if (!canRequest) {
    return (
      <div className="container max-w-2xl py-8">
        <EmptyState
          icon={BadgeAlert}
          title="Solo pasajeros pueden publicar pedidos"
          description="Si querés solicitar vuelos, actualizá tu rol a pasajero (o ambos) desde el perfil."
          action={
            <Button asChild variant="outline">
              <Link href="/profile">Ir a mi perfil</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="container max-w-3xl space-y-6 py-8">
      <Link
        href="/requests"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Volver a pedidos
      </Link>

      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Publicá un pedido</h1>
        <p className="text-muted-foreground">
          Contale a la comunidad a dónde querés ir y cuánto estás dispuesto a pagar. Si un piloto te
          acepta, coordinan el vuelo por la app.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <NewRequestForm />
        </CardContent>
      </Card>
    </div>
  );
}
