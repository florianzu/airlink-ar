import { Construction } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface ComingSoonProps {
  title: string;
  step: number;
  description?: string;
}

export function ComingSoon({ title, step, description }: ComingSoonProps) {
  return (
    <div className="container py-12">
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-sky-dark">
              <Construction className="size-5" />
              <CardTitle>{title}</CardTitle>
            </div>
            <CardDescription>Próximamente — Paso {step}</CardDescription>
          </CardHeader>
          {description && (
            <CardContent className="text-sm text-muted-foreground">
              <p>{description}</p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
