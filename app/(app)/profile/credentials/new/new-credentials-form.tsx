'use client';

import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { createCredentials } from './actions';

export function NewCredentialsForm() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [licenseType, setLicenseType] = useState<'private' | 'commercial' | ''>('');

  function onSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await createCredentials(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form action={onSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="license_type">Tipo de licencia</Label>
        <Select name="license_type" value={licenseType} onValueChange={(v) => setLicenseType(v as 'private' | 'commercial')}>
          <SelectTrigger id="license_type">
            <SelectValue placeholder="Elegí el tipo de licencia" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="private">Privada (PPA)</SelectItem>
            <SelectItem value="commercial">Comercial (CPL)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="license_number">Número de licencia</Label>
          <Input id="license_number" name="license_number" required placeholder="PPA-12345" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="license_expiry">Vencimiento</Label>
          <Input id="license_expiry" name="license_expiry" type="date" required />
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
      )}

      <Button type="submit" size="lg" disabled={pending || !licenseType} className="w-full">
        {pending && <Loader2 className="animate-spin" />} Cargar licencia
      </Button>
    </form>
  );
}
