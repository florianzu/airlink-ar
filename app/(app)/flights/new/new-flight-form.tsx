'use client';

import { useMemo, useState, useTransition } from 'react';
import { AlertTriangle, Calculator, Loader2 } from 'lucide-react';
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
import { formatARS } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { Aircraft } from '@/lib/types/database';
import { createFlight } from './actions';

interface Props {
  aircraft: Aircraft[];
}

// Default mínimo: fecha = mañana 09:00 hora Argentina. Formato yyyy-MM-ddTHH:mm para datetime-local.
function tomorrow09(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d.toISOString().slice(0, 16);
}

export function NewFlightForm({ aircraft }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [aircraftId, setAircraftId] = useState<string>(aircraft[0]?.id ?? '');
  const [seatsTotal, setSeatsTotal] = useState<number>(Math.min(3, (aircraft[0]?.seats ?? 4) - 1));
  const [totalCost, setTotalCost] = useState<number>(0);
  const [estimatedHours, setEstimatedHours] = useState<number>(2);

  const selectedAircraft = useMemo(
    () => aircraft.find((a) => a.id === aircraftId) ?? aircraft[0],
    [aircraft, aircraftId]
  );

  const maxPassengerSeats = Math.max(1, (selectedAircraft?.seats ?? 1) - 1);
  const pricePerSeat = seatsTotal > 0 && totalCost > 0 ? Math.round(totalCost / seatsTotal) : 0;
  const operationalCost = (Number(selectedAircraft?.hourly_cost ?? 0)) * estimatedHours;
  const isLucrative = operationalCost > 0 && totalCost > operationalCost;
  const ratio = operationalCost > 0 ? (totalCost / operationalCost) * 100 : 0;

  function onSubmit(formData: FormData) {
    setError(null);
    // Inyectamos los valores calculados que no son inputs visibles.
    formData.set('price_per_seat', String(pricePerSeat));
    formData.set('aircraft_id', aircraftId);
    formData.set('seats_total', String(seatsTotal));
    formData.set('total_cost', String(totalCost));

    startTransition(async () => {
      const result = await createFlight(formData);
      if (result?.error) setError(result.error);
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
          <Input id="destination" name="destination" required placeholder="Mar del Plata (MDP)" />
        </div>
      </div>

      {/* Fecha + Avión */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="departure_at">Fecha y hora de salida</Label>
          <Input
            id="departure_at"
            name="departure_at"
            type="datetime-local"
            required
            min={tomorrow09()}
            defaultValue={tomorrow09()}
          />
        </div>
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
        </div>
      </div>

      {/* Asientos + Duración estimada */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="seats">Asientos disponibles</Label>
          <Input
            id="seats"
            type="number"
            min={1}
            max={maxPassengerSeats}
            required
            value={seatsTotal || ''}
            onChange={(e) => setSeatsTotal(Number(e.target.value))}
          />
          <p className="text-xs text-muted-foreground">
            Máximo {maxPassengerSeats} {maxPassengerSeats === 1 ? 'asiento' : 'asientos'} (vos sos el piloto, ocupás uno).
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="estimated_hours">Duración estimada (hs)</Label>
          <Input
            id="estimated_hours"
            type="number"
            min={0.5}
            step={0.5}
            value={estimatedHours || ''}
            onChange={(e) => setEstimatedHours(Number(e.target.value))}
          />
          <p className="text-xs text-muted-foreground">Se usa solo para validar el costo. No se guarda.</p>
        </div>
      </div>

      {/* Costo total + cómputo */}
      <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
        <div className="space-y-1.5">
          <Label htmlFor="total_cost" className="flex items-center gap-1">
            <Calculator className="size-3.5" /> Costo total del vuelo (ARS)
          </Label>
          <Input
            id="total_cost"
            type="number"
            min={0}
            step={1000}
            required
            value={totalCost || ''}
            onChange={(e) => setTotalCost(Number(e.target.value))}
            placeholder="Ej: 84000"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 border-t pt-3 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Precio por asiento</p>
            <p className="text-2xl font-bold tracking-tight text-sky-dark">{formatARS(pricePerSeat)}</p>
            <p className="text-xs text-muted-foreground">
              {totalCost > 0 && seatsTotal > 0
                ? `${formatARS(totalCost)} ÷ ${seatsTotal} ${seatsTotal === 1 ? 'asiento' : 'asientos'}`
                : 'Completá el costo y los asientos'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Costo operativo estimado</p>
            <p className={cn('text-2xl font-bold tracking-tight', isLucrative ? 'text-destructive' : 'text-foreground')}>
              {formatARS(operationalCost)}
            </p>
            <p className="text-xs text-muted-foreground">
              {selectedAircraft && formatARS(selectedAircraft.hourly_cost)} / hora × {estimatedHours} hs
            </p>
          </div>
        </div>

        {isLucrative && (
          <div className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle className="size-4 shrink-0" />
            <div>
              <p className="font-medium">
                Estás cobrando {Math.round(ratio)}% del costo operativo.
              </p>
              <p className="text-xs">
                Los pilotos privados <strong>no pueden lucrar</strong> con vuelos compartidos. Bajá el costo total o aumentá la duración estimada si el vuelo es más largo de lo que indicaste.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Notas (opcional)</Label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="Horarios, escalas, lugar de encuentro…"
        />
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
      )}

      <Button type="submit" size="lg" disabled={pending || !aircraftId || pricePerSeat === 0} className="w-full">
        {pending && <Loader2 className="animate-spin" />} Publicar vuelo
      </Button>
    </form>
  );
}
