/**
 * Run against a local, already-running GuessWizard UI:
 * npm install --no-save --package-lock=false playwright  # optional, or set PLAYWRIGHT_MODULE
 * QA_URL=http://127.0.0.1:5175 node scripts/qa-e2e.mjs
 * CHROME_PATH optionally selects a local Chromium executable.
 * Screens and a redacted report go to QA_OUT or a new temporary directory.
 * Only real buttons/actions are used; wire data is observed, never injected.
 */
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as tick } from 'node:timers/promises';

const moduleName = process.env.PLAYWRIGHT_MODULE || 'playwright';
const { chromium } = await import(isAbsolute(moduleName) ? pathToFileURL(moduleName).href : moduleName);
const base = new URL(process.env.QA_URL || 'http://127.0.0.1:5175/');
assert(['localhost','127.0.0.1','[::1]'].includes(base.hostname), 'This creates two local test rooms. Use localhost.');
const out = process.env.QA_OUT || await mkdtemp(join(tmpdir(), 'guess-wizard-'));
await mkdir(out, {recursive:true});
console.log('QA screenshots:', out);
const report = { steps:[], layouts:[], consoles:[], failures:[], requests:[], ignoredCancelledRequests:0, sockets:{}, images:{}, passed:false };
const id = (p, key) => p.getByTestId(key);
const step = t => { report.steps.push(t); console.log('✓', t); };
const browser = await chromium.launch({headless:true, ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {})});
let all = [];
const noop = () => {};
const snapshotKeys = ['autoFilter','code','eliminated','history','ownSecret','pending','phase','players','result','round','self','turn'].sort();
const publicKeys = ['departed','name','online','ready','wantsRematch'].sort();
const sameKeys = (value, keys) => assert.deepEqual(Object.keys(value).sort(), keys);
async function until(check, label, timeout=10000) {
  const end=Date.now()+timeout;
  do {if(check()) return; await tick(40);} while(Date.now()<end);
  throw new Error('Timed out waiting for '+label);
}
function redactedError(s) {return String(s).replace(/[?&](?:token|sid)=[^ &]*/gi,'?redacted');}
async function player(name, width, height, reducedMotion='no-preference') {
  const ctx=await browser.newContext({viewport:{width,height}, reducedMotion, locale:'ru-RU', deviceScaleFactor:1});
  ctx.setDefaultTimeout(7500);
  const p=await ctx.newPage(); const states=[], replies=[], errs=[], closed=[]; const pstate={name,ctx,p,states,replies,errs,closed,ws:false};
  all.push(pstate);
  let frameCount=0;
  function collect(raw) {
    for(const frame of String(raw).split('\x1e')) {
      // Engine.IO '4' message, Socket.IO '2' event or '3' acknowledgement and optional id.
      if(!/^4[23]/.test(frame))continue;
      const i=frame.indexOf('['); if(i<0)continue;
      try {
        const a=JSON.parse(frame.slice(i));
        if(a[0]==='room:closed')closed.push(a[1]?.reason);
        const obj=a[0]==='room:update'?a[1]:(a[0]?.view||null);
        const ack=a[0];
        if(ack&&typeof ack==='object'&&typeof ack.ok==='boolean')replies.push({ok:ack.ok,code:ack.code});
        if(!obj)continue;
        sameKeys(obj,snapshotKeys);
        for(const v of Object.values(obj.players))sameKeys(v,publicKeys);
        if(obj.phase!=='finished')assert.equal(obj.result,null);
        if(obj.pending)sameKeys(obj.pending,['by','questionId']);
        states.push(obj);
        frameCount++;
      }catch(e){errs.push(redactedError(e));}
    }
  }
  p.on('websocket', ws=>{ if(!ws.url().includes('/socket.io/'))return; pstate.ws=true;ws.on('framereceived', f=>collect(f.payload));});
  p.on('response', async r=>{
    if(r.status()>=400)report.requests.push({name,path:new URL(r.url()).pathname,status:r.status()});
    if(r.url().includes('/socket.io/')&&r.request().method()==='GET'&&r.status()===200&&r.url().includes('transport=polling')){
      try {collect(await r.text());}catch{}
    }
  });
  p.on('requestfailed',r=>{
    const why=r.failure()?.errorText||'unknown';if(/ERR_ABORTED/.test(why)){report.ignoredCancelledRequests++;return;}
    report.requests.push({name,path:new URL(r.url()).pathname,error:why});
  });
  p.on('pageerror', e=>report.failures.push({name,error:redactedError(e)}));
  p.on('console', m=>{if(m.type()==='error')report.consoles.push({name,message:redactedError(m.text())});});
  pstate.latest=()=>states.at(-1);
  pstate.wait=(pred,label)=>until(()=>pred(pstate.latest()),name+' '+label);
  pstate.count=()=>frameCount;
  return pstate;
}
async function ss(p, name, fullPage=false) {
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:join(out,name+'.png'),fullPage,animations:'disabled'});
}
async function layout(p,name) {
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const m=await p.evaluate(()=>({w:innerWidth,h:innerHeight,total:document.documentElement.scrollWidth,
    minWidth:Math.min(...Array.from(document.querySelectorAll('[data-testid^="card-"]')).map(el=>el.getBoundingClientRect().width))}));
  assert(m.total<=m.w+1, name+' horizontal overflow '+JSON.stringify(m));
  if(Number.isFinite(m.minWidth))assert(m.minWidth>=55, name+' portrait tile too small '+JSON.stringify(m));
  report.layouts.push({name,...m});
}
async function images(p,name) {
  const cards=id(p,/^card-/); await cards.first().waitFor();
  assert.equal(await cards.count(),24,name+' character count');
  for (const card of await cards.all()) await card.scrollIntoViewIfNeeded();
  const arts=await cards.evaluateAll(async rows=>Promise.all(rows.map(async el=>{
    const img=el.querySelector('img');if(!img)return null;
    // Scrolling above lets native lazy loading run like a user inspecting the board.
    await img.decode();
    return {src:new URL(img.currentSrc).pathname,w:img.naturalWidth,h:img.naturalHeight,name:el.innerText.trim(),label:el.getAttribute('aria-label')||img.alt};
  })));
  assert(arts.every(a=>a&&a.w>=128&&a.h>=128&&(a.label||a.name)), name+' missing/small/unlabelled portrait');
  assert.equal(new Set(arts.map(a=>a.src)).size,24, name+' repeated image URL');
  report.images[name]={count:arts.length,unique:new Set(arts.map(a=>a.src)).size,minDimension:Math.min(...arts.map(a=>Math.min(a.w,a.h)))};
}
async function openHome(p){await p.goto(base.href);await id(p,'create-room').waitFor();}
async function enter(x,which,name,code) {
  const {p}=x;

  await id(p,'player-name').fill(name);
  if(which==='join')await id(p,'room-code-input').fill(code);
  if(which==='invite')assert.equal((await id(p,'room-code-input').inputValue()).toUpperCase(),code);
  await id(p,which==='create'?'create-room':'join-room').click();
}
async function select(x,characterId) {
  await id(x.p,'card-'+characterId).click();
  await id(x.p,'confirm-secret').click();
  await x.wait(s=>s?.ownSecret===characterId,'own secret chosen');
}
async function mark(x,c) {await id(x.p,'card-'+c).click();await id(x.p,'toggle-character').click();}
async function guess(x,c,cancelFirst=false) {
  await id(x.p,'card-'+c).click(); await id(x.p,'guess-character').click();
  await id(x.p,'confirm-guess').waitFor();
  if(cancelFirst){await x.p.getByRole('button',{name:'Пока не угадывать'}).click();assert.equal(x.latest().phase,'playing');
    if(!await id(x.p,'guess-character').isVisible()){await id(x.p,'card-'+c).click();}
    await id(x.p,'guess-character').click();}
  await id(x.p,'confirm-guess').click();
}
async function leave(x){
  const btn=id(x.p,'leave-room');if(await btn.isVisible()){await btn.click();await id(x.p,'confirm-leave').click();}
}
try{
  const a=await player('host',1440,960), b=await player('guest',390,844,'reduce'), c=await player('third',320,568);
  await openHome(a.p); await openHome(c.p);
  await a.p.setViewportSize({width:1487,height:1058}); await layout(a.p,'home native concept');
  await ss(a.p,'01-home-concept-1487'); await a.p.setViewportSize({width:1440,height:960});
  await ss(a.p,'01-home-desktop');await layout(c.p,'home 320');await ss(c.p,'02-home-320',true);
  const rules=a.p.getByRole('button',{name:'Как играть',exact:true}); await rules.focus(); await a.p.keyboard.press('Enter');
  await a.p.getByRole('dialog',{name:'Как играть'}).waitFor(); await a.p.keyboard.press('Escape');
  await a.p.getByRole('dialog').waitFor({state:'hidden'});
  // Keyboard activation (native controls; not a synthetic click).

  await id(a.p,'player-name').fill('Лисёнок');await id(a.p,'create-room').focus(); await a.p.keyboard.press('Enter');
  await a.wait(s=>s?.phase==='lobby','create');const code=a.latest().code;
  await a.p.waitForURL(u=>u.hash.includes(code));
  const invite=new URL(a.p.url());assert(invite.hash.includes(code),'Host shares reloadable room hash');
  await ss(a.p,'03-lobby-desktop');step('Created room using keyboard');
  await b.p.goto(invite.href);await enter(b,'invite','Совёнок',code);await b.wait(s=>s?.self==='p2','join invite');
  await a.wait(s=>s?.players.p2?.name==='Совёнок','second player joined');
  await enter(c,'join','Гость',code);
  await until(()=>c.replies.some(r=>!r.ok&&/FULL|UNAVAILABLE|JOIN/i.test(r.code||'')),'third client rejection');
  assert.equal(c.states.length,0,'third client received private view');
  const denied=await c.p.getByRole('alert').first().textContent();assert(denied?.trim(),'third sees a reason');
  step('Direct invite works; third client refused from code form');
  await images(a.p,'lobby');
  await select(a,'harry');await select(b,'luna');await a.wait(s=>s?.phase==='playing'&&s.turn==='p1','playing');
  await b.wait(s=>s?.phase==='playing','playing');
  assert(a.states.every(s=>s.ownSecret===null||s.ownSecret==='harry'));assert(b.states.every(s=>s.ownSecret===null||s.ownSecret==='luna'));
  await images(a.p,'game');
  for(const [w,h] of [[1440,960],[768,1024],[390,844],[320,568],[844,390]]) {
    await b.p.setViewportSize({width:w,height:h}); await layout(b.p,'playing '+w+'x'+h);
    await b.p.evaluate(()=>scrollTo(0,0)); await ss(b.p,'04-game-'+w,true);
  }
  await b.p.setViewportSize({width:390,height:844});await ss(a.p,'05-turn-desktop',true);
  await a.p.setViewportSize({width:1536,height:1024}); await layout(a.p,'game native concept'); await a.p.evaluate(()=>scrollTo(0,0)); await ss(a.p,'05-game-concept-1536');
  step('24 distinct decoded portraits; 320/mobile/tablet/desktop/landscape fit');
  await mark(a,'hagrid');await a.wait(s=>s?.eliminated.includes('hagrid'),'private mark');
  assert(!b.latest().eliminated.includes('hagrid'));
  await id(a.p,'ask-question').click();await id(a.p,'question-glasses').click();
  await b.wait(s=>s?.pending?.questionId==='glasses','got question');
  const guestBefore=b.count(); await b.p.reload();
  await until(()=>b.count()>guestBefore&&b.latest()?.pending?.questionId==='glasses'&&b.latest()?.ownSecret==='luna','guest resumed pending question');
  await id(b.p,'answer-yes').click();await until(()=>b.replies.some(q=>q.code==='ANSWER_MISMATCH'),'wrong answer rejected');
  assert.equal(a.latest().pending.questionId,'glasses');
  assert((await b.p.getByRole('alert').first().textContent())?.trim(),'wrong answer has visible explanation');
  await ss(b.p,'06-answer-390');
  await id(b.p,'answer-no').click();
  await a.wait(s=>s?.turn==='p2'&&s.history.some(e=>e.questionId==='glasses'&&e.answer===false),'visible correct answer');
  assert(a.latest().eliminated.includes('harry')&&!a.latest().eliminated.includes('luna'));
  assert.equal(b.latest().eliminated.length,0);
  step('Question answered by actual opponent; incorrect response rejected; automatic marks only from public answer');
  const marks=a.latest().eliminated.slice().sort(), before=a.count();
  await a.p.reload();await until(()=>a.count()>before&&a.latest()?.ownSecret==='harry'&&a.latest().turn==='p2','host resume');
  assert.deepEqual(a.latest().eliminated.slice().sort(),marks);
  let remaining=a.latest().eliminated.length;
  await id(a.p,'auto-filter').focus(); await a.p.keyboard.press('Space');await a.wait(s=>s?.autoFilter===false,'auto off');
  assert(a.latest().eliminated.includes('hagrid')&&a.latest().eliminated.length<remaining);
  await mark(a,'hagrid');await a.wait(s=>!s?.eliminated.includes('hagrid'),'manual unmark');
  await id(a.p,'auto-filter').focus(); await a.p.keyboard.press('Space');await a.wait(s=>s?.autoFilter===true&&s.eliminated.includes('harry'),'auto restored');
  step('Reload restores own secret, turn, history, private marks; auto/manual filters round-trip');
  await guess(b,'ron',true);
  await a.wait(s=>s?.turn==='p1'&&s.history.some(e=>e.kind==='guess'&&!e.correct&&e.characterId==='ron'),'wrong guess loses turn');
  await guess(a,'luna');await b.wait(s=>s?.phase==='finished','game won');await a.wait(s=>s?.phase==='finished','game won');
  for(const x of [a,b]){assert.deepEqual(x.latest().result.secrets,{p1:'harry',p2:'luna'});assert.equal(x.latest().result.winner,'p1');}
  await ss(b.p,'07-result-390',true);await ss(a.p,'08-result-desktop',true);
  step('Wrong guess passes turn; correct guess reveals both characters and outcome');
  await id(a.p,'rematch').click();await b.wait(s=>s.players.p1?.wantsRematch,'rematch requested');
  await id(b.p,'rematch').click();await a.wait(s=>s?.round===2&&s.phase==='lobby','new round');
  for(const x of [a,b]){await x.wait(s=>s?.round===2,'second round');assert.equal(x.latest().ownSecret,null);assert.equal(x.latest().history.length,0);assert.equal(x.latest().eliminated.length,0);}
  await select(a,'draco');await select(b,'ron');await b.wait(s=>s?.turn==='p2','alternate starter');
  await leave(b);await a.wait(s=>s?.phase==='finished'&&s.result?.reason==='left','explicit departure');
  await leave(a);step('Mutual rematch clears private information, alternates starting seat; explicit leave ends the match');
  await openHome(a.p); await enter(a,'create','Лисёнок'); await a.wait(s=>s?.code!==code&&s?.phase==='lobby','second room created');
  const code2=a.latest().code;
  await openHome(c.p); await enter(c,'join','Гость',code2); await c.wait(s=>s?.code===code2&&s.self==='p2','positive code join');
  await leave(c);await until(()=>a.closed.includes('left'),'unused lobby closed');
  step('A second fresh room can be joined successfully by typing its code, without an invite');
  for(const x of [a,b,c]){
    const initial={p1:'harry',p2:'luna'}, rematch={p1:'draco',p2:'ron'};
    for(const s of x.states.filter(s=>s.code===code&&s.phase!=='finished')) {
      assert(s.ownSecret===null||s.ownSecret===(s.round===1?initial:rematch)[s.self], 'wrong player secret in private view');
      assert.equal(s.result,null,'pre-reveal result');
    }
    assert.deepEqual(x.errs,[]);report.sockets[x.name]={personalViews:x.count(),websocket:x.ws,ownSecretAllowlist:true};}
  const bad=[...report.consoles,...report.requests,...report.failures];assert.deepEqual(bad,[],'Browser/network errors');
  report.passed=true;
} catch(e) {
  report.failure=redactedError(e.stack||e);
  for(const {p,name} of all){await ss(p,'FAIL-'+name).catch(noop);}
  console.error(report.failure);
  process.exitCode=1;
} finally {
  if(!report.passed) for(const x of all){
    if(x.latest()&&await id(x.p,'leave-room').isVisible().catch(()=>false)) {
      await x.p.keyboard.press('Escape').catch(noop);
      await leave(x).catch(noop);
    }
  }
  for(const x of all){await x.ctx.close().catch(noop);}
  await browser.close(); await writeFile(join(out,'report.json'),JSON.stringify(report,null,2));
}
