import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  AlertTriangle,
  ChevronDown,
  CircleHelp,
  LifeBuoy,
  Mail,
  MessageCirclePlus,
  Siren
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/empty-state';
import { formatTicketNumber, getMyTickets } from '@/lib/queries/support';
import { getCurrentUser } from '@/lib/queries/profiles';
import { formatRelative } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { TicketStatus } from '@/lib/types/database';

const FAQ: { q: string; a: string }[] = [
  {
    q: '¿Cómo funciona AirLink?',
    a: 'AirLink es un marketplace para vuelos compartidos entre pilotos privados y pasajeros. Los pilotos publican un vuelo con asientos disponibles y precio por asiento; los pasajeros reservan y pagan dentro de la app. El costo total se divide entre los asientos — los pilotos privados no pueden lucrar.'
  },
  {
    q: '¿Qué pasa si soy piloto privado y quiero cobrar más que el costo operativo?',
    a: 'No podés. La normativa argentina prohíbe a pilotos privados lucrar con vuelos compartidos. El formulario de publicación te avisa cuando el monto total supera el costo operativo declarado del avión. Si querés cobrar por encima de ese límite, necesitás licencia comercial verificada y el pasajero tiene que publicar un “pedido” marcado como requires_commercial=true.'
  },
  {
    q: '¿Quién puede aceptar un pedido comercial?',
    a: 'Solo pilotos con licencia comercial verificada por nuestro equipo. La regla se aplica a nivel base de datos (RLS) — aunque la UI te lo ofrezca por error, el insert va a fallar si no tenés la licencia correcta. La verificación la hace el equipo de AirLink revisando la documentación que cargás en tu perfil.'
  },
  {
    q: '¿Cuándo y cómo califico al piloto o al pasajero?',
    a: 'Una vez que el piloto cierra la reserva como "volada" (después de que el vuelo efectivamente salió), las dos partes pueden calificarse con estrellas y un comentario opcional. Mientras tengas calificaciones pendientes vas a ver un recordatorio en la portada — el sistema de ratings es lo que mantiene la calidad de la comunidad.'
  },
  {
    q: '¿Qué hago si el pasajero no se presenta?',
    a: 'En el detalle de la reserva (cuando el vuelo ya partió) tenés el botón "Reportar no-show". Eso marca a la persona como ausente en su historial. Si creés que es un error, contactá soporte para disputar la decisión.'
  },
  {
    q: '¿Por qué no veo precios en algunas publicaciones de alquiler?',
    a: 'Los dueños pueden cargar precio por hora, por día, o ambos. Si uno está vacío, ese formato no aplica para ese avión. La coordinación final (entrega, seguro, condiciones del piloto que alquila) la hacen directamente con el dueño — AirLink no media en los acuerdos de alquiler.'
  },
  {
    q: 'Sigo con dudas o necesito ayuda con un caso puntual',
    a: 'Abrí un ticket desde el botón de abajo. Te respondemos por mail al que usaste para registrarte. Si es una emergencia en vuelo, marcá el casillero de "Emergencia" y vas a la fila prioritaria.'
  }
];

const TICKET_STATUS_LABEL: Record<
  TicketStatus,
  { label: string; variant: 'info' | 'warning' | 'success' | 'muted' }
> = {
  open: { label: 'Abierto', variant: 'info' },
  in_progress: { label: 'En proceso', variant: 'warning' },
  resolved: { label: 'Resuelto', variant: 'success' },
  closed: { label: 'Cerrado', variant: 'muted' }
};

export default async function SupportPage() {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  const tickets = await getMyTickets(me.profile.id);

  return (
    <div className="container max-w-5xl space-y-8 py-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Centro de ayuda</h1>
        <p className="max-w-2xl text-muted-foreground">
          Encontrá respuestas a las preguntas más frecuentes o abrí un ticket si necesitás ayuda con un
          caso puntual. Si hay una emergencia en curso, usá el botón de emergencia para que tu reporte
          vaya a la fila prioritaria.
        </p>
      </div>

      {/* CTAs grandes: contacto + emergencia */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-sky-dark">
              <LifeBuoy className="size-5" />
              <CardTitle className="text-base">Contactá soporte</CardTitle>
            </div>
            <CardDescription>
              Consultas generales, problemas con una reserva, ayuda con tu perfil o verificación.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link href="/support/new">
                <MessageCirclePlus />
                Abrir ticket
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-destructive/30 bg-destructive/5">
          <CardHeader>
            <div className="flex items-center gap-2 text-destructive">
              <Siren className="size-5" />
              <CardTitle className="text-base text-destructive">Emergencia en vuelo</CardTitle>
            </div>
            <CardDescription className="text-destructive/80">
              Atendemos primero los reportes marcados como emergencia. Si hay riesgo de vida, llamá
              <strong> al 911</strong> antes de usar la app.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="destructive" className="w-full">
              <Link href="/support/new?emergency=1">
                <Siren />
                Reportar emergencia
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* FAQ */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CircleHelp className="size-5 text-sky-dark" />
            <CardTitle>Preguntas frecuentes</CardTitle>
          </div>
          <CardDescription>Las respuestas cubren las reglas centrales de la plataforma.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          {FAQ.map((item) => (
            <details key={item.q} className="group py-3 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
                <span>{item.q}</span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </CardContent>
      </Card>

      {/* Tickets propios */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div className="space-y-1">
            <CardTitle className="text-base">Mis tickets</CardTitle>
            <CardDescription>
              {tickets.length === 0
                ? 'Cuando abras un ticket de soporte va a aparecer acá.'
                : `${tickets.length} ${tickets.length === 1 ? 'ticket abierto' : 'tickets'} en total.`}
            </CardDescription>
          </div>
          {me.email && (
            <p className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
              <Mail className="size-3" /> Respondemos a {me.email}
            </p>
          )}
        </CardHeader>
        <CardContent>
          {tickets.length === 0 ? (
            <EmptyState
              icon={LifeBuoy}
              title="Sin tickets todavía"
              description="Si tenés una consulta, abrí uno desde el botón de arriba."
            />
          ) : (
            <ul className="divide-y">
              {tickets.map((t) => {
                const status = TICKET_STATUS_LABEL[t.status];
                return (
                  <li key={t.id}>
                    <Link
                      href={`/support/${t.id}`}
                      className={cn(
                        'flex items-center justify-between gap-3 py-3 transition-colors hover:bg-muted/30'
                      )}
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="flex items-center gap-2">
                          {t.is_emergency && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-destructive"
                              title="Marcado como emergencia"
                            >
                              <AlertTriangle className="size-3" /> Emergencia
                            </span>
                          )}
                          <span className="truncate text-sm font-medium">{t.subject}</span>
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {formatTicketNumber(t.id)} · {formatRelative(t.created_at)}
                        </p>
                      </div>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
