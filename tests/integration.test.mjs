import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { createFamilyServer } from '../server/app.mjs';

const requireBingo = createRequire(new URL('../games/bingo/package.json', import.meta.url));
const requireBattle = createRequire(new URL('../games/battleship/server/package.json', import.meta.url));
const { io } = requireBingo('socket.io-client');
const { WebSocket } = requireBattle('ws');
const trusted = 'https://family.example.test';

function observer(socket) {
  let latest;
  const pending = new Set();
  socket.on('room:update', room => {
    latest = room;
    for (const waiter of pending) {
      if (waiter.predicate(room)) { clearTimeout(waiter.timer); pending.delete(waiter); waiter.resolve(room); }
    }
  });
  return {
    wait(predicate) {
      if (latest && predicate(latest)) return Promise.resolve(latest);
      return new Promise((resolve, reject) => {
        const waiter = {predicate, resolve, timer: setTimeout(() => {pending.delete(waiter); reject(new Error('room state timed out'));},4000)};
        pending.add(waiter);
      });
    }
  };
}
async function engineClient(base, game, transports, clients) {
  const socket = io(base, {path: '/' + game + '/socket.io/', autoConnect: false, forceNew: true,
    transports, reconnection: false, timeout: 3500, extraHeaders: {Origin: trusted}});
  clients.add(socket);
  const state = observer(socket);
  await new Promise((resolve,reject) => socket.once('connect',resolve).once('connect_error',reject).connect());
  return {socket, state};
}
async function event(client, name, payload = {}) {
  const result = await client.socket.timeout(4000).emitWithAck(name,payload);
  assert.equal(result.ok,true, name + ': ' + JSON.stringify(result));
  return result;
}
async function bingoRound(base, clients) {
  const a = await engineClient(base,'bingo',['websocket'],clients);
  const b = await engineClient(base,'bingo',['polling'],clients);
  const created = await event(a,'room:create',{name:'Integration A',theme:'new-year'});
  const joined = await event(b,'room:join',{code:created.room.code,name:'Integration B',supportsNewYear:true});
  assert.equal(joined.room.theme,'new-year');
  const bySlot = new Map(created.room.players.map(p => [p.slot,a]));
  bySlot.set(joined.room.players.find(p=>p.id === joined.playerId).slot,b);
  await event(a,'room:ready',{ready:true}); await event(b,'room:ready',{ready:true});
  let room = await a.state.wait(r=>r.phase==='playing');
  for(let i=0;room.phase==='playing'&&i<36;i++) {
    const next = room.drawn.length+1;
    await event(bySlot.get(room.turn),'game:draw');
    room = await a.state.wait(r=>r.drawn.length === next);
    if(room.searchEndsAt!==null) {
      for(const player of room.players.filter(p=>room.lastMove.hit[p.slot])) {
        await event(bySlot.get(player.slot),'game:mark',{itemId:room.lastMove.itemId});
      }
      room = await a.state.wait(r=>r.drawn.length===next && r.searchEndsAt===null);
    }
  }
  assert.equal(room.phase,'finished');
  const finalB = await b.state.wait(r=>r.phase==='finished');
  assert.equal(room.winner,finalB.winner);
  await event(a,'room:leave',{code:room.code,token:created.token});
  await event(b,'room:leave',{code:room.code,token:joined.token});
  return {draws:room.drawn.length,winner:room.winner};
}
function rawClient(base, rawClients) {
  const ws = new WebSocket(base.replace('http:','ws:')+'/battleship/socket',{origin:trusted,handshakeTimeout:3500});
  rawClients.add(ws);
  const queue=[], pending=new Set();
  ws.on('error',()=>{});
  ws.on('message', bytes=>{
    const data=JSON.parse(String(bytes));
    const waiter=[...pending].find(w=>w.type===data.type);
    if(waiter) {pending.delete(waiter);clearTimeout(waiter.timer);waiter.resolve(data);} else queue.push(data);
  });
  return {
    ws,
    send(msg){ws.send(JSON.stringify(msg));},
    receive(type){
      const offset=queue.findIndex(m=>m.type===type);
      if(offset!==-1) return Promise.resolve(queue.splice(offset,1)[0]);
      return new Promise((resolve,reject)=>{
        const waiter={type,resolve,timer:setTimeout(()=>{pending.delete(waiter);reject(new Error('WS '+type+' timed out'));},4000)};
        pending.add(waiter);
      });
    }
  };
}
async function battleRound(base, rawClients) {
  let a=rawClient(base,rawClients), b=rawClient(base,rawClients);
  const first=await a.receive('connected'); await b.receive('connected');
  a.send({type:'create_room'});
  const {code}=await a.receive('room_created');
  b.send({type:'join_room',code}); await b.receive('room_joined'); await a.receive('opponent_joined');
  a.send({type:'place_ships'}); b.send({type:'place_ships'});
  await a.receive('ships_placed'); const placement=await b.receive('ships_placed');
  assert.equal((await a.receive('game_start')).currentTurn,first.playerId);
  await b.receive('game_start');
  const positions=placement.ships.flatMap(ship=>ship.positions);
  assert.equal(positions.length,20);
  for(let index=0;index<positions.length;index++){
    const {row,col}=positions[index];
    a.send({type:'shoot',row,col});
    const result=await a.receive('shot_result');
    assert.equal(result.result.hit,true);
    assert.deepEqual(await b.receive('shot_result'),result);
    if(index!==positions.length-1){
      assert.equal((await a.receive('turn_change')).currentTurn,first.playerId);
      await b.receive('turn_change');
    }
    if(index===0){
      const closed=once(a.ws,'close'); a.ws.close(); await closed; await b.receive('opponent_disconnected');
      a=rawClient(base,rawClients); await a.receive('connected');
      a.send({type:'reconnect',code,oldPlayerId:first.playerId,resumeToken:first.resumeToken});
      const restored=await a.receive('reconnected');
      assert.equal(restored.currentTurn,first.playerId);
      assert.equal(restored.myShotCount,1);
      await b.receive('opponent_reconnected');
    }
  }
  assert.equal((await a.receive('game_over')).winner,'host');
  assert.equal((await b.receive('game_over')).winner,'host');
  a.send({type:'leave_room'}); await b.receive('opponent_left');
  return {hits:20,winner:'host'};
}
async function wizardRound(base,clients) {
  const a=await engineClient(base,'wizard',['polling','websocket'],clients);
  const b=await engineClient(base,'wizard',['websocket'],clients);
  const created=await event(a,'room:create',{name:'Wizard A'});
  const joined=await event(b,'room:join',{code:created.view.code,name:'Wizard B'});
  await event(a,'game:action',{type:'select',characterId:'harry'});
  await event(b,'game:action',{type:'select',characterId:'ron'});
  let view=await a.state.wait(r=>r.phase==='playing');
  const active=view.turn===created.view.self?a:b;
  const other=active===a?b:a;
  const target=active===a?'ron':'harry';
  await event(active,'game:action',{type:'ask',questionId:'glasses'});
  await other.state.wait(r=>r.pending?.questionId==='glasses');
  const answer=target==='harry';
  await event(other,'game:action',{type:'answer',yes:answer});
  view=await a.state.wait(r=>r.history.length===1 && !r.pending);
  const resumed=await engineClient(base,'wizard',['websocket'],clients);
  const restored=await event(resumed,'room:resume',{code:created.view.code,token:created.token});
  assert.equal(restored.view.ownSecret,'harry');
  assert.equal(restored.view.history.length,1);
  const winner=view.turn===created.view.self?resumed:b;
  const secret=winner===resumed?'ron':'harry';
  await event(winner,'game:action',{type:'guess',characterId:secret});
  const result=await resumed.state.wait(r=>r.phase==='finished');
  assert.equal(result.result.reason,'guess');
  assert.equal(result.result.winner,winner===resumed?created.view.self:joined.view.self);
  await event(resumed,'room:leave'); await event(b,'room:leave');
  return {winner:result.result.winner,reason:result.result.reason};
}

