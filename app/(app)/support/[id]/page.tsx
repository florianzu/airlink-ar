import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CalendarClock, Hash, LifeBuoy, Mail, Siren } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatTicketNumber, getTicketById } from '@/lib/queries/support';
import { createClient } from '@/lib/supabase/server';
import { formatDateTime, formatRelative } from '@/lib/formatters';
import type { TicketStatus } from '@/lib/types/database';

const TICKET_STATUS_LABEL: Record<
  TicketStatus,
  { label: string; variant: 'info' | 'warning' | 'success' | 'muted' }
> = {
  open: { label: 'Abierto', variant: 'info' },
  in_progress: { label: 'En proceso', variant: 'warning' },
  resolved: { label: 'Resuelto', variant: 'success' },
  closed: { label: 'Cerrado', variant: 'muted' }
};

export default async function TicketDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const ticket = await getTicketById(params.id);
  // La RLS solo deja ver los propios. Defensa por las dudas.
  if (!ticket || ticket.user_id !== user.id) notFound();

  const status = TICKET_STATUS_LABEL[ticket.status];

  return (
    <div className="container max-w-3xl space-y-6 py-8">
      <Link
        href="/support"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Volver al centro de ayuda
      </Link>

      <Card>
        <CardHeader className="space-y-4 border-b">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="flex items-center gap-1 font-mono text-xs uppercase tracking-wide text-muted-foreground">
                <Hash className="size-3" /> {formatTicketNumber(ticket.id)}
              </p>
              <CardTitle className="text-xl">{ticket.subject}</CardTitle>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              {ticket.is_emergency && (
                <Badge variant="destructive" className="text-xs">
                  <Siren className="size-3" /> Emergencia
                </Badge>
              )}
              <Badge variant={status.variant} className="text-xs">
                {status.label}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                <CalendarClock className="size-3" /> Abierto
              </p>
              <p className="font-medium">{formatDateTime(ticket.created_at)} hs</p>
              <p className="text-xs text-muted-foreground">{formatRelative(ticket.created_at)}</p>
            </div>
            {ticket.email && (
              <div className="space-y-0.5">
                <p className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                  <Mail className="size-3" /> Te respondemos a
                </p>
                <p className="font-medium">{ticket.email}</p>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-2 pt-6">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Tu mensaje</p>
          <p className="whitespace-pre-line rounded-md border bg-muted/30 p-4 text-sm">
            {ticket.message}
          </p>
        </CardContent>
      </Card>

      <Card className="border-sky/30 bg-sky-light/30">
        <CardContent className="flex gap-3 pt-6 text-sm text-sky-dark">
          <LifeBuoy className="size-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">
              {ticket.is_emergency
                ? 'Recibimos tu reporte. Estamos asignándolo a la fila prioritaria.'
                : 'Recibimos tu ticket. Te respondemos por mail cuanto antes.'}
            </p>
            <p className="text-xs text-sky-dark/80">
              Mientras tanto, podés seguir revisando otras consultas frecuentes en el centro de ayuda.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
