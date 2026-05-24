'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, UserX } from 'lucide-react';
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
import { markBookingFlown, markBookingNoShow } from '@/lib/actions/booking-actions';

type Variant = 'inline' | 'block';

interface Props {
  bookingId: string;
  passengerName: string;
  /** inline: dos botones small, side-by-side (para grilla). block: stack ancho. */
  variant?: Variant;
}

export function PilotBookingActions({ bookingId, passengerName, variant = 'inline' }: Props) {
  const router = useRouter();
  const [flowOpen, setFlowOpen] = useState(false);
  const [noShowOpen, setNoShowOpen] = useState(false);
  const [pendingFlown, startFlown] = useTransition();
  const [pendingNoShow, startNoShow] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleFlown() {
    setError(null);
    startFlown(async () => {
      const result = await markBookingFlown(bookingId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setFlowOpen(false);
      router.refresh();
    });
  }

  function handleNoShow() {
    setError(null);
    startNoShow(async () => {
      const result = await markBookingNoShow(bookingId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNoShowOpen(false);
      router.refresh();
    });
  }

  const buttonSize = variant === 'inline' ? 'sm' : 'default';
  const containerClasses = variant === 'inline' ? 'grid grid-cols-2 gap-1.5' : 'space-y-2';

  return (
    <div className={containerClasses}>
      <Dialog open={flowOpen} onOpenChange={(v) => !pendingFlown && setFlowOpen(v)}>
        <DialogTrigger asChild>
          <Button size={buttonSize} variant="outline">
            <CheckCircle2 className="text-emerald-600" /> Volado
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar vuelo realizado</DialogTitle>
            <DialogDescription>
              Marcá la reserva de <strong>{passengerName}</strong> como volada. Esto bumpa su contador de
              vuelos completados y habilita las calificaciones bidireccionales.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setFlowOpen(false)} disabled={pendingFlown}>
              Cancelar
            </Button>
            <Button onClick={handleFlown} disabled={pendingFlown} className="gap-2">
              {pendingFlown ? (
                <>
                  <Loader2 className="animate-spin" /> Marcando…
                </>
              ) : (
                <>
                  <CheckCircle2 /> Sí, voló
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={noShowOpen} onOpenChange={(v) => !pendingNoShow && setNoShowOpen(v)}>
        <DialogTrigger asChild>
          <Button size={buttonSize} variant="outline">
            <UserX className="text-destructive" /> No-show
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reportar no-show</DialogTitle>
            <DialogDescription>
              Esto marca a <strong>{passengerName}</strong> como ausente. Va a quedar registrado en su
              historial y puede afectar su capacidad de reservar próximamente.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setNoShowOpen(false)} disabled={pendingNoShow}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleNoShow} disabled={pendingNoShow} className="gap-2">
              {pendingNoShow ? (
                <>
                  <Loader2 className="animate-spin" /> Reportando…
                </>
              ) : (
                <>
                  <UserX /> Reportar no-show
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
