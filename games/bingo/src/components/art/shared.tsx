import type { ReactNode } from 'react';
import type { ItemId } from '@shared/catalog';

export const INK = '#473653';
export const CREAM = '#FFF8EC';

export const STROKE = {
  stroke: INK,
  strokeWidth: 2.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export type ArtMap = Partial<Record<ItemId, ReactNode>>;

export function Ground({
  cx = 32,
  cy = 57.5,
  rx = 16,
  ry = 2.6,
}: {
  cx?: number;
  cy?: number;
  rx?: number;
  ry?: number;
}) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={INK} opacity=".1" />;
}
