import { describe, expect, it } from 'vitest';
import { CHARACTERS, QUESTIONS, getCharacter, hasTrait } from '../shared/catalog';
import type { CharacterId } from '../shared/catalog';
import { applyAction, GameError, joinRoom, leaveRoom, newRoom, setOnline, viewFor } from '../shared/game';
import type { GameState } from '../shared/game';
import type { Seat } from '../shared/protocol';

const lobby = () => joinRoom(newRoom('WIZ24', 'Саша'), 'Лея');
const select = (s: GameState, seat: Seat, characterId: CharacterId) => applyAction(s, seat, { type: 'select', characterId });
const game = (a: CharacterId = 'luna', b: CharacterId = 'harry') => select(select(lobby(), 'p1', a), 'p2', b);
const askGlasses = (s: GameState) => applyAction(s, 'p1', { type: 'ask', questionId: 'glasses' });
const guess = (s: GameState, seat: Seat, characterId: CharacterId) => applyAction(s, seat, { type: 'guess', characterId });
const won = () => guess(game(), 'p1', 'harry');
const attempts = (call: () => unknown, code: string) => {
  try { call(); } catch (e) { expect(e).toBeInstanceOf(GameError); expect((e as GameError).code).toBe(code); return; }
  throw Error('Expected rejection: ' + code);
};

describe('illustrated deck', () => {
  it('has 24 distinct playable characters and human-readable visual questions', () => {
    expect(CHARACTERS).toHaveLength(24);
    expect(new Set(CHARACTERS.map(c => c.id)).size).toBe(24);
    expect(new Set(CHARACTERS.map(c => c.name)).size).toBe(24);
    expect(new Set(QUESTIONS.map(q => q.id)).size).toBe(QUESTIONS.length);
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(20);
    for (const q of QUESTIONS) {
      expect(q.text).toMatch(/\?$/);
      expect(CHARACTERS.some(c => hasTrait(c.id, q.id))).toBe(true);
      expect(CHARACTERS.some(c => !hasTrait(c.id, q.id))).toBe(true);
    }
    for (const c of CHARACTERS) expect(getCharacter(c.id)).toBe(c);
  });
  it('matches the approved portraits for glasses, hats, scarves and eyewear', () => {
    const matching = (q: typeof QUESTIONS[number]['id']) => CHARACTERS.filter(c => hasTrait(c.id, q)).map(c => c.id).sort();
    expect(matching('hat')).toEqual(['dumbledore','fleur','mcgonagall']);
    expect(matching('glasses')).toEqual(['arthur','dumbledore','harry','mcgonagall']);
    expect(matching('scarf')).toEqual(['cedric','harry']);
    expect(matching('eyePatch')).toEqual(['moody']);
    expect(matching('elfEars')).toEqual(['dobby']);
  });
  it('allows every character to be identified without memorizing the story', () => {
    const signatures = CHARACTERS.map(c => QUESTIONS.map(q => Number(hasTrait(c.id, q.id))).join(''));
    expect(new Set(signatures).size).toBe(CHARACTERS.length);
  });
});

