// B2205: the voice chat between two players, listened to: two pages in one browser with a made-up microphone (a tone), and what is
// measured is the sound where it enters the listener's game. About a minute and a half once the city is up.
//   node dev/voice-check.mjs [--port 9130] [--shots dir]
// 1 the direct line: sound, delay, bandwidth, silence when the key is up and a microphone that is shut; 2 the direct line made impossible
// (no candidates, as between two strict networks): the server carries the voice; 3 one that falls while somebody talks, and one that
// comes up late: never two at once; 4 a listener who walks out of earshot, and one whose sound is off; 5 the key while the city
// loads, a keyup that never comes, a refused microphone; 6 the try of the microphone in the settings.
// Not seen here: real networks, a real microphone, phones, Safari and Firefox.
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {parseArgs} from './shots-rules.mjs'

const arg=(name,or)=>{const i=process.argv.indexOf('--'+name);return i<0?or:process.argv[i+1]}
const port=arg('port','9130'),url='http://127.0.0.1:'+port,dir=arg('shots',''),sleep=ms=>new Promise(r=>setTimeout(r,ms))
if(dir)mkdirSync(dir,{recursive:true})
const {browser}=await launch()
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,DEBUG:'1',PORT:port,GRAFFITI_DB:':memory:',APARTMENT_DB:':memory:'},stdio:'ignore'})
for(let i=0;i<100&&!await fetch(url).then(r=>r.ok,()=>false);i++)await sleep(300)
const bad=[]
const check=(ok,what,more='')=>{console.log(ok?'  korras ':'  VIGA   ',what,more);if(!ok)bad.push(what)}

