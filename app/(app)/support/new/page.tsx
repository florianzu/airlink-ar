import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { NewTicketForm } from './new-ticket-form';
import { getCurrentUser } from '@/lib/queries/profiles';

interface SearchParams {
  emergency?: string;
}

export default async function NewTicketPage({ searchParams }: { searchParams: SearchParams }) {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  const defaultEmergency = searchParams.emergency === '1';

  return (
    <div className="container max-w-3xl space-y-6 py-8">
      <Link
        href="/support"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Volver al centro de ayuda
      </Link>

      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {defaultEmergency ? 'Reportar una emergencia' : 'Abrir un ticket'}
        </h1>
        <p className="text-muted-foreground">
          {defaultEmergency
            ? 'Contanos qué está pasando y nuestro equipo recibe la notificación de inmediato.'
            : 'Te respondemos por mail al correo que usaste para registrarte.'}
        </p>
        {me.email && (
          <p className="text-xs text-muted-foreground">
            Vamos a responder a <strong>{me.email}</strong>.
          </p>
        )}
      </div>

      <Card>
        <CardContent className="pt-6">
          <NewTicketForm defaultEmergency={defaultEmergency} />
        </CardContent>
      </Card>
    </div>
  );
}
