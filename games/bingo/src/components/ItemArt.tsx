import type { ReactNode } from 'react';
import { ITEMS, type ItemId } from '@shared/catalog';
import { ART_A } from './art/artA';
import { ART_B } from './art/artB';
import { ART_C } from './art/artC';
import { ART_D } from './art/artD';
import { NEW_YEAR_ITEMS, type NewYearItemId } from '@shared/newYearCatalog';
import { FESTIVE_ART } from './art/newYearFestive';
import { WINTER_ART } from './art/newYearWinter';
import { NATURE_ART } from './art/newYearNature';
import { TREATS_ART } from './art/newYearTreats';
import { STROKE } from './art/shared';

const newYearArt = {
  ...FESTIVE_ART,
  ...WINTER_ART,
  ...NATURE_ART,
  ...TREATS_ART,
} satisfies Record<NewYearItemId, ReactNode>;

const ART: Record<string, ReactNode> = {
  ...newYearArt,
  ...ART_A,
  ...ART_B,
  ...ART_C,
  ...ART_D,
};

if (import.meta.env.DEV) {
  const missing = [...ITEMS, ...NEW_YEAR_ITEMS].filter((item) => !ART[item.id]);
  if (missing.length > 0) {
    console.warn('Нет иллюстраций для:', missing.map((item) => item.id).join(', '));
  }
}

export interface ItemArtProps {
  id: ItemId | string;
  className?: string;
  title?: string;
}

export function ItemArt({ id, className, title }: ItemArtProps) {
  const content = Object.hasOwn(ART, id) ? ART[id] : ART.pumpkin;
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <g {...STROKE}>{content}</g>
    </svg>
  );
}
