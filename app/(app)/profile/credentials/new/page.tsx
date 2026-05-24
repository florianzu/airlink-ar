import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Info } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NewCredentialsForm } from './new-credentials-form';
import { getCurrentUser } from '@/lib/queries/profiles';

export default async function NewCredentialsPage() {
  const me = await getCurrentUser();
  if (!me) redirect('/login');
  if (me.profile.role === 'passenger') redirect('/profile');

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
          <CardTitle>Cargar licencia de piloto</CardTitle>
          <CardDescription>
            Cargá los datos de tu licencia. El equipo de AirLink valida la documentación y te avisa cuando esté verificada.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 rounded-md border border-sky/30 bg-sky-light/30 p-3 text-xs text-sky-dark">
            <Info className="size-4 shrink-0" />
            <p>
              Tu licencia queda en estado <strong>pendiente</strong> hasta que el equipo de AirLink la valide. Solo podés publicar vuelos compartidos con una licencia verificada, y solo pilotos con licencia <strong>comercial</strong> verificada pueden aceptar pedidos de pasajeros con lucro.
            </p>
          </div>
          <NewCredentialsForm />
        </CardContent>
      </Card>
    </div>
  );
}
