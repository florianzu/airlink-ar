'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { EyeOff, Loader2, Power, Trash2 } from 'lucide-react';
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
import { deleteRental, toggleRentalAvailable } from '@/lib/actions/rental-actions';

interface Props {
  rentalId: string;
  available: boolean;
}

export function OwnerActions({ rentalId, available }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pendingToggle, startToggle] = useTransition();
  const [pendingDelete, startDelete] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleToggle() {
    setError(null);
    startToggle(async () => {
      const result = await toggleRentalAvailable(rentalId, !available);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleDelete() {
    setError(null);
    startDelete(async () => {
      const result = await deleteRental(rentalId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      router.push('/profile');
    });
  }

  return (
    <div className="space-y-2">
      <Button onClick={handleToggle} variant="outline" disabled={pendingToggle} className="w-full">
        {pendingToggle ? <Loader2 className="animate-spin" /> : available ? <EyeOff /> : <Power />}
        {available ? 'Pausar publicación' : 'Reactivar publicación'}
      </Button>

      <Dialog open={open} onOpenChange={(v) => !pendingDelete && setOpen(v)}>
        <DialogTrigger asChild>
          <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive">
            <Trash2 /> Eliminar publicación
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar este alquiler?</DialogTitle>
            <DialogDescription>
              La publicación se borra de forma permanente. Si solo querés ocultarla, usá &quot;Pausar&quot;.
            </DialogDescription>
          </DialogHeader>

          {error && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={pendingDelete}>
              Volver
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={pendingDelete} className="gap-2">
              {pendingDelete ? (
                <>
                  <Loader2 className="animate-spin" /> Eliminando…
                </>
              ) : (
                <>
                  <Trash2 /> Sí, eliminar
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {error && !open && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
          {error}
        </div>
      )}
    </div>
  );
}