describe('lobby and player-specific privacy', () => {
  it('reserves one guest seat and trims names', () => {
    const s = newRoom('WIZ24', '  Лёля  ');
    expect(viewFor(s, 'p1').players.p1?.name).toBe('Лёля');
    attempts(() => joinRoom(joinRoom(s, 'Вова'), 'Ещё'), 'ROOM_FULL');
    attempts(() => newRoom('WIZ24', ''), 'INVALID_NAME');
    attempts(() => newRoom('WIZ24', 'A'.repeat(25)), 'INVALID_NAME');
  });
  it('allows a private selection while waiting, including changing it before play', () => {
    const host = select(newRoom('WIZ24', 'Саша'), 'p1', 'luna');
    const changed = select(host, 'p1', 'moody');
    const s = joinRoom(changed, 'Оля');
    expect(viewFor(s, 'p1').ownSecret).toBe('moody');
    expect(viewFor(s, 'p2').players.p1?.ready).toBe(true);
    expect(JSON.stringify(viewFor(s, 'p2'))).not.toContain('moody');
    expect(viewFor(host, 'p1').ownSecret).toBe('luna'); // previous immutable state
    attempts(() => viewFor(host, 'p2'), 'NO_PLAYER');
  });
  it('permits both players to choose the same card without signalling a collision', () => {
    const view = viewFor(game('luna', 'luna'), 'p1');
    expect(view.phase).toBe('playing');
    expect(view.turn).toBe('p1');
    expect(view.result).toBeNull();
    attempts(() => select(game(), 'p2', 'draco'), 'NOT_LOBBY');
  });
  it('is indistinguishable to one player when the opponent only changes secrets or private marks', () => {
    const a = applyAction(game('luna', 'harry'), 'p2', { type: 'toggle', characterId:'snape' });
    const b = applyAction(game('luna', 'draco'), 'p2', { type: 'auto', enabled:false });
    expect(viewFor(a, 'p1')).toEqual(viewFor(b, 'p1'));
    expect(Object.keys(viewFor(a, 'p1').players.p2!).sort()).toEqual(['departed','name','online','ready','wantsRematch'].sort());
  });
  it('does not disclose secrets when a lobby dissolves', () => {
    const s = leaveRoom(select(lobby(), 'p1', 'luna'), 'p2');
    expect(s.result?.secrets).toEqual({});
    expect(JSON.stringify(viewFor(s, 'p2'))).not.toContain('luna');
  });
});
describe('authoritative turns', () => {
  it('only lets the current player ask a known question once, and only the other answer it', () => {
    const s = game();
    attempts(() => applyAction(s, 'p2', { type: 'ask', questionId: 'glasses' }), 'NOT_YOUR_TURN');
    const asked = askGlasses(s);
    attempts(() => guess(asked, 'p1', 'harry'), 'AWAITING_ANSWER');
    attempts(() => askGlasses(asked), 'AWAITING_ANSWER');
    attempts(() => applyAction(asked, 'p1', {type:'answer',yes:true}), 'NOT_YOUR_ANSWER');
    attempts(() => applyAction(asked, 'p2', {type:'answer',yes:false}), 'ANSWER_MISMATCH');
    expect(asked.history).toHaveLength(0);
    expect(asked.turn).toBe('p1');
    const answered = applyAction(asked, 'p2', {type:'answer',yes:true});
    expect(answered.turn).toBe('p2');
    expect(answered.pending).toBeNull();
    expect(answered.history).toEqual([{kind:'answer',by:'p1',questionId:'glasses',answer:true}]);
    expect(viewFor(answered, 'p1').eliminated).toContain('ron');
    expect(viewFor(answered, 'p2').eliminated).toEqual([]);
    const p2asked = applyAction(answered, 'p2', {type:'ask',questionId:'glasses'}); // independent boards
    const next = applyAction(p2asked, 'p1', {type:'answer',yes:false});
    attempts(() => askGlasses(next), 'QUESTION_REPEATED');
  });
  it('rejects unknown and ill-typed input without mutating state', () => {
    const s = game();
    const before = JSON.stringify(s);
    for (const bad of [null, [], 'ask', 0, {}, {type:'unknown'}]) attempts(() => applyAction(s, 'p1', bad), 'INVALID_ACTION');
    attempts(() => applyAction(s, 'p1', {type:'ask',questionId:'not-real'}), 'UNKNOWN_QUESTION');
    attempts(() => applyAction(s, 'p1', {type:'guess',characterId:{}}), 'UNKNOWN_CHARACTER');
    attempts(() => applyAction(s, 'p1', {type:'auto',enabled:1}), 'INVALID_ACTION');
    attempts(() => applyAction(askGlasses(s), 'p2', {type:'answer',yes:'true'}), 'INVALID_ANSWER');
    expect(JSON.stringify(s)).toBe(before);
  });
  it('a wrong guess consumes the turn, is public, and cannot be spammed on later turns', () => {
    const s = guess(game(), 'p1', 'dobby');
    expect(s.phase).toBe('playing');
    expect(s.turn).toBe('p2');
    expect(s.history[0]).toEqual({kind:'guess',by:'p1',characterId:'dobby',correct:false});
    expect(viewFor(s,'p1').eliminated).toEqual(['dobby']);
    expect(viewFor(s,'p2').eliminated).toEqual([]);
    attempts(() => guess(guess(s,'p2','ron'),'p1','dobby'), 'GUESS_REPEATED');
  });
  it('a correct guess reveals both secrets exactly once', () => {
    const s = won();
    expect(viewFor(s, 'p2').result).toEqual({reason:'guess',winner:'p1',secrets:{p1:'luna',p2:'harry'}});
    expect(s.turn).toBeNull();
    expect(s.pending).toBeNull();
    attempts(() => guess(s, 'p2','luna'), 'NOT_PLAYING');
  });
});
describe('private reasoning boards', () => {
  it('keeps auto marks and hand marks separate, works on both turns', () => {
    let s = applyAction(game(), 'p1', {type:'toggle',characterId:'luna'});
    s = applyAction(askGlasses(s),'p2',{type:'answer',yes:true});
    attempts(() => applyAction(s, 'p1', {type:'toggle',characterId:'ron'}), 'AUTOMATIC_MARK');
    s = applyAction(s, 'p1', {type:'auto',enabled:false});
    expect(viewFor(s,'p1').eliminated).toEqual(['luna']);
    s = applyAction(s, 'p1', {type:'toggle',characterId:'luna'});
    expect(viewFor(s, 'p1').eliminated).toEqual([]);
    s = applyAction(s,'p1',{type:'auto',enabled:true});
    expect(viewFor(s, 'p1').eliminated).toContain('ron');
    expect(viewFor(s, 'p2').eliminated).toEqual([]);
  });
  it('derives marks only from public answers, never auto-crosses the real secret', () => {
    for (const card of CHARACTERS) for (const question of QUESTIONS) {
      const expected = hasTrait(card.id,question.id);
      const asked = applyAction(game('luna',card.id),'p1',{type:'ask',questionId:question.id});
      const answer = applyAction(asked,'p2',{type:'answer',yes:expected});
      expect(viewFor(answer,'p1').eliminated).not.toContain(card.id);
      const compatible = CHARACTERS.filter(c => !viewFor(answer,'p1').eliminated.includes(c.id));
      for (const c of compatible) expect(hasTrait(c.id,question.id)).toBe(expected);
    }
  });
  it('snapshots cannot mutate a room', () => {
    const state = won();
    const v = viewFor(state,'p1');
    v.history.splice(0); v.players.p2!.name='изменено'; v.result!.secrets.p2='ron';
    expect(viewFor(state,'p1').history.length).toBe(1);
    expect(viewFor(state,'p1').players.p2?.name).toBe('Лея');
    expect(viewFor(state,'p1').result?.secrets.p2).toBe('harry');
  });
});
describe('disconnect, leave and new rounds', () => {
  it('resumes with pending question and manual marks; disconnect is not a forfeit', () => {
    const s = askGlasses(applyAction(game(),'p2',{type:'toggle',characterId:'snape'}));
    const off = setOnline(s,'p2',false);
    expect(off.phase).toBe('playing');
    attempts(() => applyAction(off,'p2',{type:'answer',yes:true}), 'NOT_CONNECTED');
    expect(viewFor(setOnline(off,'p2',true),'p2')).toEqual(viewFor(s,'p2'));
    expect(viewFor(setOnline(off,'p2',true),'p1')).toEqual(viewFor(s,'p1'));
  });
  it('does not advance while waiting on a disconnected opponent', () => {
    const off = setOnline(game(),'p2',false);
    attempts(() => guess(off,'p1','harry'),'OPPONENT_OFFLINE');
  });
  it('forfeit closes play and blocks rematch, without retroactive rewrites', () => {
    const s = leaveRoom(askGlasses(game()), 'p1');
    expect(s.result?.winner).toBe('p2');
    expect(s.result?.reason).toBe('left');
    expect(s.pending).toBeNull();
    attempts(() => setOnline(s,'p1',true),'PLAYER_LEFT');
    attempts(() => applyAction(s,'p2',{type:'rematch'}),'NO_REMATCH');
    expect(leaveRoom(won(),'p2').result?.winner).toBe('p1');
  });
  it('a new round requires both votes, clears sensitive state and rotates the starter', () => {
    const voted = applyAction(won(),'p1',{type:'rematch'});
    expect(voted.phase).toBe('finished');
    expect(applyAction(voted,'p1',{type:'rematch'}).round).toBe(1);
    const next = applyAction(voted,'p2',{type:'rematch'});
    expect(next.phase).toBe('lobby');
    expect(next.history).toEqual([]);
    for (const seat of ['p1','p2'] as const) {
      const v = viewFor(next,seat);
      expect(v.ownSecret).toBeNull(); expect(v.eliminated).toEqual([]); expect(v.result).toBeNull();
      expect(v.players[seat]?.wantsRematch).toBe(false); expect(v.players[seat]?.ready).toBe(false);
    }
    expect(select(select(next,'p1','neville'),'p2','ron').turn).toBe('p2');
  });
});
