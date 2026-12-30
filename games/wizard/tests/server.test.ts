import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import { QUESTIONS, hasTrait } from '../shared/catalog';
import type { ClientToServerEvents, GameAction, RoomView, ServerToClientEvents, SessionReply } from '../shared/protocol';
import { createGameServer, type GameServerOptions } from '../server/app';
import { playerName, roomCode, trustedOrigins } from '../server/guards';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;
const cleanups: (() => Promise<void>)[] = [];
afterEach(async () => { for (const close of cleanups.splice(0).reverse()) await close(); });

async function fixture(options: GameServerOptions = {}) {
  const app = createGameServer(options);
  await new Promise<void>(resolve => app.httpServer.listen(0,'127.0.0.1',resolve));
  const url = 'http://127.0.0.1:' + (app.httpServer.address() as AddressInfo).port;
  const clients: Client[] = [];
  cleanups.push(async () => { clients.forEach(s => s.disconnect()); await app.close(); });
  async function client() {
    const s: Client = connect(url, { forceNew:true, transports:['websocket'], reconnection:false, autoConnect:false, ackTimeout:2500 });
    clients.push(s);
    await new Promise<void>((ok, fail) => { s.once('connect',ok); s.once('connect_error',fail); s.connect(); });
    return s;
  }
  return { url, client };
}
function must(reply: SessionReply) {
  if (!reply.ok) throw new Error(reply.message);
  return reply;
}
function nextState(s: Client, match: (v: RoomView) => boolean = () => true) {
  return new Promise<RoomView>((resolve, reject) => {
    const cleanup=()=>{ clearTimeout(timer); s.off('room:update', onState); };
    const onState=(v:RoomView)=>{ if(match(v)){cleanup();resolve(v);} };
    const timer=setTimeout(()=>{cleanup();reject(new Error('No matching room:update'));},3000);
    s.on('room:update',onState);
  });
}
function closed(s:Client) { return new Promise<{reason:string}>(resolve=>s.once('room:closed',resolve)); }
function create(s:Client,name='Саша') { return s.emitWithAck('room:create',{name}).then(must); }
function join(s:Client,code:string,name='Оля') { return s.emitWithAck('room:join',{code,name}).then(must); }
function action(s:Client,a:GameAction) { return s.emitWithAck('game:action',a); }

