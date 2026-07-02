import { useState } from 'react';
import { Info } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface ChartInfoProps {
  title: string;
  description: string;
  details?: string[];
}

export function ChartInfo({ title, description, details }: ChartInfoProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 rounded-full hover:bg-primary/10"
          aria-label={`Informazioni su ${title}`}
        >
          <Info className="h-4 w-4 text-muted-foreground hover:text-primary transition-colors" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            <Info className="h-5 w-5 text-primary" />
            {title}
          </DialogTitle>
          <DialogDescription className="text-base mt-4 text-foreground">
            {description}
          </DialogDescription>
        </DialogHeader>
        {details && details.length > 0 && (
          <div className="mt-4 space-y-3">
            <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
              Dettagli
            </h4>
            <ul className="space-y-2 list-disc list-inside text-sm text-muted-foreground">
              {details.map((detail, index) => (
                <li key={index} className="leading-relaxed">
                  {detail}
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
