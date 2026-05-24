import Link from 'next/link';
import { Plane } from 'lucide-react';
import { UserMenu } from './user-menu';
import { MainNav } from './main-nav';
import type { Profile } from '@/lib/types/database';

interface HeaderProps {
  profile: Profile;
  email: string | null;
}

export function Header({ profile, email }: HeaderProps) {
  const isPilot = profile.role === 'pilot' || profile.role === 'both';

  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <div className="container flex h-16 items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-2 text-sky-dark transition-opacity hover:opacity-80">
          <Plane className="size-6 -rotate-45" strokeWidth={2.5} />
          <span className="text-lg font-bold tracking-tight">AirLink</span>
        </Link>

        <MainNav isPilot={isPilot} />

        <UserMenu profile={profile} email={email} />
      </div>
    </header>
  );
}
