import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NewAircraftForm } from './new-aircraft-form';
import { getCurrentUser } from '@/lib/queries/profiles';

export default async function NewAircraftPage() {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  // Pasajeros puros no necesitan cargar aviones.
  if (me.profile.role === 'passenger') {
    redirect('/profile');
  }

  return (
    <div className="container max-w-2xl space-y-6 py-8">
      <Link
        href="/profile"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Volver al perfil
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Agregar avión</CardTitle>
          <CardDescription>
            Cargá los datos de tu aeronave. El costo operativo se usa para verificar que los vuelos compartidos no excedan ese límite.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NewAircraftForm />
        </CardContent>
      </Card>
    </div>
  );
}
