import { CHARACTERS, type CharacterId } from '../../shared/catalog';
import { Portrait } from './Portrait';
import { Check, X } from 'lucide-react';

interface Props {
  onPick: (id: CharacterId) => void; eliminated?: readonly CharacterId[]; selected?: CharacterId | null; label?: string;
}
export function CharacterGrid({onPick, eliminated = [], selected, label = 'Карточки персонажей'}: Props) {
  return <ul className="character-grid" aria-label={label}>{CHARACTERS.map((person, i) => {
    const crossed = eliminated.includes(person.id), chosen = selected === person.id;
    return <li key={person.id}><button type="button" className={'character-card' + (crossed ? ' crossed' : '') + (chosen ? ' chosen' : '')}
      data-testid={'card-' + person.id} aria-label={person.name + (crossed ? ', зачёркнуто' : '') + (chosen ? ', твой секрет' : '')}
      onClick={() => onPick(person.id)}>
      <span className="portrait-frame"><Portrait id={person.id} eager={i < 9}/>
        {(chosen || crossed) && <span className="card-mark" aria-hidden="true">{chosen ? <Check/> : <X/>}</span>}</span>
      <span className="card-name">{person.name}</span>
    </button></li>;
  })}</ul>;
}
