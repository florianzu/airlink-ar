'use client';

import { useState, useTransition } from 'react';
import { BriefcaseBusiness, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createRequest } from '@/lib/actions/request-actions';
import { formatARS } from '@/lib/formatters';

// Default mínimo: fecha = mañana (yyyy-mm-dd, hora Argentina).
function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function NewRequestForm() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [requiresCommercial, setRequiresCommercial] = useState(true);
  const [offered, setOffered] = useState<number>(0);

  function onSubmit(formData: FormData) {
    setError(null);
    formData.set('requires_commercial', requiresCommercial ? 'on' : 'off');

    startTransition(async () => {
      const result = await createRequest(formData);
      if (result && 'error' in result) setError(result.error);
    });
  }

  return (
    <form action={onSubmit} className="space-y-6">
      {/* Ruta */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="origin">Origen</Label>
          <Input id="origin" name="origin" required placeholder="Aeroparque (AEP)" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="destination">Destino</Label>
          <Input
            id="destination"
            name="destination"
            required
            placeholder="San Martín de los Andes (CPC)"
          />
        </div>
      </div>

      {/* Fecha + Monto */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="desired_date">Fecha deseada</Label>
          <Input
            id="desired_date"
            name="desired_date"
            type="date"
            required
            min={tomorrow()}
            defaultValue={tomorrow()}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="offered_amount">Monto ofrecido (ARS)</Label>
          <Input
            id="offered_amount"
            name="offered_amount"
            type="number"
            min={0}
            step={1000}
            required
            value={offered || ''}
            onChange={(e) => setOffered(Number(e.target.value))}
            placeholder="Ej: 240000"
          />
          <p className="text-xs text-muted-foreground">
            {offered > 0 ? `Vas a ofrecer ${formatARS(offered)}.` : 'Es el total que estás dispuesto a pagar.'}
          </p>
        </div>
      </div>

      {/* Notas */}
      <div className="space-y-1.5">
        <Label htmlFor="notes">Notas (opcional)</Label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          maxLength={500}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="Horario aproximado, cantidad de pasajeros, equipaje, flexibilidad…"
        />
      </div>

      {/* Requiere comercial */}
      <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="requires_commercial"
            checked={requiresCommercial}
            onCheckedChange={(v) => setRequiresCommercial(v === true)}
          />
          <div className="flex-1 space-y-1">
            <Label htmlFor="requires_commercial" className="flex cursor-pointer items-center gap-1.5">
              <BriefcaseBusiness className="size-4 text-amber-600" />
              Requiere piloto con licencia comercial
            </Label>
            <p className="text-xs text-muted-foreground">
              Recomendado cuando ofrecés un monto que excede compartir gastos. Solo pilotos con licencia
              comercial verificada van a poder aceptar el pedido.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Button type="submit" size="lg" disabled={pending || offered <= 0} className="w-full">
        {pending && <Loader2 className="animate-spin" />} Publicar pedido
      </Button>
    </form>
  );
}
