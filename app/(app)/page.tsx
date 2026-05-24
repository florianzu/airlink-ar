import { SearchX } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { FlightCard } from '@/components/flight-card';
import { FlightFilters } from '@/components/flight-filters';
import { PendingRatingsBanner } from '@/components/pending-ratings-banner';
import { getFlights, type FlightFilters as Filters } from '@/lib/queries/flights';

interface SearchParams {
  q?: string;
  origin?: string;
  destination?: string;
  from?: string;
  verified?: string;
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const filters: Filters = {
    search: searchParams.q,
    origin: searchParams.origin,
    destination: searchParams.destination,
    fromDate: searchParams.from,
    onlyVerified: searchParams.verified === '1'
  };

  const flights = await getFlights(filters);

  return (
    <div className="container space-y-8 py-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Buscá tu próximo vuelo</h1>
        <p className="text-muted-foreground">
          Vuelos compartidos publicados por pilotos verificados. Sin lucro: el costo se divide
          entre los pasajeros.
        </p>
      </div>

      <PendingRatingsBanner />

      <FlightFilters />

      {flights.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No encontramos vuelos"
          description="Probá quitar algún filtro o ampliá la fecha de búsqueda. Si sos piloto, podés ser el primero en publicar un vuelo."
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {flights.length} {flights.length === 1 ? 'vuelo disponible' : 'vuelos disponibles'}
          </p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {flights.map((flight) => (
              <FlightCard key={flight.id} flight={flight} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
