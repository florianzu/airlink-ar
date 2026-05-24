'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Star } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { submitRating } from '@/lib/actions/rating-actions';
import { initials } from '@/lib/formatters';
import { cn } from '@/lib/utils';

interface Props {
  bookingId: string;
  counterpartName: string;
  counterpartAvatarUrl?: string | null;
  counterpartRole: 'piloto' | 'pasajero';
}

const STAR_DESCRIPTIONS = [
  '',
  'Muy malo',
  'Regular',
  'Aceptable',
  'Muy bueno',
  'Excelente'
] as const;

export function RatingForm({
  bookingId,
  counterpartName,
  counterpartAvatarUrl,
  counterpartRole
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [stars, setStars] = useState<number>(0);
  const [hover, setHover] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  function onSubmit(formData: FormData) {
    setError(null);
    if (stars < 1) {
      setError('Elegí cuántas estrellas le ponés.');
      return;
    }
    formData.set('booking_id', bookingId);
    formData.set('stars', String(stars));
    formData.set('comment', comment);

    startTransition(async () => {
      const result = await submitRating(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  const display = hover || stars;

  return (
    <form action={onSubmit} className="space-y-4">
      <div className="flex items-center gap-3 border-b pb-3">
        <Avatar className="size-10">
          {counterpartAvatarUrl && <AvatarImage src={counterpartAvatarUrl} alt={counterpartName} />}
          <AvatarFallback>{initials(counterpartName)}</AvatarFallback>
        </Avatar>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Calificá al {counterpartRole}
          </p>
          <p className="font-medium">{counterpartName}</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Tu puntaje</Label>
        <div
          className="flex items-center gap-1"
          onMouseLeave={() => setHover(0)}
          role="radiogroup"
          aria-label="Cantidad de estrellas"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={stars === n}
              aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
              onMouseEnter={() => setHover(n)}
              onFocus={() => setHover(n)}
              onClick={() => setStars(n)}
              className="rounded-md p-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              disabled={pending}
            >
              <Star
                className={cn(
                  'size-7 transition-all',
                  n <= display ? 'fill-amber-400 text-amber-400' : 'fill-muted text-muted-foreground/40'
                )}
                strokeWidth={1.5}
              />
            </button>
          ))}
          <span className="ml-3 text-sm text-muted-foreground">
            {display > 0 ? STAR_DESCRIPTIONS[display] : 'Sin elegir'}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="comment">Comentario (opcional)</Label>
        <textarea
          id="comment"
          rows={3}
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          placeholder={
            counterpartRole === 'piloto'
              ? 'Puntualidad, comunicación, manejo del avión…'
              : 'Puntualidad, trato, equipaje declarado…'
          }
          disabled={pending}
        />
        <p className="text-xs text-muted-foreground">{comment.length}/500</p>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Button type="submit" disabled={pending || stars < 1} className="w-full">
        {pending && <Loader2 className="animate-spin" />}
        Enviar calificación
      </Button>
    </form>
  );
}
