'use client';

import { useMemo, useState, useTransition } from 'react';
import { CalendarDays, Clock, Loader2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { createRental } from '@/lib/actions/rental-actions';
import { formatARS } from '@/lib/formatters';
import type { Aircraft } from '@/lib/types/database';

interface Props {
  aircraft: Aircraft[];
}

export function NewRentalForm({ aircraft }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [aircraftId, setAircraftId] = useState<string>(aircraft[0]?.id ?? '');
  const [hourly, setHourly] = useState<number | ''>('');
  const [daily, setDaily] = useState<number | ''>('');

  const selected = useMemo(
    () => aircraft.find((a) => a.id === aircraftId) ?? aircraft[0],
    [aircraft, aircraftId]
  );

  const hasPrice = hourly !== '' || daily !== '';

  function onSubmit(formData: FormData) {
    setError(null);
    formData.set('aircraft_id', aircraftId);
    formData.set('hourly_price', hourly === '' ? '' : String(hourly));
    formData.set('daily_price', daily === '' ? '' : String(daily));

    startTransition(async () => {
      const result = await createRental(formData);
      if (result && 'error' in result) setError(result.error);
    });
  }

  return (
    <form action={onSubmit} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="aircraft_id">Avión</Label>
        <Select value={aircraftId} onValueChange={setAircraftId}>
          <SelectTrigger id="aircraft_id">
            <SelectValue placeholder="Elegí un avión" />
          </SelectTrigger>
          <SelectContent>
            {aircraft.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.model} · {a.registration} · {a.seats} asientos
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selected && (
          <p className="text-xs text-muted-foreground">
            Base actual: {selected.base_airport} · Costo operativo del dueño:{' '}
            {formatARS(selected.hourly_cost)} / hora.
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="location" className="flex items-center gap-1">
          <MapPin className="size-3.5" /> Ubicación del avión
        </Label>
        <Input
          id="location"
          name="location"
          required
          defaultValue={selected?.base_airport ?? ''}
          placeholder="Aeródromo de Morón"
        />
        <p className="text-xs text-muted-foreground">
          Dónde tiene que retirarlo quien lo alquile. Si es distinto a la base, indicalo acá.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="hourly_price" className="flex items-center gap-1">
            <Clock className="size-3.5" /> Precio por hora (ARS)
          </Label>
          <Input
            id="hourly_price"
            type="number"
            min={0}
            step={1000}
            value={hourly}
            onChange={(e) => setHourly(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder="Ej: 95000"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="daily_price" className="flex items-center gap-1">
            <CalendarDays className="size-3.5" /> Precio por día (ARS)
          </Label>
          <Input
            id="daily_price"
            type="number"
            min={0}
            step={1000}
            value={daily}
            onChange={(e) => setDaily(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder="Ej: 580000"
          />
        </div>
      </div>
      <p className="-mt-3 text-xs text-muted-foreground">
        Cargá al menos uno de los dos. Dejá vacío el que no aplique.
      </p>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Notas (opcional)</Label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          maxLength={500}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="Disponibilidad, seguro, requisitos del piloto que alquile…"
        />
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Button type="submit" size="lg" disabled={pending || !aircraftId || !hasPrice} className="w-full">
        {pending && <Loader2 className="animate-spin" />} Publicar alquiler
      </Button>
    </form>
  );
}
