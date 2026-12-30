import { CHARACTERS } from '../../shared/catalog';
import type { CharacterId } from '../../shared/catalog';

const portraitFiles = import.meta.glob('../assets/portraits/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const portraits = Object.fromEntries(CHARACTERS.map(({ id }) => [id, portraitFiles['../assets/portraits/' + id + '.webp']]));
export function Portrait({ id, alt = '', className = '', eager = false }: { id: CharacterId; alt?: string; className?: string; eager?: boolean }) {
  return <img className={'portrait ' + className} src={portraits[id]} alt={alt} width="256" height="256"
    loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false}/>;
}
export function characterName(id: CharacterId) { return CHARACTERS.find(c => c.id === id)?.name ?? id; }
