// B2100, B2103: watching from the first bird (--book beast: animal) to the book, on a DEBUG=1 server: node dev/birds-play.mjs --url http://127.0.0.1:8570 --out .debug/play [--mode keys|touch|pad] [--book beast]
// Two friends in the park: one looks, both have it; the hint that there is a book; the society's house in Tartu with real presses:
// the book, a hint, the phone; then the rest of the kinds are given (test server) and the prizes fetched. Invented players only.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import * as N from '../public/nature-rules.js'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8570'},out:{type:'string',default:'.debug/play'},mode:{type:'string',default:'keys'},alone:{type:'boolean'},book:{type:'string',default:'bird'}}})
const beast=o.book==='beast',S=N.books[o.book],{places,kinds}=S.rules,first=beast?'orav':'tuvi'
mkdirSync(o.out,{recursive:true});const {browser}=await launch(),errors=[],touch=o.mode==='touch',pad=o.mode==='pad',q=places.find(q=>q.kind===first)
const wait=ms=>new Promise(r=>setTimeout(r,ms)),say=(...a)=>console.log(...a),must=(ok,text)=>{say(ok?'ok   ':'VIGA ',text);if(!ok)errors.push(text)}
async function enter(){
  const page=await open({newPage:async a=>{
    const c=await browser.newContext({...a,...touch?{hasTouch:true,isMobile:true}:{}})
    if(pad)await c.addInitScript(()=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));window.__pad={id:'Controller (check)',connected:true,mapping:'standard',buttons:b,axes:[0,0,0,0],index:0};navigator.getGamepads=()=>[window.__pad]})
    return c.newPage()}},o.url,{size:touch?[844,390]:[1100,620],season:'summer',time:'13:00',weather:'clear','no-freeze':true,hud:true},'birds').then(r=>r.page||r)
  page.on('pageerror',e=>errors.push('leht: '+e.message));page.on('dialog',d=>d.dismiss())
  await page.evaluate(async book=>{window.g=await import('./game.js');window.wild=test[book==='beast'?'beasts':'birds'];window.sleep=ms=>new Promise(r=>setTimeout(r,ms));window.settle=async()=>{for(let i=0;i<240;i++){await sleep(250);if(debug.ready()&&!debug.landing&&!test.loading?.active)return}};wild.pin(13,'summer')},o.book)
  return page
}
// The opening film comes about 16 s after joining: waited for, so that it does not fall into the middle of the play.
const film=async page=>{for(let i=0;i<6&&await page.evaluate(()=>window.__cut?.active?.());i++){await page.keyboard.down('Escape');await wait(2600);await page.keyboard.up('Escape');await wait(400)}}
const shot=(page,n)=>page.screenshot({path:o.out+'/'+o.mode+'-'+n+'.jpg',type:'jpeg',quality:86}),view=page=>page.evaluate(b=>test.nature.view(b),o.book)
const money=page=>page.evaluate(()=>g.stats.money)
const go=async(page,x,z)=>{await page.evaluate(async([x,z])=>{debug.teleport(x,z);await settle()},[x,z]);await film(page);await wait(2500)}
// Held for some pictures, not for a time: a slow computer's page looks at the controller once a picture.
const tap=async(page,i)=>{for(const on of [true,false])await page.evaluate(([i,on])=>new Promise(r=>{window.__pad.buttons[i]={pressed:on,value:on?1:0};let n=0;const f=()=>++n>3?r():requestAnimationFrame(f);f()}),[i,on]);await wait(120)}
// The binoculars by the hand of this mode; on a controller they are in ☰ → Tegevused, whose list the tests hold.
async function bino(page){
  if(touch){const b=page.locator('button',{hasText:'Kiikar'}).first();if(await b.count()){await b.tap();return}say('no Kiikar button');errors.push('Kiikar puudub')}
  await page.keyboard.press('Digit8')
}
async function act(page){
  if(touch)return page.locator('#pad .act').first().tap()
  if(pad)return tap(page,2)
  await page.keyboard.press('KeyE')
}
async function pick(page,re){await page.waitForFunction(()=>document.querySelector('#choose button'),null,{timeout:15000});await wait(900);const b=page.locator('#choose button',{hasText:re}).first();if(!await b.count())return false;
  if(pad){const n=await page.evaluate(re=>[...document.querySelectorAll('#choose button')].filter(b=>b.offsetParent).findIndex(b=>new RegExp(re).test(b.textContent)),re.source);const at=await page.evaluate(()=>[...document.querySelectorAll('#choose button')].filter(b=>b.offsetParent).findIndex(b=>b.classList.contains('on')||b===document.activeElement));for(let i=at;i<n;i++)await tap(page,13);for(let i=at;i>n;i--)await tap(page,12);await tap(page,0)}
  else if(touch)await b.tap();else await b.click()
  await wait(1300);return true}