// In the page before the game: the microphone, a switch that takes away a line's candidates, and a count of what comes in by the socket.
const init=()=>{
  const T=globalThis.T_={block:false,late:0,refuse:false,pcs:[],bytes:0,packets:0,asked:0}
  const P=RTCPeerConnection
  globalThis.RTCPeerConnection=class extends P{
    constructor(o){super(T.block?{...o,iceServers:[],iceTransportPolicy:'relay'}:{...o,iceServers:[]});T.pcs.push(this);this.wait=T.late}
    async setRemoteDescription(d){if(this.wait)await new Promise(r=>setTimeout(r,this.wait));return super.setRemoteDescription(d)}
  }
  const S=WebSocket
  globalThis.WebSocket=class extends S{constructor(...a){super(...a);this.addEventListener('message',e=>{if(typeof e.data!=='string'){T.bytes+=e.data.byteLength;T.packets++}})}}
  let c=null
  T.loud=on=>{T.gain.gain.value=on?.3:0;return performance.timeOrigin+performance.now()}
  const get=async()=>{
    T.asked++;if(T.refuse)throw new DOMException('no','NotAllowedError')
    if(!c){c=new globalThis.AudioContext();T.gain=c.createGain();const o=c.createOscillator();o.frequency.value=440;o.connect(T.gain);o.start();T.gain.gain.value=.3;await c.resume()}
    const d=c.createMediaStreamDestination();T.gain.connect(d);T.stream=d.stream;return d.stream
  }
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:get,addEventListener(){},enumerateDevices:async()=>[{kind:'audioinput',deviceId:'a',label:T.asked?'Peakomplekti mikrofon (1a2b:3c4d)':''},{kind:'audioinput',deviceId:'b',label:T.asked?'Kaamera':''}]},configurable:true})
}
async function join(name){
  const s=await open({newPage:async a=>(await browser.newContext(a)).newPage()},url,{...parseArgs(['--at','0,0']),size:[1000,600],hud:true,'no-freeze':true,init},name),q=s.page
  q.on('pageerror',e=>{console.log(name,'VIGA',e.message);bad.push(e.message)})
  await q.evaluate(async()=>{window.g=await import('./game.js')
    // The loudness of what the listener's game gets from a talker by one way or the other, in windows of 5 ms.
    const meters=new Map(),box=new Float32Array(256)
    T_.level=id=>{const n=test.voice.nodes(id);if(!n)return 0;let m=meters.get(n);if(!m){m=n.ctx.createAnalyser();m.fftSize=256;n.pan.connect(m);meters.set(n,m)}m.getFloatTimeDomainData(box);let s=0;for(const x of box)s+=x*x;return Math.sqrt(s/256)}
    T_.over=async(id,ms)=>{let most=0,sum=0,n=0;const end=performance.now()+ms;while(performance.now()<end){const v=T_.level(id);most=Math.max(most,v);sum+=v;n++;await new Promise(r=>setTimeout(r,10))}return {most:+most.toFixed(4),mean:+(sum/n).toFixed(4)}}
    T_.rise=async(id,ms=3000)=>{const end=performance.now()+ms;while(performance.now()<end){if(T_.level(id)>.02)return performance.timeOrigin+performance.now();await new Promise(r=>setTimeout(r,2))}return 0}
  })
  return q
}
const A=await join('rääkija'),B=await join('kuulaja')
const down=()=>A.keyboard.down('Backquote'),up=()=>A.keyboard.up('Backquote'),badge=()=>A.evaluate(()=>test.voice.badge)
const calm=p=>p.waitForFunction(()=>!test.loading.active,null,{timeout:60000})
const stand=async(p,x)=>{await p.evaluate(x=>debug.teleport(x,120),x)}
const until=(p,fn,a,ms=6000)=>p.waitForFunction(fn,a,{timeout:ms,polling:30}).then(()=>true,()=>false)
const shot=(p,n)=>dir?p.screenshot({path:dir+'/'+n+'.png'}):null
const fmt=l=>l.map(x=>Math.round(x)).join(' ')
// From the talker's microphone to the listener's game: the tone off for a while, then on.
async function delay(id,times=7){
  const all=[]
  for(let i=0;i<times;i++){
    await A.evaluate(()=>T_.loud(false));await sleep(650)
    const got=B.evaluate(id=>T_.rise(id),id);await sleep(60)
    const t=await A.evaluate(()=>T_.loud(true)),r=await got;if(r)all.push(r-t);await sleep(150)
  }
  all.sort((a,b)=>a-b);return {middle:Math.round(all[all.length>>1]),all:fmt(all)}
}
try{
  // 5a. The key while the city loads.
  await stand(A,600);await stand(B,604)
  if(await until(A,()=>test.loading.shown,null,2000)){await down();const said=await badge();await shot(A,'laeb');await up();check(/laeb/.test(said),'klahv laadimise ajal ütleb, miks:',said)}
  else console.log('  (laadimisekraani ei tulnud)')
  await calm(A);await calm(B);await sleep(1500)
  // The story's first scene plays for whoever comes in new: the key says so, and then it is stopped.
  if(await A.evaluate(()=>window.__cut.active())){await down();const said=await badge();await shot(A,'stseen');await up();check(/Stseeni/.test(said),'ja stseeni ajal ka:',said)}
  for(const q of [A,B])await q.evaluate(()=>{window.__cut.stop('skip');setInterval(()=>window.__cut.active()&&window.__cut.stop('skip'),200)})
  await sleep(700)
  await A.mouse.click(500,300);await B.mouse.click(500,300);await sleep(800)
  const a=await A.evaluate(()=>g.net.id),b=await B.evaluate(()=>g.net.id)
  await until(A,b=>g.net.players.some(q=>q.id===b&&!q.deaf),b)

  console.log('1. Otseühendus')
  await down();check(await until(A,()=>test.voice.outbound()[0]?.carries),'otsetee on püsti ja kannab häält');await sleep(700)
  check(await badge()==='Räägid · 1 kuulaja','märk:',await badge());await shot(A,'otse')
  let l=await B.evaluate(a=>T_.over(a,600),a);check(l.mean>.05,'kuulaja kuuleb',JSON.stringify(l))
  check(!(await B.evaluate(()=>T_.packets)),'serverist ei tule midagi')
  const direct=await delay(a);console.log('   viivitus otse, ms:',direct.middle,'('+direct.all+')')
  const flow=()=>B.evaluate(async()=>{let n=0,k=0;for(const c of T_.pcs)if(c.connectionState==='connected')(await c.getStats()).forEach(s=>{if(s.type==='inbound-rtp'){n+=s.bytesReceived+(s.headerBytesReceived||0);k+=s.packetsReceived}});return {n,k,t:performance.now()}})
  let f=await flow();await sleep(3000);let h=await flow();const kbit=(bytes,ms)=>Math.round(bytes*8/ms)
  console.log('   maht otse, kbit/s kuulaja kohta:',kbit(h.n-f.n,h.t-f.t),'+ UDP ja IP päised',kbit((h.k-f.k)*28,h.t-f.t),'· pakette sekundis',Math.round((h.k-f.k)/(h.t-f.t)*1000))
  await up();await sleep(500);l=await B.evaluate(a=>T_.over(a,500),a);check(l.most<.002,'klahv üleval: vaikus',JSON.stringify(l))
  check(await A.evaluate(()=>!test.voice.open&&T_.stream.getTracks().every(t=>t.readyState==='ended')),'ja mikrofon on kinni')
  check(!await A.evaluate(()=>g.p.talk),'ja pea kohal pole märki')

  console.log('2. Otsetee kinni')
  const cut=async(block,late=0)=>{for(const q of [A,B])await q.evaluate(block=>{T_.block=block},block);await until(A,()=>!test.voice.outbound().length,null,14000);await A.evaluate(late=>{T_.late=late;test.voice.forget()},late)}
  await cut(true)
  let t0=Date.now();await down();await sleep(600);const wait=await badge();check(/^Ühendan/.test(wait),'alguses aus märk:',wait);await shot(A,'uhendan')
  check(await until(B,a=>T_.level(a)>.02,a),'hääl tuleb serveri kaudu, ms klahvist:',Date.now()-t0);await sleep(700)
  check(await badge()==='Räägid · 1 kuulaja','märk:',await badge());await shot(A,'server')
  l=await B.evaluate(a=>T_.over(a,600),a);check(l.mean>.05,'kuulaja kuuleb',JSON.stringify(l))
  const served=await delay(a);console.log('   viivitus serveri kaudu, ms:',served.middle,'('+served.all+')','puhver',JSON.stringify(await B.evaluate(a=>test.voice.state(a),a)))
  const count=()=>B.evaluate(()=>({n:T_.bytes,k:T_.packets,t:performance.now()}));f=await count();await sleep(3000);h=await count()
  console.log('   maht serveri kaudu, kbit/s kuulaja kohta:',kbit(h.n-f.n,h.t-f.t),'+ WebSocketi, TLS-i, TCP ja IP päised',kbit((h.k-f.k)*66,h.t-f.t),'· pakette sekundis',Math.round((h.k-f.k)/(h.t-f.t)*1000))
  await up();await sleep(500);l=await B.evaluate(a=>T_.over(a,500),a);check(l.most<.002,'klahv üleval: vaikus',JSON.stringify(l))
  f=await count();await sleep(500);check((await count()).k===f.k,'ja ühtegi paketti enam ei tule')
  await A.evaluate(()=>T_.loud(true));t0=Date.now();const first=B.evaluate(a=>T_.rise(a),a);await down();const r=await first;check(r&&r-t0<1000,'järgmine vajutus kostab kohe, ms:',Math.round(r-t0))

  console.log('4. Kuulaja läheb ära')
  const at=async x=>{await stand(B,x);await sleep(700);const c=await count();await sleep(400);return {packets:(await count()).k-c.k,level:(await B.evaluate(a=>T_.over(a,200),a)).mean,badge:await badge()}}
  for(const m of [15,28,31,45]){const o=await at(600+m);check(m<30?o.packets>5&&o.level>.001:o.packets===0&&o.level<.002&&/pole kedagi/.test(o.badge),m+' m:',JSON.stringify(o))}
  const back=await at(604);check(back.packets>5&&back.level>.05,'tagasi: kostab jälle',JSON.stringify(back))
  await B.keyboard.press('KeyV');await sleep(900);let o=await badge();f=await count();await sleep(400);check(/heli väljas/.test(o)&&(await count()).k===f.k,'kuulaja heli on väljas:',o);await shot(A,'kurt')
  await B.keyboard.press('KeyV');await sleep(500);await up()

  console.log('3. Mitte kunagi kaks korraga')
  await cut(false,3500)
  const ways=B.evaluate(async()=>{const seen={server:0,direct:0,both:0},end=performance.now()+7500,m={}
    const lev=(k,n)=>{if(!n)return 0;const q=m[k]??=(()=>{const x=n.ctx.createAnalyser();x.fftSize=256;n.src.connect(x);return {x,d:new Float32Array(256)}})();q.x.getFloatTimeDomainData(q.d);return Math.sqrt(q.d.reduce((s,v)=>s+v*v,0)/256)}
    const V=await import('./voicechat.js')
    while(performance.now()<end){const [i,s]=V.sources();const a=lev('d'+(i?.id),i?.nodes)>.01,b=lev('s'+(s?.id),s?.nodes)>.01;if(a)seen.direct++;if(b)seen.server++;if(a&&b)seen.both++;await new Promise(r=>setTimeout(r,10))}
    return seen})
  await down();await sleep(5000);const late=await A.evaluate(()=>({line:test.voice.outbound()[0],way:test.voice.ways()[0]?.path}))
  check(late.line?.state==='connected'&&late.way==='server'&&!late.line.carries,'otsetee tuli hiljem, hääl jäi serveri teele',JSON.stringify(late))
  await up();await sleep(400);await down();await sleep(1500);check(await A.evaluate(()=>test.voice.ways()[0]?.path)==='direct','järgmine vajutus läheb otse')
  const seen=await ways;check(seen.server>50&&seen.direct>20&&seen.both<=8,'mõõdetud 10 ms kaupa:',JSON.stringify(seen))
  // The line falls: the listener's end goes without a word.
  await B.evaluate(()=>{for(const c of T_.pcs)c.close()});t0=Date.now()
  await until(A,()=>test.voice.ways()[0]?.path==='server',null,15000);const n=Date.now()-t0;check(await until(B,a=>T_.level(a)>.02,a),'otsetee kukub: server võtab üle, ms:',n+' ja kostab '+(Date.now()-t0))

  console.log('5. Mikrofon ei jää lahti')
  await A.evaluate(()=>dispatchEvent(new Event('blur')));await sleep(200);check(await A.evaluate(()=>!test.voice.open&&!g.p.talk),'aknast väljas');await up()
  await down();await sleep(500);await A.evaluate(()=>dispatchEvent(new Event('pagehide')));check(await A.evaluate(()=>!test.voice.open),'leht suletakse');await up()
  await down();await sleep(500);await A.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});check(await A.evaluate(()=>!test.voice.open),'leht peidetakse')
  await A.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});await up()
  await A.evaluate(()=>{T_.refuse=true});await down();await sleep(200);o=await badge();check(/keelatud/.test(o),'keelatud mikrofon:',o);await shot(A,'keelatud');await up();await A.evaluate(()=>{T_.refuse=false})

  console.log('6. Mikrofoni proov seadetes')
  await A.evaluate(()=>{document.exitPointerLock();localStorage.setItem('settingsTab','heli');test.settings.open('heli')});await sleep(400);await shot(A,'seaded')
  for(let i=0;i<12&&!await A.evaluate(()=>/Proovi/.test(document.activeElement.closest('.win-row')?.textContent));i++)await A.keyboard.press('ArrowDown')
  await A.keyboard.press('Enter');await sleep(1500);await shot(A,'proov')
  const mic=await A.evaluate(async()=>{const x=test.voice.sound,m=x.ctx.createAnalyser(),d=new Float32Array(2048);x.speech.connect(m);let most=0;for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,20));m.getFloatTimeDomainData(d);most=Math.max(most,Math.sqrt(d.reduce((s,v)=>s+v*v,0)/2048))}return {on:test.mic.on,peak:+test.mic.peak.toFixed(2),self:+most.toFixed(3),text:document.querySelector('.win-meter').textContent}})
  check(mic.on&&mic.peak>.5&&mic.self>.02,'riba liigub ja ennast on kuulda',JSON.stringify(mic));check(!await A.evaluate(()=>g.p.talk),'proov ei lähe kellelegi')
  await A.keyboard.press('Escape');await sleep(300);check(await A.evaluate(()=>!test.mic.on&&T_.stream.getTracks().every(t=>t.readyState==='ended')),'aken kinni: mikrofon kinni')
}catch(e){console.log('VIGA',e);bad.push(e.message)}
finally{await browser.close();server.kill()}
console.log(bad.length?'VIGU '+bad.length+': '+bad.join(' | '):'KORRAS')
process.exit(bad.length?1:0)