describe('комнаты: настоящие подключения к локальному серверу', () => {
  it('creates a 6-character invite, admits a second player by code, denies a third; health is public, peek reveals no private data', async () => {
    const f=await fixture(); const home=await f.client(), away=await f.client(), third=await f.client();
    const host=await create(home); const code=host.view.code;
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(await third.emitWithAck('room:peek',{code})).toEqual({ok:true,available:true});
    const hostSeesGuest=nextState(home);
    const guest=await join(away,code.toLowerCase());
    expect(guest.token).not.toEqual(host.token); expect(guest.view.self).toBe('p2');
    expect((await hostSeesGuest).players.p2?.name).toBe('Оля');
    expect(await third.emitWithAck('room:peek',{code})).toEqual({ok:true,available:false});
    expect(await third.emitWithAck('room:join',{code,name:'Гость'})).toMatchObject({ok:false,code:'ROOM_FULL'});
    expect(await third.emitWithAck('room:resume',{code,token:'missing'})).toMatchObject({ok:false,code:'INVALID_TOKEN'});
    expect(await third.emitWithAck('game:action',{type:'rematch'})).toMatchObject({ok:false,code:'NOT_IN_ROOM'});
    expect(await (await fetch(f.url+'/api/health')).json()).toEqual({ok:true});
  });
  it('plays the match through personalized states only: server validates the answer, wrong guess passes turn, correct guess reveals both; rematch resets secrets', async () => {
    const f=await fixture(); const a=await f.client(), b=await f.client();
    const host=await create(a); const guest=await join(b,host.view.code);
    const bSelect=nextState(b);
    expect(await action(a,{type:'select',characterId:'hagrid'})).toEqual({ok:true});
    const publicLobby=await bSelect;
    expect(JSON.stringify(publicLobby)).not.toContain('hagrid');
    const beforePlayA=nextState(a,v=>v.phase==='playing'), beforePlayB=nextState(b,v=>v.phase==='playing');
    expect(await action(b,{type:'select',characterId:'harry'})).toEqual({ok:true});
    const [av,bv]=await Promise.all([beforePlayA,beforePlayB]);
    expect(av.ownSecret).toBe('hagrid'); expect(bv.ownSecret).toBe('harry');
    expect(JSON.stringify(av)).not.toContain('harry'); expect(JSON.stringify(bv)).not.toContain('hagrid');
    expect(JSON.stringify(av)).not.toContain(guest.token); expect(JSON.stringify(bv)).not.toContain(host.token);
    const first=av.turn==='p1'?a:b, second=av.turn==='p1'?b:a;
    const target=av.turn==='p1'?'harry':'hagrid';
    const id=QUESTIONS[0].id; const yes=hasTrait(target,id);
    const asked=nextState(second,v=>v.pending?.questionId===id);
    expect(await action(first,{type:'ask',questionId:id})).toEqual({ok:true});
    const q=await asked; expect(q.pending).toEqual({by:av.turn,questionId:id});
    expect(await action(second,{type:'answer',yes:!yes})).toMatchObject({ok:false});
    const answered=nextState(first,v=>v.pending===null);
    expect(await action(second,{type:'answer',yes})).toEqual({ok:true});
    expect((await answered).history.at(-1)).toMatchObject({kind:'answer',answer:yes});
    const missed=nextState(first,v=>v.turn===av.turn);
    expect(await action(second,{type:'guess',characterId:'ron'})).toEqual({ok:true});
    expect((await missed).history.at(-1)).toMatchObject({kind:'guess',correct:false});
    const won=nextState(second,v=>v.phase==='finished');
    expect(await action(first,{type:'guess',characterId:target})).toEqual({ok:true});
    expect((await won).result).toMatchObject({winner:av.turn,reason:'guess',secrets:{p1:'hagrid',p2:'harry'}});
    await action(a,{type:'rematch'});
    const rematch=nextState(a,v=>v.phase==='lobby');
    await action(b,{type:'rematch'});
    expect(await rematch).toMatchObject({ownSecret:null,result:null,eliminated:[],history:[]});
  });
  it('resumes only the rightful seat with its private board intact; an older tab cannot move or evict the resumed session', async () => {
    const f=await fixture(); const a=await f.client(), b=await f.client(), refreshed=await f.client();
    const {view:{code},token}=await create(a); await join(b,code);
    await action(a,{type:'select',characterId:'luna'}); await action(b,{type:'select',characterId:'draco'});
    await action(a,{type:'toggle',characterId:'ron'});
    const oldClosed=closed(a);
    const restored=must(await refreshed.emitWithAck('room:resume',{code,token}));
    expect(await oldClosed).toEqual({reason:'replaced'});
    expect(restored.view).toMatchObject({self:'p1',ownSecret:'luna',eliminated:['ron']});
    expect(await action(a,{type:'toggle',characterId:'harry'})).toMatchObject({ok:false,code:'NOT_IN_ROOM'});
    await a.emitWithAck('room:leave',{}); a.disconnect();
    const stillThere=must(await refreshed.emitWithAck('room:resume',{code,token})).view;
    expect(stillThere.players.p1?.online).toBe(true);
    const finish=nextState(b,v=>v.phase==='finished');
    await refreshed.emitWithAck('room:leave',{});
    expect((await finish).result).toMatchObject({winner:'p2',reason:'left'});
    expect(await refreshed.emitWithAck('room:resume',{code,token})).toMatchObject({ok:false,code:'INVALID_TOKEN'});
  });
  it('preserves lobby selection on disconnect and restores it on a fresh socket before grace expires', async () => {
    const f=await fixture(); const a=await f.client(), b=await f.client();
    const {view:{code},token}=await create(a); await join(b,code);
    await action(a,{type:'select',characterId:'harry'});
    const lost=nextState(b,v=>v.players.p1?.online===false);
    a.disconnect(); await lost;
    const back=await f.client(); const resumed=must(await back.emitWithAck('room:resume',{code,token}));
    expect(resumed.view).toMatchObject({phase:'lobby',ownSecret:'harry'});
  });
  it('closes the room when one leaves in the lobby and releases the room-capacity slot', async () => {
    const f=await fixture({maxRooms:1});const a=await f.client(),b=await f.client(),c=await f.client();
    const {view:{code}}=await create(a); await join(b,code);
    expect(await c.emitWithAck('room:create',{name:'Ира'})).toMatchObject({ok:false,code:'ROOM_CAPACITY'});
    const gone=closed(a);await b.emitWithAck('room:leave',{});expect(await gone).toEqual({reason:'left'});
    expect((await create(c)).view.code).toHaveLength(6);
    expect(await a.emitWithAck('room:peek',{code})).toEqual({ok:true,available:false});
  });
  it('expires idle sessions after a disconnect grace; active games end with a forfeit rather than a hung pending question', async () => {
    const f=await fixture({disconnectGraceMs:80}); const a=await f.client(), b=await f.client();
    const host=await create(a); await join(b,host.view.code);
    await action(a,{type:'select',characterId:'hermione'}); await action(b,{type:'select',characterId:'ron'});
    const result=nextState(a,v=>v.result?.reason==='left');
    b.disconnect();expect((await result).result?.winner).toBe('p1');
  });
  it('sets an absolute lifetime even for a connected room', async () => {
    const f=await fixture({maxRoomAgeMs:100}); const a=await f.client();
    const gone=closed(a);const s=await create(a);expect(await gone).toEqual({reason:'expired'});
    expect(await a.emitWithAck('room:resume',{code:s.view.code,token:s.token})).toMatchObject({ok:false,code:'ROOM_NOT_FOUND'});
  });
  it('bounds creation/lookup without throttling reconnects or impacting current game state', async () => {
    const f=await fixture({createLimit:1,lookupLimit:2}); const a=await f.client(), b=await f.client();
    const host=await create(a);const code=host.view.code;
    expect(await b.emitWithAck('room:create',{name:'Боб'})).toMatchObject({ok:false,code:'RATE_LIMITED'});
    await join(b,code);
    expect(await a.emitWithAck('room:peek',{code})).toMatchObject({ok:true});
    expect(await a.emitWithAck('room:peek',{code})).toMatchObject({ok:false,code:'RATE_LIMITED'});
    expect(await a.emitWithAck('room:resume',{code,token:host.token})).toMatchObject({ok:true});
    expect(await action(a,{type:'select',characterId:'harry'})).toEqual({ok:true});
  });
  it('replays the same host session when a create acknowledgement is lost, without consuming another room or granting a guest host rights', async () => {
    const f=await fixture({maxRooms:1,createLimit:1}); const a=await f.client(), b=await f.client();
    const host=await create(a);
    const retry=await create(a);
    expect(retry).toEqual(host);
    expect(await a.emitWithAck('room:create',{name:'Another host'})).toMatchObject({ok:false,code:'ALREADY_IN_ROOM'});
    await join(b,host.view.code);
    expect(await b.emitWithAck('room:create',{name:'Оля'})).toMatchObject({ok:false,code:'ALREADY_IN_ROOM'});
  });

  it('only accepts configured cross-origin browser clients, or the direct same origin', async () => {
    const f=await fixture({allowedOrigins:'https://games.example',renderExternalUrl:'https://guess.example'});
    const url=f.url+'/socket.io/?EIO=4&transport=polling';
    for (const origin of [f.url,'https://games.example','https://guess.example']) {
      const r=await fetch(url,{headers:{Origin:origin}}); expect(r.status).toBe(200);
      if(origin!==f.url)expect(r.headers.get('access-control-allow-origin')).toBe(origin);
      await r.text();
    }
    const no=await fetch(url,{headers:{Origin:'https://different.example'}});
    expect(no.status).toBe(403);
  });
});

describe('input contracts', () => {
  it('normalizes names and codes but rejects overlong, invalid and control text', () => {
    expect(playerName('  Моя  сова  ')).toBe('Моя сова');
    expect(playerName('x'.repeat(23))).toBeUndefined();
    expect(playerName('Сова\u202e')).toBeUndefined();
    expect(playerName(1)).toBeUndefined();
    expect(roomCode(' ab23cd ')).toBe('AB23CD');
    expect(roomCode('AB23CDwrong')).toBeUndefined();
    expect(roomCode('012345')).toBeUndefined();
  });
  it('validates deployment origins at startup, strips only the root slash, and rejects wildcards or an embedded path', () => {
    expect([...trustedOrigins(' https://example.com/, https://other.example ')]).toEqual(['https://example.com','https://other.example']);
    expect(()=>trustedOrigins('*')).toThrow(); expect(()=>trustedOrigins('https://example.com/path')).toThrow();
    expect(()=>trustedOrigins('https://me:password@example.com')).toThrow();
  });
});
