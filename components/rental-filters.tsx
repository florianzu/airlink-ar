'use client';

import { useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowDownNarrowWide, MapPin, Search, X } from 'lucide-react';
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

const FILTER_KEYS = ['q', 'location', 'sort'] as const;

export function RentalFilters() {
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
      router.replace(`/rentals?${next.toString()}`, { scroll: false });
    });
  }

  function clearAll() {
    startTransition(() => router.replace('/rentals', { scroll: false }));
  }

  const hasFilters = FILTER_KEYS.some((k) => params.get(k));

  return (
    <div className="space-y-4 rounded-xl border bg-white p-4 shadow-sm">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Buscá por modelo, matrícula, ubicación…"
          defaultValue={params.get('q') ?? ''}
          onChange={(e) => updateParam('q', e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="filter-location" className="text-xs font-medium text-muted-foreground">
            <MapPin className="mr-1 inline size-3" />
            Ubicación
          </Label>
          <Input
            id="filter-location"
            placeholder="Aeroparque, Morón, San Fernando…"
            defaultValue={params.get('location') ?? ''}
            onChange={(e) => updateParam('location', e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-sort" className="text-xs font-medium text-muted-foreground">
            <ArrowDownNarrowWide className="mr-1 inline size-3" />
            Ordenar por
          </Label>
          <Select
            value={params.get('sort') ?? 'newest'}
            onValueChange={(v) => updateParam('sort', v === 'newest' ? null : v)}
          >
            <SelectTrigger id="filter-sort">
              <SelectValue placeholder="Más nuevos primero" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Más nuevos primero</SelectItem>
              <SelectItem value="price_asc">Precio: menor a mayor</SelectItem>
              <SelectItem value="price_desc">Precio: mayor a menor</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {hasFilters && (
        <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
          <span>{pending ? 'Buscando…' : 'Mostrando alquileres filtrados'}</span>
          <Button variant="ghost" size="sm" onClick={clearAll}>
            <X className="size-3.5" />
            Limpiar filtros
          </Button>
        </div>
      )}
    </div>
  );
}
