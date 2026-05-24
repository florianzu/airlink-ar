'use client';

import { useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, MapPin, Calendar, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const FILTER_KEYS = ['q', 'origin', 'destination', 'from', 'verified'] as const;

export function FlightFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function updateParam(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value && value.length > 0) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    startTransition(() => {
      router.replace(`/?${next.toString()}`, { scroll: false });
    });
  }

  function clearAll() {
    startTransition(() => router.replace('/', { scroll: false }));
  }

  const hasFilters = FILTER_KEYS.some((k) => params.get(k));

  return (
    <div className="space-y-4 rounded-xl border bg-white p-4 shadow-sm">
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscá por origen, destino o palabras clave…"
          defaultValue={params.get('q') ?? ''}
          onChange={(e) => updateParam('q', e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Filter row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="filter-origin" className="text-xs font-medium text-muted-foreground">
            <MapPin className="mr-1 inline size-3" />
            Origen
          </Label>
          <Input
            id="filter-origin"
            placeholder="Aeroparque, AEP…"
            defaultValue={params.get('origin') ?? ''}
            onChange={(e) => updateParam('origin', e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-destination" className="text-xs font-medium text-muted-foreground">
            <MapPin className="mr-1 inline size-3" />
            Destino
          </Label>
          <Input
            id="filter-destination"
            placeholder="Bariloche, Mendoza…"
            defaultValue={params.get('destination') ?? ''}
            onChange={(e) => updateParam('destination', e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-from" className="text-xs font-medium text-muted-foreground">
            <Calendar className="mr-1 inline size-3" />
            Desde
          </Label>
          <Input
            id="filter-from"
            type="date"
            defaultValue={params.get('from') ?? ''}
            onChange={(e) => updateParam('from', e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Filtros adicionales</Label>
          <div className="flex h-10 items-center gap-2 rounded-md border bg-background px-3">
            <Checkbox
              id="filter-verified"
              checked={params.get('verified') === '1'}
              onCheckedChange={(c) => updateParam('verified', c === true ? '1' : null)}
            />
            <Label htmlFor="filter-verified" className="cursor-pointer text-sm font-normal">
              Solo pilotos verificados
            </Label>
          </div>
        </div>
      </div>

      {hasFilters && (
        <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
          <span>{pending ? 'Buscando…' : 'Mostrando vuelos filtrados'}</span>
          <Button variant="ghost" size="sm" onClick={clearAll}>
            <X className="size-3.5" />
            Limpiar filtros
          </Button>
        </div>
      )}
    </div>
  );
}
