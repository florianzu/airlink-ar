import { LoginForm } from './login-form';
import { Plane } from 'lucide-react';

export default function LoginPage() {
  return (
    <div className="min-h-dvh bg-gradient-to-br from-sky-light via-white to-sky-light">
      <div className="container flex min-h-dvh flex-col items-center justify-center py-12">
        <div className="w-full max-w-md space-y-10">
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-3 text-sky-dark">
              <Plane className="size-10 -rotate-45" strokeWidth={2.5} />
              <span className="text-4xl font-bold tracking-tight">AirLink</span>
            </div>
            <p className="mt-4 text-lg text-muted-foreground">Compartí el cielo con AirLink</p>
          </div>

          <div className="space-y-6 rounded-xl border bg-card p-8 shadow-sm">
            <div className="space-y-2 text-center">
              <h1 className="text-2xl font-semibold tracking-tight">Bienvenido a bordo</h1>
              <p className="text-sm text-muted-foreground">
                Conectamos pilotos privados con pasajeros para vuelos compartidos en Argentina.
              </p>
            </div>

            <LoginForm />

            <p className="text-center text-xs text-muted-foreground">
              Al ingresar aceptás nuestros{' '}
              <a href="#" className="underline hover:text-foreground">
                Términos y Condiciones
              </a>
              .
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center text-xs text-muted-foreground">
            <div>
              <p className="font-semibold text-foreground">Pilotos verificados</p>
              <p>Licencia validada</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Sin lucro</p>
              <p>Compartimos costos</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Reservas seguras</p>
              <p>Pago protegido</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
