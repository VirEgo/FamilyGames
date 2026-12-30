import { NEW_YEAR_ITEMS } from './newYearCatalog';
import type { GameTheme } from './types';

export const TINTS = ['lilac', 'peach', 'mint', 'butter', 'rose', 'sky'] as const;

export type Tint = (typeof TINTS)[number];

export interface CatalogItem {
  id: string;
  name: string;
  tint: Tint;
}

export const ITEMS = [
  { id: 'pumpkin', name: 'Тыква', tint: 'peach' },
  { id: 'ghost', name: 'Призрак', tint: 'lilac' },
  { id: 'moon', name: 'Луна', tint: 'butter' },
  { id: 'bat', name: 'Летучая мышь', tint: 'lilac' },
  { id: 'candy', name: 'Конфета', tint: 'rose' },
  { id: 'lollipop', name: 'Леденец', tint: 'rose' },
  { id: 'witch-hat', name: 'Шляпа', tint: 'lilac' },
  { id: 'cauldron', name: 'Котёл', tint: 'mint' },
  { id: 'potion', name: 'Зелье', tint: 'mint' },
  { id: 'candle', name: 'Свеча', tint: 'butter' },
  { id: 'spider', name: 'Паук', tint: 'sky' },
  { id: 'web', name: 'Паутина', tint: 'sky' },
  { id: 'owl', name: 'Сова', tint: 'rose' },
  { id: 'black-cat', name: 'Чёрный кот', tint: 'butter' },
  { id: 'broom', name: 'Метла', tint: 'peach' },
  { id: 'spellbook', name: 'Книга', tint: 'lilac' },
  { id: 'crystal-ball', name: 'Шар судьбы', tint: 'sky' },
  { id: 'key', name: 'Ключ', tint: 'butter' },
  { id: 'mushroom', name: 'Гриб', tint: 'rose' },
  { id: 'lantern', name: 'Фонарь', tint: 'sky' },
  { id: 'skull', name: 'Череп', tint: 'sky' },
  { id: 'slime', name: 'Слайм', tint: 'mint' },
  { id: 'eyeball', name: 'Глаз', tint: 'lilac' },
  { id: 'bone', name: 'Кость', tint: 'mint' },
  { id: 'raven', name: 'Ворон', tint: 'sky' },
  { id: 'candy-corn', name: 'Кэнди-корн', tint: 'butter' },
  { id: 'cupcake', name: 'Капкейк', tint: 'rose' },
  { id: 'donut', name: 'Пончик', tint: 'peach' },
  { id: 'star', name: 'Звезда', tint: 'butter' },
  { id: 'leaf', name: 'Листок', tint: 'mint' },
  { id: 'acorn', name: 'Жёлудь', tint: 'peach' },
  { id: 'latte', name: 'Латте', tint: 'peach' },
  { id: 'pie', name: 'Пирог', tint: 'peach' },
  { id: 'sweets', name: 'Сладости', tint: 'rose' },
  { id: 'chocolate', name: 'Шоколад', tint: 'mint' },
  { id: 'mirror', name: 'Зеркало', tint: 'lilac' },
] as const satisfies readonly CatalogItem[];

export type ItemId = (typeof ITEMS | typeof NEW_YEAR_ITEMS)[number]['id'];

// Keep the original exports as the classic 36-card set for existing callers.
export const ITEM_IDS = ITEMS.map((item) => item.id);

const IDS_BY_THEME: Record<GameTheme, readonly ItemId[]> = {
  classic: ITEM_IDS,
  'new-year': NEW_YEAR_ITEMS.map((item) => item.id),
};

export function getItemIds(theme: GameTheme): readonly ItemId[] {
  return IDS_BY_THEME[theme];
}

export const ITEM_BY_ID = Object.fromEntries([...ITEMS, ...NEW_YEAR_ITEMS].map((item) => [item.id, item])) as Record<
  ItemId,
  CatalogItem
>;

export function getItem(id: string): CatalogItem | undefined {
  return Object.hasOwn(ITEM_BY_ID, id) ? ITEM_BY_ID[id as ItemId] : undefined;
}

export const TILE_TINT_VARS: Record<Tint, string> = {
  lilac: '--tint-lilac',
  peach: '--tint-peach',
  mint: '--tint-mint',
  butter: '--tint-butter',
  rose: '--tint-rose',
  sky: '--tint-sky',
};
