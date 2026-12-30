import { BOARD_SIZE } from '@shared/types';

/** Move geometrically through a board. Stay at the edge instead of wrapping;
 * unrecognised keys are left to the browser. */
export function boardArrowTarget(index: number, key: string, count: number): number | null {
  switch (key) {
    case 'ArrowLeft':
      return index % BOARD_SIZE > 0 ? index - 1 : index;
    case 'ArrowRight':
      return index % BOARD_SIZE < BOARD_SIZE - 1 && index + 1 < count ? index + 1 : index;
    case 'ArrowUp':
      return index >= BOARD_SIZE ? index - BOARD_SIZE : index;
    case 'ArrowDown':
      return index + BOARD_SIZE < count ? index + BOARD_SIZE : index;
    default:
      return null;
  }
}
