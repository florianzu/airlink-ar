'use client';

import { useState, useTransition } from 'react';
import { Loader2, Siren } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createTicket } from '@/lib/actions/support-actions';

interface Props {
  defaultEmergency?: boolean;
}

export function NewTicketForm({ defaultEmergency = false }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [isEmergency, setIsEmergency] = useState(defaultEmergency);
  const [message, setMessage] = useState('');

  function onSubmit(formData: FormData) {
    setError(null);
    formData.set('is_emergency', isEmergency ? 'on' : 'off');

    startTransition(async () => {
      const result = await createTicket(formData);
      if (result && 'error' in result) setError(result.error);
    });
  }

  return (
    <form action={onSubmit} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="subject">Asunto</Label>
        <Input
          id="subject"
          name="subject"
          required
          minLength={4}
          maxLength={120}
          placeholder={
            isEmergency
              ? 'Ej: Aterrizaje no programado en LV-XXX'
              : 'Ej: No me llegó el comprobante de mi reserva'
          }
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="message">Mensaje</Label>
        <textarea
          id="message"
          name="message"
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          placeholder={
            isEmergency
              ? 'Posición aproximada, naturaleza de la emergencia, cantidad de personas a bordo, contacto telefónico…'
              : 'Contanos qué pasó. Si es por una reserva o vuelo específico, incluí el número.'
          }
        />
        <p className="text-xs text-muted-foreground">{message.length}/2000</p>
      </div>

      <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="is_emergency"
            checked={isEmergency}
            onCheckedChange={(v) => setIsEmergency(v === true)}
          />
          <div className="flex-1 space-y-1">
            <Label htmlFor="is_emergency" className="flex cursor-pointer items-center gap-1.5">
              <Siren className="size-4 text-destructive" />
              Marcar como emergencia
            </Label>
            <p className="text-xs text-muted-foreground">
              Los tickets de emergencia van a la fila prioritaria. Usalo solo si hay un riesgo en
              curso para vos, otra persona o la aeronave.
            </p>
          </div>
        </div>
      </div>

      {isEmergency && (
        <div className="flex gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          <Siren className="size-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">Si hay riesgo de vida, primero llamá al 911.</p>
            <p className="text-xs text-destructive/80">
              Después usá este formulario para que tu reporte quede registrado en AirLink.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className="w-full"
        variant={isEmergency ? 'destructive' : 'default'}
      >
        {pending && <Loader2 className="animate-spin" />}
        {isEmergency ? 'Enviar reporte de emergencia' : 'Enviar ticket'}
      </Button>
    </form>
  );
}
