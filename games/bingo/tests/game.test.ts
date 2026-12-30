import { describe, expect, it } from 'vitest';
import { ITEMS, ITEM_IDS, getItem } from '../shared/catalog';
import {
  allWinningLines,
  createBoard,
  createDeck,
  findWinningLine,
  getWinningLines,
  shuffle,
  toggle,
  winningLineItemIds,
} from '../shared/game';
import { BOARD_CELLS } from '../shared/types';

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

describe('каталог', () => {
  it('содержит 36 уникальных предметов с непустыми названиями', () => {
    expect(ITEMS).toHaveLength(36);
    expect(new Set(ITEMS.map((item) => item.id)).size).toBe(36);
    expect(new Set(ITEMS.map((item) => item.name)).size).toBe(36);
    for (const item of ITEMS) {
      expect(item.name.trim().length).toBeGreaterThan(0);
      expect(getItem(item.id)).toEqual(item);
    }
    expect(getItem('нет-такого')).toBeUndefined();
  });
});

describe('колода и поле', () => {
  it('поле состоит из 25 уникальных предметов каталога', () => {
    const board = createBoard(seededRandom(42));
    expect(board).toHaveLength(BOARD_CELLS);
    expect(new Set(board).size).toBe(BOARD_CELLS);
    for (const id of board) expect(ITEM_IDS).toContain(id);
  });

  it('колода содержит все 36 предметов без повторов', () => {
    const deck = createDeck(seededRandom(7));
    expect(deck).toHaveLength(36);
    expect(new Set(deck).size).toBe(36);
    expect([...deck].sort()).toEqual([...ITEM_IDS].sort());
  });

  it('одинаковый генератор даёт одинаковое поле и колоду', () => {
    expect(createBoard(seededRandom(123))).toEqual(createBoard(seededRandom(123)));
    expect(createDeck(seededRandom(123))).toEqual(createDeck(seededRandom(123)));
  });

  it('shuffle не меняет исходный массив и переставляет элементы', () => {
    const source = [1, 2, 3, 4, 5] as const;
    const mixed = shuffle(source, seededRandom(99));
    expect(source).toEqual([1, 2, 3, 4, 5]);
    expect([...mixed].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(mixed).not.toEqual([...source]);
  });

  it('нечисловой результат генератора не ломает shuffle', () => {
    const mixed = shuffle([1, 2, 3], () => Number.NaN);
    expect([...mixed].sort()).toEqual([1, 2, 3]);
  });
});

describe('линии победы', () => {
  it('всего 10 линий: 5 горизонталей и 5 вертикалей, без диагоналей', () => {
    const lines = allWinningLines();
    expect(lines).toHaveLength(10);
    for (const line of lines) {
      expect(line).toHaveLength(5);
      expect(new Set(line).size).toBe(5);
    }
    const flat = lines.map((line) => line.join(','));
    expect(flat).toContain('0,1,2,3,4');
    expect(flat).toContain('20,21,22,23,24');
    expect(flat).toContain('0,5,10,15,20');
    expect(flat).toContain('4,9,14,19,24');
    expect(flat).not.toContain('0,6,12,18,24');
    expect(flat).not.toContain('4,8,12,16,20');
  });

  it('находит собранные горизонтали и вертикали', () => {
    expect(getWinningLines([])).toEqual([]);
    expect(getWinningLines([0, 1, 2, 3])).toEqual([]);
    expect(getWinningLines([10, 11, 12, 13, 14])).toEqual([[10, 11, 12, 13, 14]]);
    expect(getWinningLines([2, 7, 12, 17, 22])).toEqual([[2, 7, 12, 17, 22]]);
  });

  it('не считает диагонали победой', () => {
    expect(getWinningLines([0, 6, 12, 18, 24])).toEqual([]);
    expect(getWinningLines([4, 8, 12, 16, 20])).toEqual([]);
  });

  it('возвращает сначала горизонталь, потом вертикаль', () => {
    const marked = new Set([0, 1, 2, 3, 4, 5, 10, 15, 20]);
    expect(getWinningLines(marked)).toEqual([
      [0, 1, 2, 3, 4],
      [0, 5, 10, 15, 20],
    ]);
  });

  it('findWinningLine сопоставляет отмеченные предметы с полем', () => {
    const board = ITEM_IDS.slice(0, 25);
    const column = [0, 5, 10, 15, 20].map((index) => board[index]);
    expect(findWinningLine(board, column)).toEqual([0, 5, 10, 15, 20]);
    expect(findWinningLine(board, column.slice(1))).toBeNull();
    expect(findWinningLine(board, [])).toBeNull();
  });

  it('winningLineItemIds возвращает предметы линии по порядку', () => {
    const board = ITEM_IDS.slice(0, 25);
    const row = [5, 6, 7, 8, 9];
    expect(winningLineItemIds(board, row)).toEqual(row.map((index) => board[index]));
    expect(winningLineItemIds(board, null)).toEqual([]);
  });

  it('toggle переключает только два заданных значения', () => {
    expect(toggle('a', 'a', 'b')).toBe('b');
    expect(toggle('b', 'a', 'b')).toBe('a');
    expect(toggle('c', 'a', 'b')).toBe('a');
  });
});
