'use client';

import Link from 'next/link';
import { LogOut, User as UserIcon, BadgeCheck, Star, Ticket } from 'lucide-react';
import { signOut } from '@/app/actions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { initials } from '@/lib/formatters';
import type { Profile } from '@/lib/types/database';

interface UserMenuProps {
  profile: Profile;
  email: string | null;
}

export function UserMenu({ profile, email }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 gap-2 pl-1 pr-3">
          <Avatar>
            {profile.avatar_url && <AvatarImage src={profile.avatar_url} alt={profile.full_name ?? ''} />}
            <AvatarFallback>{initials(profile.full_name)}</AvatarFallback>
          </Avatar>
          <span className="hidden text-sm font-medium sm:inline">
            {profile.full_name?.split(' ')[0] ?? 'Usuario'}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="truncate text-sm font-medium">{profile.full_name}</p>
            {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
            <div className="flex items-center gap-3 pt-1 text-xs text-muted-foreground">
              {profile.rating_avg != null && (
                <span className="flex items-center gap-1">
                  <Star className="size-3 fill-amber-400 text-amber-400" />
                  {profile.rating_avg} ({profile.rating_count})
                </span>
              )}
              <span className="flex items-center gap-1">
                <BadgeCheck className="size-3 text-sky" />
                {profile.completed_flights} vuelos
              </span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserIcon />
            Mi perfil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile/bookings">
            <Ticket />
            Mis reservas
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <form action={signOut} className="w-full">
            <button type="submit" className="flex w-full items-center gap-2">
              <LogOut />
              Cerrar sesión
            </button>
          </form>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
