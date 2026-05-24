'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

interface MainNavProps {
  isPilot: boolean;
}

export function MainNav({ isPilot }: MainNavProps) {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Inicio', show: true },
    { href: '/flights/new', label: 'Publicá tu vuelo', show: isPilot },
    { href: '/requests', label: 'Pedidos', show: true },
    { href: '/rentals', label: 'Alquilar avión', show: true },
    { href: '/support', label: 'Ayuda', show: true }
  ].filter((l) => l.show);

  return (
    <nav className="hidden flex-1 items-center gap-1 md:flex">
      {links.map((link) => {
        const isActive =
          link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              'rounded-md px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-sky-light text-sky-dark'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
