/** A question describes the illustration, not knowledge of the books. */
export const QUESTIONS = [
  { id: 'glasses', text: 'У персонажа есть очки?' },
  { id: 'hat', text: 'У персонажа есть головной убор?' },
  { id: 'beard', text: 'У персонажа есть борода?' },
  { id: 'moustache', text: 'У персонажа есть усы?' },
  { id: 'longHair', text: 'Волосы доходят до плеч или ниже?' },
  { id: 'curly', text: 'Волосы заметно кудрявые?' },
  { id: 'blackHair', text: 'У персонажа чёрные волосы?' },
  { id: 'brownHair', text: 'У персонажа каштановые волосы?' },
  { id: 'redHair', text: 'У персонажа рыжие волосы?' },
  { id: 'blondHair', text: 'У персонажа светлые золотистые или платиновые волосы?' },
  { id: 'greyHair', text: 'У персонажа седые волосы?' },
  { id: 'pinkHair', text: 'У персонажа розовые волосы?' },
  { id: 'bald', text: 'На голове совсем нет волос?' },
  { id: 'scarf', text: 'На шее есть шарф?' },
  { id: 'earrings', text: 'На ушах видны серьги?' },
  { id: 'scar', text: 'На лице виден шрам?' },
  { id: 'elfEars', text: 'У персонажа большие острые уши?' },
  { id: 'eyePatch', text: 'Один глаз закрыт волшебным окуляром?' },
  { id: 'tie', text: 'На шее виден галстук?' },
  { id: 'freckles', text: 'На щеках есть веснушки?' },
  { id: 'brooch', text: 'На одежде видна брошь?' },
] as const;
export type QuestionId = typeof QUESTIONS[number]['id'];

interface Entry { id: string; name: string; traits: readonly QuestionId[] }
export const CHARACTERS = [
  { id: 'harry', name: 'Гарри Поттер', traits: ['blackHair','glasses','scar','scarf'] },
  { id: 'ron', name: 'Рон Уизли', traits: ['redHair','freckles','tie'] },
  { id: 'hermione', name: 'Гермиона Грейнджер', traits: ['brownHair','longHair','curly','tie'] },
  { id: 'dumbledore', name: 'Альбус Дамблдор', traits: ['greyHair','longHair','beard','moustache','glasses','hat'] },
  { id: 'mcgonagall', name: 'Минерва Макгонагалл', traits: ['greyHair','glasses','hat'] },
  { id: 'snape', name: 'Северус Снейп', traits: ['blackHair','longHair'] },
  { id: 'hagrid', name: 'Рубеус Хагрид', traits: ['brownHair','longHair','curly','beard','moustache'] },
  { id: 'luna', name: 'Полумна Лавгуд', traits: ['blondHair','longHair','earrings'] },
  { id: 'draco', name: 'Драко Малфой', traits: ['blondHair','tie'] },
  { id: 'neville', name: 'Невилл Долгопупс', traits: ['brownHair','tie'] },
  { id: 'ginny', name: 'Джинни Уизли', traits: ['redHair','longHair','freckles'] },
  { id: 'sirius', name: 'Сириус Блэк', traits: ['blackHair','longHair','beard','moustache'] },
  { id: 'lupin', name: 'Римус Люпин', traits: ['brownHair','moustache','scar'] },
  { id: 'molly', name: 'Молли Уизли', traits: ['redHair','curly'] },
  { id: 'arthur', name: 'Артур Уизли', traits: ['redHair','glasses'] },
  { id: 'fleur', name: 'Флёр Делакур', traits: ['blondHair','longHair','hat'] },
  { id: 'cedric', name: 'Седрик Диггори', traits: ['brownHair','scarf'] },
  { id: 'cho', name: 'Чжоу Чанг', traits: ['blackHair','longHair','tie'] },
  { id: 'bellatrix', name: 'Беллатриса Лестрейндж', traits: ['blackHair','longHair','curly'] },
  { id: 'lucius', name: 'Люциус Малфой', traits: ['blondHair','longHair','brooch'] },
  { id: 'tonks', name: 'Нимфадора Тонкс', traits: ['pinkHair'] },
  { id: 'dobby', name: 'Добби', traits: ['bald','elfEars'] },
  { id: 'voldemort', name: 'Волан-де-Морт', traits: ['bald'] },
  { id: 'moody', name: 'Грозный Глаз Грюм', traits: ['greyHair','scar','eyePatch'] },
] as const satisfies readonly Entry[];

export type CharacterId = typeof CHARACTERS[number]['id'];
export interface Character { id: CharacterId; name: string; traits: readonly QuestionId[] }
export type Question = typeof QUESTIONS[number];

const characters = new Map<CharacterId, Character>(CHARACTERS.map(c => [c.id, c]));
const questions = new Map<QuestionId, Question>(QUESTIONS.map(q => [q.id, q]));
export function isCharacterId(value: unknown): value is CharacterId { return characters.has(value as CharacterId); }
export function isQuestionId(value: unknown): value is QuestionId { return questions.has(value as QuestionId); }
export function getCharacter(id: CharacterId): Character { return characters.get(id)!; }
export function getQuestion(id: QuestionId): Question { return questions.get(id)!; }
export function hasTrait(id: CharacterId, question: QuestionId): boolean { return getCharacter(id).traits.includes(question); }
