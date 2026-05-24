import { Star, BadgeCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { initials } from '@/lib/formatters';
import { cn } from '@/lib/utils';
import type { LicenseType, Profile } from '@/lib/types/database';

interface PilotBadgeProps {
  pilot: Pick<Profile, 'full_name' | 'avatar_url' | 'rating_avg' | 'rating_count' | 'completed_flights'>;
  verified: boolean;
  licenseType: LicenseType | null;
  variant?: 'compact' | 'full';
  className?: string;
}

export function PilotBadge({ pilot, verified, licenseType, variant = 'compact', className }: PilotBadgeProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <Avatar className={variant === 'full' ? 'size-12' : 'size-9'}>
        {pilot.avatar_url && <AvatarImage src={pilot.avatar_url} alt={pilot.full_name ?? ''} />}
        <AvatarFallback>{initials(pilot.full_name)}</AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-medium">{pilot.full_name ?? 'Piloto'}</p>
          {verified && (
            <span
              className="inline-flex items-center gap-0.5 rounded-full bg-sky-light px-1.5 py-0.5 text-[10px] font-medium text-sky-dark"
              title={licenseType === 'commercial' ? 'Piloto comercial verificado' : 'Piloto verificado'}
            >
              <BadgeCheck className="size-3" strokeWidth={2.5} />
              {licenseType === 'commercial' ? 'Comercial' : 'Verificado'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {pilot.rating_avg != null && pilot.rating_count > 0 ? (
            <span className="flex items-center gap-0.5">
              <Star className="size-3 fill-amber-400 text-amber-400" />
              {pilot.rating_avg.toFixed(2)} <span className="text-muted-foreground/70">({pilot.rating_count})</span>
            </span>
          ) : (
            <span className="text-muted-foreground/70">Sin ratings</span>
          )}
          {variant === 'full' && (
            <span>{pilot.completed_flights} {pilot.completed_flights === 1 ? 'vuelo' : 'vuelos'}</span>
          )}
        </div>
      </div>
    </div>
  );
}
