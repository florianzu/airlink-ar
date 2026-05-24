import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Header } from '@/components/header';

// Layout para todas las rutas autenticadas que requieren onboarding completo.
// Si el perfil no terminó el onboarding (onboarded_at IS NULL), redirige a /onboarding.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  // El middleware ya redirige a /login si no hay user, pero por las dudas.
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    // El trigger handle_new_user() debería haberlo creado. Si no existe, es un estado raro.
    redirect('/login?error=profile_missing');
  }

  if (!profile.onboarded_at) {
    redirect('/onboarding');
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header profile={profile} email={user.email ?? null} />
      <main className="flex-1">{children}</main>
    </div>
  );
}
