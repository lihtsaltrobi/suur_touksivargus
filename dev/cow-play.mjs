// B2206: pushing a sleeping cow over, on a DEBUG=1 server: node dev/cow-play.mjs --url http://127.0.0.1:8680 --out .debug/cow
//   [--mode keys|touch|pad] [--alone] [--at x,z] [--farm] [--size 960x540] [--renderer own|webgpu|webgl]
// Two pages of one world: one sneaks up to a sleeping cow of Vargamäe's herd (or the one nearest --at) and pushes with the hand of the mode,
// the other looks on; both must show the same cow in the same place and act. Invented players only.
// The film is dev/cow-film.mjs.
import {parseArgs} from 'node:util'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
const {values:o}=parseArgs({options:{url:{type:'string',default:'http://127.0.0.1:8680'},out:{type:'string',default:'.debug/cow'},mode:{type:'string',default:'keys'},alone:{type:'boolean'},at:{type:'string',default:'49284,35449'},farm:{type:'boolean'},
  size:{type:'string',default:'960x540'},renderer:{type:'string'},luck:{type:'string',default:'0'},time:{type:'string',default:'22:00'},side:{type:'string',default:'behind'},depth:{type:'string'},day:{type:'boolean'},walk:{type:'boolean'}}})
mkdirSync(o.out,{recursive:true});const {browser}=await launch({webgpu:!!o.renderer&&o.renderer!=='webgl'}),errors=[],touch=o.mode==='touch',pad=o.mode==='pad',[X,Z]=o.at.split(',').map(Number),size=touch?[844,390]:o.size.split('x').map(Number)
const wait=ms=>new Promise(r=>setTimeout(r,ms)),say=(...a)=>console.log(...a),must=(ok,text)=>{say(ok?'ok   ':'VIGA ',text);if(!ok)errors.push(text)}
async function enter(){
  const page=await open({newPage:async a=>{
    const c=await browser.newContext({...a,...touch?{hasTouch:true,isMobile:true}:{}})
    if(pad)await c.addInitScript(()=>{const b=Array.from({length:18},()=>({pressed:false,value:0}));window.__pad={id:'Controller (check)',connected:true,mapping:'standard',buttons:b,axes:[0,0,0,0],index:0};navigator.getGamepads=()=>[window.__pad]})
    return c.newPage()}},o.url,{size,season:'summer',time:o.time,weather:'clear',...o.renderer?{renderer:o.renderer}:{},'no-freeze':true,hud:true},'cow').then(r=>r.page||r)
  page.on('pageerror',e=>errors.push('leht: '+e.message));page.on('dialog',d=>d.dismiss())
  page.on('console',m=>{if(m.type()==='error'&&/threw/.test(m.text()))errors.push(m.text().slice(0,300))})
  await page.evaluate(async()=>{window.g=await import('./game.js');window.rules=await import('./cow-tip-rules.js')})
  return page
}
// The opening film comes some time after joining and takes the keys.
const film=page=>page.evaluate(()=>{if(window.__cut?.active?.())window.__cut.stop('play')})
const shot=(page,n)=>page.screenshot({path:o.out+'/'+o.mode+'-'+n+'.jpg',type:'jpeg',quality:88})
const there=(page,x,z)=>page.evaluate(async([x,z])=>{debug.teleport(x,z);for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));if(i>20&&debug.ready())break}},[x,z])
const face=(page,c)=>page.evaluate(c=>{g.p.a=Math.atan2(-(c.x-g.p.x),-(c.z-g.p.z));g.G.pitch=.12},c)
const tap=async(page,i)=>{for(const on of [true,false])await page.evaluate(([i,on])=>new Promise(r=>{window.__pad.buttons[i]={pressed:on,value:on?1:0};let n=0;const f=()=>++n>3?r():requestAnimationFrame(f);f()}),[i,on])}
const act=page=>touch?page.locator('#pad .act').first().tap():pad?tap(page,2):page.keyboard.press('KeyE')
const cows=page=>page.evaluate(()=>test.cowTip.cows(60))
const wish=(page,w)=>page.evaluate(([w,dark])=>{test.herds.wish(dark);test.cowTip.wish(w)},[w,!o.day])
const a=await enter(),b=o.alone?null:await enter(),both=[a,b].filter(Boolean)
for(const page of both){await page.waitForFunction(()=>window.__cut?.active?.(),null,{timeout:25000}).catch(()=>{});await film(page)}
const set={night:!o.day,luck:+o.luck,...o.depth?{depth:+o.depth}:{}}
// Lapitalu: the cow is the other page's (with --alone one's own), so its owner gets a note.
let near=[X,Z]
if(o.farm){
  set.depth??=.7
  const own=b||a,m=await a.evaluate(async()=>(await import('./farm-rules.js')).middle);near=[m.x-6,m.z+10.5]
  await there(own,m.x,m.z+3);await film(own);await wait(3000)
  const send=x=>own.evaluate(x=>g.net.send({farm:x}),x);await send({view:true});await wait(1200);await send({claim:0});await wait(1500);await send({buy:'lehm'});await wait(2500)
  must(await own.evaluate(()=>test.farm.view?.sets?.[0]?.animals?.some(a=>a.k==='lehm')),'lehm on Lapitalus olemas'+' '+await own.evaluate(()=>test.farm.error||''))
}
for(const [k,page] of both.entries()){await there(page,near[0]+(k?3:0),near[1]+(k?16:14));await film(page);await wish(page,set)}
await wait(6000)
// By day she grazes about and naps now and then.
if(o.farm)for(let i=0;i<280&&!(await cows(a)).some(c=>c.id.startsWith('talu')&&c.deep>0);i++)await wait(1000)
const l=(await cows(a)).filter(c=>!o.farm||c.id.startsWith('talu'));say(l.length+' lehma: '+l.map(c=>c.does+' '+c.deep.toFixed(2)).join(', '))
if(b){const m=await cows(b),far=Math.max(...l.map(c=>{const q=m.find(q=>q.id===c.id);return q?Math.hypot(q.x-c.x,q.z-c.z):99}));must(far<1.5,'mõlemal lehel lehmad samas kohas, vahe kuni '+far.toFixed(2)+' m')}
const c=l.filter(c=>c.deep>0).sort((x,y)=>y.deep-x.deep)[0]||l.filter(c=>c.does==='stand')[0];must(!!c,'magav lehm on olemas');if(!c){await browser.close();process.exit(1)}
say('lehm',JSON.stringify(c))
const at=(right,ahead)=>({x:c.x+Math.cos(c.a)*right-Math.sin(c.a)*ahead,z:c.z-Math.sin(c.a)*right-Math.cos(c.a)*ahead})
const from=o.side==='front'?at(1,8.5):o.side==='side'?at(8.5,-.3):at(.9,-8.5)
await a.evaluate(q=>debug.teleport(q.x,q.z),from);if(b)await b.evaluate(q=>debug.teleport(q.x,q.z),at(-7,3)),await face(b,c)
await face(a,c);await wait(2500);await film(a);await shot(a,'magab')
// Up to her at a stroll (CapsLock), or at the ordinary walk.
const goal=o.side==='side'?at(1.1,-.2):o.side==='front'?at(1,1.2):at(1,-.8)
if(!o.walk&&!touch&&!pad)await a.keyboard.press('CapsLock')
if(touch||pad){for(let i=0;i<140;i++){const d=await a.evaluate(q=>{const p=g.p,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),k=Math.min(1,.12/d);p.x+=dx*k;p.z+=dz*k;return d},goal);if(d<.15)break;await wait(50)}}
else{await a.keyboard.down('KeyW');for(let i=0;i<160;i++){const d=await a.evaluate(q=>{const p=g.p;p.a=Math.atan2(-(q.x-p.x),-(q.z-p.z));return Math.hypot(q.x-p.x,q.z-p.z)},goal);if(d<.45)break;await wait(50)}await a.keyboard.up('KeyW')}
await face(a,c);await wait(700);const close=await a.evaluate(()=>test.cowTip.close);say('kõrval',JSON.stringify(close))
const label=await a.evaluate(()=>g.G.action?.label);must(/Lükka/.test(label||''),'nupp: '+label);await shot(a,'korval')
for(const page of both)await film(page)
await act(a);await wait(700);await shot(a,'lykkab')
if(b){const seen=await b.evaluate(()=>test.cowTip.acts().map(a=>a.k));must(seen.includes('push')||seen.includes('over'),'teine leht näeb lükkamist: '+seen)}
await a.waitForFunction(()=>test.cowTip.acts().some(a=>a.k!=='push'),null,{timeout:9000}).catch(()=>{});let e=await a.evaluate(()=>test.cowTip.acts().find(a=>a.k!=='push'));say('tulemus',JSON.stringify(e));must(!!e&&e.k===(+o.depth===0||+o.luck>0?'nudge':'over'),'server otsustas: '+e?.k)
if(e?.k==='over'){
  // The same act at the same moments on both.
  for(const [t,name] of [[1.6,'kukub'],[2.6,'pikali'],[4.2,'lamab'],[7.2+e.lie,'touseb'],[8.6+e.lie,'jalul'],[10+e.lie,'jookseb']]){
    await a.waitForFunction(([at,t])=>g.net.now()>=at+t*1000,[e.at,t],{timeout:40000});const read=p=>p.evaluate(id=>{const s=test.cowTip.shown().find(s=>s.id===id);return s&&{...s,t:g.net.now()}},e.id)
    const [u,v]=await Promise.all(both.map(read));if(b)must(u&&v&&Math.hypot(u.x-v.x,u.z-v.z)<.7&&Math.abs(Math.abs(u.roll)-Math.abs(v.roll))<.5,name+': vahe '+(u&&v?Math.hypot(u.x-v.x,u.z-v.z).toFixed(2)+' m, kalle '+u.roll.toFixed(2)+'/'+v.roll.toFixed(2)+', ajavahe '+(v.t-u.t).toFixed(0)+' ms':JSON.stringify([!!u,!!v])));else say(name,JSON.stringify(u))
    await shot(a,name);if(b)await shot(b,name+'-teine')
  }
  await a.waitForFunction(()=>test.cowTip.farmer()?.said,null,{timeout:o.farm&&o.alone?3000:30000}).catch(()=>{});const f=await a.evaluate(()=>test.cowTip.farmer());must(o.farm&&o.alone?!f:!!f?.said,'taluperemees: '+JSON.stringify(f))
  if(f){await face(a,f);await wait(500);await shot(a,'taluperemees')}
  e=await a.evaluate(()=>test.cowTip.acts().find(a=>a.k==='over'))
  await a.evaluate(()=>test.nature.ask('beast'));await wait(800);const book=await a.evaluate(()=>test.nature.view('beast')?.seen);must(book?.['lehm:ümber']?.n>=1,'raamatus on lehm kirjas: '+JSON.stringify(book))
}else await wait(1500),await shot(a,'myks')
say(errors.length?'VEAD: '+errors.join(' | '):'KORRAS');await browser.close();process.exit(errors.length?1:0)