async function look(page){
  const aim=()=>page.evaluate(id=>{const b=wild.spots(id)?.find(b=>b.visible);if(!b)return;const dx=b.x-g.p.x,dz=b.z-g.p.z,d=Math.hypot(dx,dz);g.p.a=Math.atan2(-dx,-dz);g.G.pitch=.126-Math.atan2(b.y+.15-(g.p.y+1.6),d);return wild.held},q.id)
  let half=false;for(let i=0;i<90;i++){const h=await aim();if(h&&!half&&h.t>.6){half=true;await shot(page,'hold')}if(h?.done)return true;await wait(70)}return false
}
const a=await enter(),b=o.alone?null:await enter()
for(const page of [a,b])if(page){await page.waitForFunction(()=>window.__cut?.active?.(),null,{timeout:25000}).catch(()=>{});await film(page)}
await go(a,q.x+16,q.z);if(b)await go(b,q.x+18,q.z+3)
await wait(5000);await shot(a,'flock');const before=await money(a)
if(!o.alone)must(await a.evaluate(async id=>{const s=wild.spots(id);return !!s},q.id),'loomad on platsil')
if(b){const [m,n]=await Promise.all([a,b].map(p=>p.evaluate(id=>wild.spots(id),q.id)));const far=m&&n&&Math.max(...m.map((s,i)=>Math.hypot(s.x-n[i].x,s.z-n[i].z)));must(far<1.5,'mõlemal on loomad samas kohas, vahe kuni '+far?.toFixed(2)+' m')}
await bino(a);await wait(400);must(await a.evaluate(()=>!!g.G.bino),'kiikar on silme ees');must(await look(a),'loom püsib pildis');await wait(1500);await shot(a,'seen')
let v=await view(a);must(v?.seen[first]?.n===1,'server luges looma');must(await money(a)===before+kinds[first].pay,'esimese korra tasu '+(await money(a)-before))
if(b){const w=await view(b);must(w?.seen[first]?.n===1,'sõber sai sama looma')}
await act(a);await wait(4200);await shot(a,'lead');must(await pick(a,/Märgi kaardile/),'vihje raamatu kohta tuli');must(await a.evaluate(()=>!!g.w.trip?.goal),'selts on kaardil')
// Running at them.
await a.evaluate(q=>{debug.teleport(q.x+1,q.z+1)},q);await wait(2600);await shot(a,'flee');must(await a.evaluate(id=>!!wild.here.get(id)?.fled,q.id),beast?'peale tulija eest jooksevad ära':'peale tulija ees lendavad ära')
// The society in Tartu, or the kiosk at the zoo's gate.
if(beast)await kiosk();else await society()
async function kiosk(){
  const F=S.seller;await go(a,F.x+7,F.z-9);await a.evaluate(({x,z})=>{const p=g.p;p.a=Math.atan2(-(x-p.x),-(z-p.z));g.G.pitch=.1},await a.evaluate(()=>test.natureKiosk.at));await wait(2500);await shot(a,'house');must(await a.evaluate(()=>!!test.natureKiosk.hut),'putka seisab')
  await go(a,F.x,F.z);await a.evaluate(({x,z})=>{const p=g.p;p.a=Math.atan2(-(x-p.x),-(z-p.z));g.G.pitch=.1},await a.evaluate(()=>test.natureKiosk.at));await wait(1200);const label=await a.evaluate(()=>g.G.action?.label);must(/Mägra-Mihkel/.test(label||''),'luuk: '+label);await act(a);await wait(900);await shot(a,'desk')
}
async function society(){
const step=await a.evaluate(()=>test.natureRoom.step);await go(a,step.x,step.z);await a.evaluate(s=>{const w=test.w;w.warp?.(s.x,s.z,0)},step).catch(()=>{});await wait(1800);await shot(a,'house')
const door=await a.evaluate(()=>g.G.action?.label);must(/Linnusilma/.test(door||''),'uks: '+door);await act(a)
await a.waitForFunction(()=>g.w.game?.id==='linnuselts',null,{timeout:20000});await wait(1200);await shot(a,'room')
await a.evaluate(()=>{const p=g.w.p||g.p;p.x=-1.4;p.z=-.6;p.a=0});await wait(900);await act(a);await wait(900);await shot(a,'desk')
}
const m0=await money(a);must(await pick(a,beast?/Osta Loomaraamat/:/Osta Linnuraamat/),'raamatut müüakse');v=await view(a);must(v.own&&await money(a)===m0-15,'raamat käes, makstud €'+(m0-await money(a)))
must(await pick(a,/Küsi vihjet/),'vihjeid müüakse');await shot(a,'hint');v=await view(a);must(v.hints.length===1&&!v.seen[v.hints[0]],'vihje nägemata liigist: '+v.hints)
await a.keyboard.press('Escape');await wait(600)
await a.evaluate(b=>{g.phoneApp.toggle();g.phoneApp.use(b)},o.book);await wait(1500);await shot(a,'phone');const text=await a.evaluate(b=>test.nature.text(b),o.book);must(/Ostetud vihjed/.test(text)&&text.includes(N.cap(kinds[first].name)),'raamat telefonis')
await a.evaluate(([b,n])=>[...document.querySelectorAll('#'+b+'App button')].find(b=>b.textContent.includes(n))?.click(),[o.book,N.cap(kinds[first].name)]);await wait(900);await shot(a,'page')
await a.evaluate(()=>{g.phoneApp.toggle()});await wait(500)
say(errors.length?'VEAD: '+errors.join(' | '):'KORRAS');await browser.close();process.exit(errors.length?1:0)
