'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { BriefcaseBusiness, CheckCircle2, HandCoins, Loader2 } from 'lucide-react';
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
import { RouteDisplay } from '@/components/route-display';
import { acceptRequest } from '@/lib/actions/request-actions';
import { formatARS, formatDateLong } from '@/lib/formatters';

interface Props {
  requestId: string;
  origin: string;
  destination: string;
  desiredDate: string;
  offeredAmount: number;
  passengerName: string;
  requiresCommercial: boolean;
  disabledReason?: string | null;
}

export function AcceptRequestButton({
  requestId,
  origin,
  destination,
  desiredDate,
  offeredAmount,
  passengerName,
  requiresCommercial,
  disabledReason
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (disabledReason) {
    return (
      <Button size="lg" className="w-full" disabled title={disabledReason}>
        {disabledReason}
      </Button>
    );
  }

  function handleAccept() {
    setError(null);
    startTransition(async () => {
      const result = await acceptRequest(requestId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !pending && setOpen(v)}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full">
          Aceptar este pedido
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-emerald-600" />
            Confirmá que aceptás
          </DialogTitle>
          <DialogDescription>
            Al aceptar, te comprometés a coordinar el vuelo con el pasajero por la app.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
          <RouteDisplay origin={origin} destination={destination} size="md" />

          <div className="grid grid-cols-2 gap-3 border-t pt-3 text-sm">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Fecha deseada</p>
              <p className="font-medium capitalize">{formatDateLong(desiredDate)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Pasajero</p>
              <p className="font-medium">{passengerName}</p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-3">
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <HandCoins className="size-4 text-emerald-600" /> Monto ofrecido
            </p>
            <p className="text-2xl font-bold tracking-tight text-emerald-700">{formatARS(offeredAmount)}</p>
          </div>
        </div>

        {requiresCommercial && (
          <div className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <BriefcaseBusiness className="size-4 shrink-0" />
            <p>
              Este pedido <strong>requiere licencia comercial</strong>. Solo podés aceptarlo si tu credencial está verificada como comercial.
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancelar
          </Button>
          <Button onClick={handleAccept} disabled={pending} className="gap-2">
            {pending ? (
              <>
                <Loader2 className="animate-spin" /> Aceptando…
              </>
            ) : (
              <>
                <CheckCircle2 /> Aceptar pedido
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
