import { redirect } from 'next/navigation';
import { Plane } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { OnboardingForm } from './onboarding-form';

export default async function OnboardingPage() {
  const supabase = createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) redirect('/login?error=profile_missing');

  // Si ya completó el onboarding, no tiene sentido mostrar el form de nuevo.
  if (profile.onboarded_at) redirect('/');

  return (
    <div className="min-h-dvh bg-gradient-to-br from-sky-light via-white to-sky-light">
      <div className="container flex min-h-dvh flex-col items-center justify-center py-12">
        <div className="w-full max-w-lg space-y-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-3 text-sky-dark">
              <Plane className="size-8 -rotate-45" strokeWidth={2.5} />
              <span className="text-3xl font-bold tracking-tight">AirLink</span>
            </div>
            <p className="mt-3 text-muted-foreground">Bienvenido. Necesitamos algunos datos antes de empezar.</p>
          </div>

          <OnboardingForm
            initialFullName={profile.full_name ?? user.user_metadata?.full_name ?? ''}
          />
        </div>
      </div>
    </div>
  );
}
