import { getItemIds, type ItemId } from './catalog';
import { BOARD_CELLS, BOARD_SIZE, type GameTheme } from './types';

export type RandomFn = () => number;

export function shuffle<T>(items: readonly T[], random: RandomFn = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const raw = random();
    const sample = Number.isFinite(raw) ? Math.max(0, raw) : 0;
    const j = Math.min(i, Math.floor(sample * (i + 1)));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createBoard(random: RandomFn = Math.random, theme: GameTheme = 'classic'): ItemId[] {
  return shuffle(getItemIds(theme), random).slice(0, BOARD_CELLS);
}

export function createDeck(random: RandomFn = Math.random, theme: GameTheme = 'classic'): ItemId[] {
  return shuffle(getItemIds(theme), random);
}

const ROW_LINES: number[][] = Array.from({ length: BOARD_SIZE }, (_, row) =>
  Array.from({ length: BOARD_SIZE }, (_, col) => row * BOARD_SIZE + col),
);

const COL_LINES: number[][] = Array.from({ length: BOARD_SIZE }, (_, col) =>
  Array.from({ length: BOARD_SIZE }, (_, row) => row * BOARD_SIZE + col),
);

const WINNING_LINES = [...ROW_LINES, ...COL_LINES];

export function allWinningLines(): number[][] {
  return WINNING_LINES.map((line) => [...line]);
}

/**
 * Возвращает все собранные линии по индексам отмеченных клеток:
 * сначала горизонтали, потом вертикали. Диагонали не считаются.
 */
export function getWinningLines(markedIndexes: Iterable<number>): number[][] {
  const markedSet = markedIndexes instanceof Set ? markedIndexes : new Set(markedIndexes);
  return WINNING_LINES
    .filter((line) => line.every((index) => markedSet.has(index)))
    .map((line) => [...line]);
}

function markedIndexes(board: readonly string[], marked: Iterable<string>): Set<number> {
  const markedSet = marked instanceof Set ? marked : new Set(marked);
  const indexes = new Set<number>();
  board.forEach((itemId, index) => {
    if (markedSet.has(itemId)) indexes.add(index);
  });
  return indexes;
}

export function findWinningLine(board: readonly string[], marked: Iterable<string>): number[] | null {
  return getWinningLines(markedIndexes(board, marked))[0] ?? null;
}

export function winningLineItemIds(board: readonly string[], line: readonly number[] | null): string[] {
  if (!line) return [];
  return line.map((index) => board[index]).filter((id): id is string => Boolean(id));
}

export function toggle<T>(value: T, first: T, second: T): T {
  return value === first ? second : first;
}
