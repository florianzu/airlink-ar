'use client';

import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createAircraft } from './actions';

export function NewAircraftForm() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await createAircraft(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form action={onSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="model">Modelo</Label>
        <Input id="model" name="model" required placeholder="Cessna 172, Piper PA-28…" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="registration">Matrícula</Label>
          <Input id="registration" name="registration" required placeholder="LV-XXX" className="uppercase" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="seats">Asientos totales</Label>
          <Input
            id="seats"
            name="seats"
            type="number"
            min={1}
            max={20}
            required
            defaultValue={4}
            placeholder="4"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="hourly_cost">Costo operativo por hora (ARS)</Label>
          <Input
            id="hourly_cost"
            name="hourly_cost"
            type="number"
            min={0}
            step={1000}
            required
            placeholder="95000"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="base_airport">Base</Label>
          <Input id="base_airport" name="base_airport" required placeholder="Aeroparque (AEP)" />
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
      )}

      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending && <Loader2 className="animate-spin" />} Agregar avión
      </Button>
    </form>
  );
}
