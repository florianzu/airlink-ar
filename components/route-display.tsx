import { Plane } from 'lucide-react';
import { parseAirport } from '@/lib/airports';
import { cn } from '@/lib/utils';

interface RouteDisplayProps {
  origin: string;
  destination: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function RouteDisplay({ origin, destination, size = 'md', className }: RouteDisplayProps) {
  const o = parseAirport(origin);
  const d = parseAirport(destination);

  const sizes = {
    sm: { code: 'text-base', name: 'text-[10px]', icon: 'size-3' },
    md: { code: 'text-xl', name: 'text-xs', icon: 'size-4' },
    lg: { code: 'text-3xl', name: 'text-sm', icon: 'size-5' }
  }[size];

  return (
    <div className={cn('flex items-start gap-3', className)}>
      <div className="min-w-0 flex-1">
        <p className={cn('font-bold tracking-tight text-sky-dark', sizes.code)}>
          {o.code ?? o.name.slice(0, 3).toUpperCase()}
        </p>
        <p className={cn('truncate text-muted-foreground', sizes.name)}>{o.name}</p>
      </div>

      <div className="flex h-full flex-col items-center justify-center pt-1.5">
        <Plane className={cn('-rotate-45 text-sky', sizes.icon)} strokeWidth={2.5} />
      </div>

      <div className="min-w-0 flex-1 text-right">
        <p className={cn('font-bold tracking-tight text-sky-dark', sizes.code)}>
          {d.code ?? d.name.slice(0, 3).toUpperCase()}
        </p>
        <p className={cn('truncate text-muted-foreground', sizes.name)}>{d.name}</p>
      </div>
    </div>
  );
}