test('one public HTTP port, exact assets/invites, origin rejection and isolated simultaneous full rounds', {timeout:30000}, async t=>{
  const family=await createFamilyServer({production:true,allowedOrigins:trusted+' ,http://192.168.1.10:3010',bingoOptions:{searchWindowMs:1500}});
  const clients=new Set(), rawClients=new Set();
  t.after(async()=>{
    for(const c of clients)c.disconnect();
    for(const ws of rawClients)ws.terminate();
    await family.close();
  });
  const ready=once(family.httpServer,'listening');
  family.httpServer.listen(0,'127.0.0.1'); await ready;
  const base='http://127.0.0.1:'+family.httpServer.address().port;
  const games=['bingo','battleship',...(family.wizard?['wizard']:[])];
  assert.equal(family.bingo.httpServer.listening,false);
  if(family.wizard)assert.equal(family.wizard.httpServer.listening,false);
  const health=await fetch(base+'/health').then(r=>r.json());
  assert.deepEqual(health,{ok:true,games});
  const get=path=>fetch(base+path,{headers:{accept:'text/html'},redirect:'manual'});
  const hub=await get('/');assert.equal(hub.status,200);
  const html=await hub.text();
  for(const name of games){
    assert.ok(html.includes('href="/'+name+'/"'));
    const redirect=await get('/'+name+'?test=1');
    assert.equal(redirect.status,308); assert.equal(redirect.headers.get('location'),'/'+name+'/?test=1');
    const page=await get('/'+name+'/'); assert.equal(page.status,200);
    const markup=await page.text();
    const script=markup.match(/<script\b[^>]*\bsrc="([^"]+)"/i)?.[1];
    assert.ok(script,'missing JS for '+name);
    const asset=await fetch(new URL(script,base+'/'+name+'/'));
    assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/javascript/);
    const js=await asset.text();
    assert.ok(js.includes(name==='battleship'?'/battleship/socket':'/'+name+'/socket.io/'),'wrong transport '+name);
    assert.equal((await get('/'+name+'/assets/missing.webp')).status,404);
  }
  assert.equal((await get('/bingo/room/ABCDE')).status,200);
  assert.equal((await get('/battleship/game/ABC123')).status,200);
  assert.equal((await fetch(base+'/socket.io/?EIO=4&transport=polling')).status,404);
  assert.equal((await fetch(base+'/battleship/socket')).status,404);
  for(const game of ['bingo',...(family.wizard?['wizard']:[])]){
    const denied=await fetch(base+'/'+game+'/socket.io/?EIO=4&transport=polling',{headers:{Origin:'https://foreign.example'}});
    assert.equal(denied.status,403);
  }
  const rejected = new WebSocket(base.replace('http:','ws:')+'/battleship/socket',{origin:'https://foreign.example'});
  const rejection=await new Promise((resolve,reject)=>{rejected.on('unexpected-response',(_req,res)=>{res.resume();resolve(res.statusCode);}); rejected.on('error',reject);});
  assert.equal(rejection,403);
  const unknown = new WebSocket(base.replace('http:','ws:')+'/unknown',{origin:trusted});
  const missing=await new Promise((resolve,reject)=>{unknown.on('unexpected-response',(_req,res)=>{res.resume();resolve(res.statusCode);}); unknown.on('error',reject);});
  assert.equal(missing,404);
  const rounds=await Promise.all([bingoRound(base,clients),battleRound(base,rawClients),...(family.wizard?[wizardRound(base,clients)]:[])]);
  console.log('Concurrent finished rounds:',JSON.stringify(rounds));
});
