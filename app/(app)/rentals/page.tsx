import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PlaneTakeoff, PlusCircle, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { RentalCard } from '@/components/rental-card';
import { RentalFilters } from '@/components/rental-filters';
import {
  getAvailableRentals,
  type RentalFilters as Filters
} from '@/lib/queries/rentals';
import { getCurrentUser, getMyAircraft } from '@/lib/queries/profiles';

interface SearchParams {
  q?: string;
  location?: string;
  sort?: string;
}

function parseSort(value: string | undefined): Filters['sort'] {
  if (value === 'price_asc' || value === 'price_desc' || value === 'newest') return value;
  return undefined;
}

export default async function RentalsPage({ searchParams }: { searchParams: SearchParams }) {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  const filters: Filters = {
    search: searchParams.q,
    location: searchParams.location,
    sort: parseSort(searchParams.sort)
  };

  const rentals = await getAvailableRentals(filters);

  const isPilot = me.profile.role === 'pilot' || me.profile.role === 'both';
  const aircraftCount = isPilot ? (await getMyAircraft(me.profile.id)).length : 0;

  return (
    <div className="container space-y-6 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Alquiler de aeronaves</h1>
          <p className="max-w-2xl text-muted-foreground">
            Aviones disponibles para alquilar por hora o por día entre pilotos. Coordiná directamente
            con el dueño una vez que encuentres el avión que buscás.
          </p>
        </div>
        {isPilot && (
          <Button asChild>
            <Link href="/rentals/new">
              <PlusCircle /> Publicar mi avión
            </Link>
          </Button>
        )}
      </div>

      {isPilot && aircraftCount === 0 && (
        <div className="flex gap-3 rounded-md border border-sky/30 bg-sky-light/30 p-4 text-sm text-sky-dark">
          <PlaneTakeoff className="size-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">Querés ofrecer tu avión en alquiler?</p>
            <p>
              Primero cargá tu avión en el perfil.{' '}
              <Link href="/profile/aircraft/new" className="underline">
                Agregar avión
              </Link>
            </p>
          </div>
        </div>
      )}

      <RentalFilters />

      {rentals.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No encontramos alquileres"
          description="Probá quitar algún filtro o cambiá la ubicación. Si tenés un avión, podés ser el primero en publicarlo."
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {rentals.length} {rentals.length === 1 ? 'avión disponible' : 'aviones disponibles'}
          </p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rentals.map((r) => (
              <RentalCard key={r.id} rental={r} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
