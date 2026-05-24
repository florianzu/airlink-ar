import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BriefcaseBusiness, HandCoins, PlusCircle, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { RequestCard } from '@/components/request-card';
import { cn } from '@/lib/utils';
import { getCurrentUser, getMyCredentials, isPilotVerified } from '@/lib/queries/profiles';
import {
  getMyRequests,
  getOpenRequests,
  getRequestsAcceptedByMe
} from '@/lib/queries/flight-requests';
import type { RequestWithProfiles } from '@/lib/queries/flight-requests';

type Tab = 'open' | 'mine' | 'accepted';

interface SearchParams {
  tab?: string;
}

function parseTab(value: string | undefined, canShowAccepted: boolean): Tab {
  if (value === 'mine') return 'mine';
  if (value === 'accepted' && canShowAccepted) return 'accepted';
  return 'open';
}

export default async function RequestsPage({ searchParams }: { searchParams: SearchParams }) {
  const me = await getCurrentUser();
  if (!me) redirect('/login');

  const isPilot = me.profile.role === 'pilot' || me.profile.role === 'both';
  const isPassenger = me.profile.role === 'passenger' || me.profile.role === 'both';

  const credentials = isPilot ? await getMyCredentials(me.profile.id) : [];
  const verifiedPilot = isPilot && isPilotVerified(credentials);
  const hasCommercial = credentials.some((c) => c.license_type === 'commercial' && c.verified);

  const tab = parseTab(searchParams.tab, isPilot);

  // Cargas paralelas: cada tab se trae solo la lista que necesita, pero también
  // pedimos los counts para mostrarlos en los labels de los tabs.
  const [openRequests, myRequests, acceptedRequests] = await Promise.all([
    getOpenRequests(),
    isPassenger ? getMyRequests(me.profile.id) : Promise.resolve([] as RequestWithProfiles[]),
    isPilot ? getRequestsAcceptedByMe(me.profile.id) : Promise.resolve([] as RequestWithProfiles[])
  ]);

  // Para el feed "abiertos" filtramos los propios — el pasajero ve los suyos en "Mis pedidos".
  const visibleOpen = openRequests.filter((r) => r.passenger_id !== me.profile.id);

  const tabs = (
    [
      { id: 'open', label: 'Abiertos', count: visibleOpen.length, show: true },
      { id: 'mine', label: 'Mis pedidos', count: myRequests.length, show: isPassenger },
      { id: 'accepted', label: 'Aceptados por mí', count: acceptedRequests.length, show: isPilot }
    ] satisfies { id: Tab; label: string; count: number; show: boolean }[]
  ).filter((t) => t.show);

  const list =
    tab === 'open' ? visibleOpen : tab === 'mine' ? myRequests : acceptedRequests;

  return (
    <div className="container space-y-6 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Pedidos de vuelo</h1>
          <p className="max-w-2xl text-muted-foreground">
            Pasajeros publican a dónde quieren ir. Los pilotos verificados pueden aceptar pedidos
            sueltos para coordinar un vuelo a medida.
          </p>
        </div>
        {isPassenger && (
          <Button asChild>
            <Link href="/requests/new">
              <PlusCircle /> Publicar pedido
            </Link>
          </Button>
        )}
      </div>

      {/* Banners contextuales */}
      {isPilot && !verifiedPilot && (
        <div className="flex gap-3 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <HandCoins className="size-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">Tu licencia está pendiente de verificación.</p>
            <p>
              Para aceptar pedidos necesitás tener tu licencia verificada.{' '}
              <Link href={credentials.length === 0 ? '/profile/credentials/new' : '/profile'} className="underline">
                {credentials.length === 0 ? 'Cargar licencia' : 'Ver mis credenciales'}
              </Link>
            </p>
          </div>
        </div>
      )}

      {isPilot && verifiedPilot && !hasCommercial && (
        <div className="flex gap-3 rounded-md border border-sky/30 bg-sky-light/30 p-4 text-sm text-sky-dark">
          <BriefcaseBusiness className="size-5 shrink-0" />
          <p>
            Tu licencia está verificada como <strong>privada</strong>. Vas a poder aceptar solo los
            pedidos que no requieran licencia comercial.
          </p>
        </div>
      )}

      {/* Tabs (server-side via search params) */}
      <div className="border-b">
        <div className="flex flex-wrap gap-1">
          {tabs.map((t) => {
            const isActive = t.id === tab;
            const href = t.id === 'open' ? '/requests' : `/requests?tab=${t.id}`;
            return (
              <Link
                key={t.id}
                href={href}
                className={cn(
                  '-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-sky text-sky-dark'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                {t.label}
                <span
                  className={cn(
                    'inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                    isActive ? 'bg-sky-light text-sky-dark' : 'bg-muted text-muted-foreground'
                  )}
                >
                  {t.count}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={
            tab === 'open'
              ? 'No hay pedidos abiertos'
              : tab === 'mine'
                ? 'Todavía no publicaste pedidos'
                : 'No aceptaste pedidos todavía'
          }
          description={
            tab === 'open'
              ? 'Cuando alguien publique un pedido, lo vas a ver acá.'
              : tab === 'mine'
                ? 'Publicá tu primer pedido y dejá que un piloto lo tome.'
                : 'Cuando aceptes un pedido, lo vas a encontrar acá para coordinar el vuelo.'
          }
          action={
            isPassenger && tab === 'mine' ? (
              <Button asChild>
                <Link href="/requests/new">
                  <PlusCircle /> Publicar pedido
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {list.length} {list.length === 1 ? 'pedido' : 'pedidos'}
          </p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {list.map((r) => (
              <RequestCard key={r.id} request={r} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
