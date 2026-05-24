'use client';

import { useState, useTransition } from 'react';
import { Loader2, User, Plane, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/lib/types/database';
import { completeOnboarding } from './actions';

interface Props {
  initialFullName: string;
}

const ROLES: { value: UserRole; label: string; description: string; icon: typeof User }[] = [
  {
    value: 'passenger',
    label: 'Pasajero',
    description: 'Quiero buscar y reservar vuelos.',
    icon: User
  },
  {
    value: 'pilot',
    label: 'Piloto',
    description: 'Tengo licencia y quiero publicar vuelos compartidos.',
    icon: Plane
  },
  {
    value: 'both',
    label: 'Ambos',
    description: 'Soy piloto y también viajo como pasajero.',
    icon: Users
  }
];

export function OnboardingForm({ initialFullName }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<UserRole | ''>('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  function onSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await completeOnboarding(formData);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  const canSubmit = role !== '' && acceptedTerms && !pending;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contanos sobre vos</CardTitle>
        <CardDescription>Vas a poder cambiar estos datos después desde tu perfil.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={onSubmit} className="space-y-6">
          {/* Rol */}
          <div className="space-y-2">
            <Label>¿Cómo vas a usar AirLink?</Label>
            <RadioGroup name="role" value={role} onValueChange={(v) => setRole(v as UserRole)} className="gap-3">
              {ROLES.map((r) => {
                const Icon = r.icon;
                const selected = role === r.value;
                return (
                  <Label
                    key={r.value}
                    htmlFor={`role-${r.value}`}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors',
                      selected ? 'border-sky bg-sky-light/40' : 'border-input hover:bg-accent'
                    )}
                  >
                    <RadioGroupItem value={r.value} id={`role-${r.value}`} className="mt-0.5" />
                    <Icon
                      className={cn('size-5', selected ? 'text-sky-dark' : 'text-muted-foreground')}
                    />
                    <div className="flex-1 space-y-1">
                      <div className="font-medium">{r.label}</div>
                      <p className="text-xs text-muted-foreground">{r.description}</p>
                    </div>
                  </Label>
                );
              })}
            </RadioGroup>
          </div>

          {/* Datos básicos */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="full_name">Nombre completo</Label>
              <Input
                id="full_name"
                name="full_name"
                required
                minLength={2}
                defaultValue={initialFullName}
                placeholder="Carlos Alpha"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="dni">DNI</Label>
                <Input id="dni" name="dni" required inputMode="numeric" pattern="[0-9]{7,8}" placeholder="20111222" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Teléfono</Label>
                <Input id="phone" name="phone" required type="tel" placeholder="+54 11 5555-1234" />
              </div>
            </div>
          </div>

          {/* T&C */}
          <div className="rounded-md border bg-muted/30 p-3">
            <div className="flex items-start gap-3">
              <Checkbox
                id="terms"
                name="terms"
                checked={acceptedTerms}
                onCheckedChange={(c) => setAcceptedTerms(c === true)}
                className="mt-0.5"
              />
              <Label htmlFor="terms" className="cursor-pointer text-sm font-normal leading-snug">
                Acepto los Términos y Condiciones de AirLink. Entiendo que{' '}
                <strong>no puedo cerrar acuerdos por fuera de la app</strong> y que los pilotos privados no pueden lucrar con los vuelos compartidos.
              </Label>
            </div>
          </div>

          {error && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={!canSubmit}>
            {pending ? <Loader2 className="animate-spin" /> : null}
            Empezar a usar AirLink
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
