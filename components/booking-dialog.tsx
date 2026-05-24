'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, CreditCard, Loader2, Plane, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { simulatePayment } from '@/lib/actions/booking-actions';
import { formatARS, formatDateTime } from '@/lib/formatters';
import { parseAirport } from '@/lib/airports';

interface Props {
  flightId: string;
  origin: string;
  destination: string;
  departureAt: string;
  pricePerSeat: number;
  pilotName: string;
  seatsAvailable: number;
  /** Disabled si el usuario es el piloto o ya reservó. */
  disabledReason?: string | null;
}

export function BookingDialog({
  flightId,
  origin,
  destination,
  departureAt,
  pricePerSeat,
  pilotName,
  seatsAvailable,
  disabledReason
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const o = parseAirport(origin);
  const d = parseAirport(destination);

  async function handlePay() {
    setError(null);
    setPending(true);

    // Loader artificial mientras "procesamos el pago" — UX cue para que sienta
    // que algo está pasando antes del INSERT.
    await new Promise((r) => setTimeout(r, 1500));

    const result = await simulatePayment(flightId);
    if (!result.ok) {
      setError(result.error);
      setPending(false);
      return;
    }

    // No reseteamos pending — queremos que el botón siga deshabilitado mientras navegamos.
    router.push(`/bookings/${result.bookingId}`);
  }

  if (disabledReason) {
    return (
      <Button size="lg" className="w-full" disabled title={disabledReason}>
        {disabledReason}
      </Button>
    );
  }

  if (seatsAvailable === 0) {
    return (
      <Button size="lg" className="w-full" disabled>
        Sin asientos disponibles
      </Button>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !pending && setOpen(v)}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full">
          Reservá tu asiento
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plane className="size-5 -rotate-45 text-sky" />
            Confirmá tu reserva
          </DialogTitle>
          <DialogDescription>
            Revisá los detalles antes de simular el pago. El asiento se asigna automáticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-2xl font-bold tracking-tight text-sky-dark">{o.code ?? o.name.slice(0, 3).toUpperCase()}</p>
              <p className="text-xs text-muted-foreground">{o.name}</p>
            </div>
            <Plane className="size-5 -rotate-45 text-muted-foreground" />
            <div className="text-right">
              <p className="text-2xl font-bold tracking-tight text-sky-dark">{d.code ?? d.name.slice(0, 3).toUpperCase()}</p>
              <p className="text-xs text-muted-foreground">{d.name}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t pt-3 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Salida</p>
              <p className="font-medium">{formatDateTime(departureAt)} hs</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Piloto</p>
              <p className="font-medium">{pilotName}</p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-3">
            <p className="text-sm text-muted-foreground">Precio por asiento</p>
            <p className="text-2xl font-bold tracking-tight text-sky-dark">{formatARS(pricePerSeat)}</p>
          </div>
        </div>

        <div className="flex gap-2 rounded-md border border-sky/30 bg-sky-light/30 p-3 text-xs text-sky-dark">
          <ShieldCheck className="size-4 shrink-0" />
          <p>
            Esto es un pago simulado para el MVP. En producción se integra MercadoPago y el dinero queda retenido hasta el vuelo.
          </p>
        </div>

        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancelar
          </Button>
          <Button onClick={handlePay} disabled={pending} className="gap-2">
            {pending ? (
              <>
                <Loader2 className="animate-spin" />
                Procesando pago…
              </>
            ) : (
              <>
                <CreditCard />
                Simular pago de {formatARS(pricePerSeat)}
              </>
            )}
          </Button>
        </DialogFooter>

        {pending && (
          <p className="flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
            <CheckCircle2 className="size-3" />
            Validando con la pasarela…
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
