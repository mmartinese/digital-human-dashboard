import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useNarration } from './NarrationProvider';
import type { CardId } from './types';

/**
 * Avvolge una card/grafico e applica l'anello luminoso quando l'assistente
 * sta parlando proprio di quell'elemento (target.card === id).
 */
export function Highlightable({
  id,
  children,
  className,
}: {
  id: CardId;
  children: ReactNode;
  className?: string;
}) {
  const { target } = useNarration();
  const active = target?.card === id;

  return (
    <div className={cn('rounded-2xl transition-all duration-300', active && 'dh-highlight', className)}>
      {children}
    </div>
  );
}
