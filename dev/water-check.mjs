// B2357: what falls into the water and boats that meet, in two real pages on one server, and a third that comes later: where each has every thing
// in the end, in metres; and how still a thing stands in the picture far from the middle of the map (docs/physics-core.md).
//   node dev/water-check.mjs --url http://127.0.0.1:8684 [--out dir] [--only asjad,auto,kai,sild,seisev,kaks,lend,sillad,jogi,mast,ujuja] [--renderer own]
import {mkdirSync,readFileSync} from 'node:fs'
import {launch,open} from './shots.mjs'
import {sit} from './test-street.mjs'
import {plug} from './pad-hand.mjs'
import {E,N} from '../public/projection.js'
const arg=(k,or)=>{const i=process.argv.indexOf('--'+k);return i<0?or:process.argv[i+1]}
const url=arg('url','http://127.0.0.1:8684'),out=arg('out','.debug/water'),only=arg('only','asjad,auto,kai,sild,seisev,kaks,lend').split(','),renderer=arg('renderer','own');mkdirSync(out,{recursive:true})
const {browser}=await launch({webgpu:true}),say=(n,v)=>console.log(n.padEnd(24),typeof v==='string'?v:JSON.stringify(v))
const come=async name=>{const o=await open(browser,url,{size:[800,500],time:'13:00',season:'summer',weather:'clear',renderer,hud:false,'no-freeze':true},name);await o.page.evaluate(()=>window.__cut?.stop?.('shots'));return o}
const A=await come('Esimene'),B=await come('Teine'),both=[A.page,B.page],wait=ms=>A.page.waitForTimeout(ms)
const go=async(page,x,z,a=0)=>{
  await page.evaluate(([x,z,a])=>debug.teleport(x,z,a),[x,z,a])
  await page.waitForFunction(()=>debug.ready()&&!debug.landing&&!test.loading?.active&&test.topple?.phys,null,{timeout:120000});await page.waitForTimeout(1500)
}
const eye=(page,at,off)=>page.evaluate(async([at,off])=>{
  const {camera,onFrame}=await import('./game.js');window.__eye=at&&{at,off};if(window.__eyed)return;window.__eyed=true
  onFrame(999.5,()=>{const e=window.__eye;if(!e)return;camera.position.set(e.at[0]+e.off[0],e.at[1]+e.off[1],e.at[2]+e.off[2]);camera.lookAt(...e.at);camera.updateMatrixWorld()})
},[at,off])
// Every loose thing near, where it lies for everybody: without the swell it rides for the eye.
const things=page=>page.evaluate(async([x,z])=>{
  const {town}=await import('./game.js'),out={}
  for(const b of test.things.bodies){const g=b.g.position;if(Math.hypot(g.x-x,g.z-z)>60)continue;const y=b.calm?.y??g.y,w=town.waterUnder(g.x,g.z);out[b.q.kind+' '+b.q.x.toFixed(1)+' '+b.q.z.toFixed(1)]={at:[g.x,y,g.z],rest:!!(b.way&&!b.live),sea:b.sea??null,level:w?.level,bed:w?.bed}}
  return out
},window0)
let window0=[1454,-1170]
const r=(v,n=3)=>+v.toFixed(n),apart=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
async function compare(name,pages){
  const all=[];for(const q of pages)all.push(await things(q))
  for(const k in all[0]){const o=all[0][k],d=all.slice(1).map(l=>l[k]?r(apart(o.at,l[k].at)):'puudub');say(name+' '+k,{at:o.at.map(v=>r(v,2)),pind:o.level===undefined?null:r(o.at[1]-o.level,2),põhi:o.bed===undefined?null:r(o.at[1]-o.bed,2),vahe:d})}
  return all
}
// These stand on no map: each page puts them on the quay itself, as the tile would.
const S=[1452,-1178],kinds=['bin','cone','crate','box','chair','lamp']
const lay=page=>page.evaluate(async([kinds,x,z])=>{const {p}=await import('./game.js'),deck=test.boats.floors()[0].roofAt(x,z);p.y=deck+.1;for(const [i,k] of kinds.entries())test.breakables.place(k,x+1.2,z+i*1.1,0,deck)},[kinds,S[0],S[1]])
if(only.includes('asjad')){
  window0=S;await go(A.page,S[0],S[1]-4);await go(B.page,S[0],S[1]+5);for(const page of both)await lay(page)
  await wait(600);for(const q of both)await eye(q,[S[0]+6.5,-14.2,S[1]+2.5],[2.5,3.4,6.5])
  await A.page.screenshot({path:`${out}/asjad-0.png`})
  say('lükatud',await A.page.evaluate(([kinds,x])=>{const all=test.things.all().filter(q=>Math.abs(q.x-x-1.2)<.01&&!q.was);for(const q of all)test.things.fell(q,-Math.PI/2,5.5);return all.map(q=>q.kind)},[kinds,...S]))
  for(let i=1;i<9;i++){await wait(i<5?450:1500);await A.page.screenshot({path:`${out}/asjad-${i}.png`})}
  await wait(4000);await compare('asjad',both);await B.page.screenshot({path:`${out}/asjad-teine.png`})
}
if(only.includes('auto')){
  const S=await A.page.evaluate(async()=>{const {quay}=test.boats;return [quay.pier.x,quay.pier.z]});window0=S
  const at=[1451.2,-1172];await go(A.page,...at);await go(B.page,1452,-1150)
  const id='vesi'+Date.now().toString(36);await A.page.evaluate(sit,['Car',1432,-1172,-Math.PI/2,id]).then(()=>say('autos','jah'),e=>say('autos',e.message))
  for(const q of both)await eye(q,[at[0]+8,-14.4,at[1]],[5,5,9])
  await A.page.evaluate(async()=>{const {p,G}=await import('./game.js');Object.assign(p,{x:1451.2,z:-1172,a:-Math.PI/2});p.y=test.boats.floors()[0].roofAt(p.x,p.z)+.09;p.speed=10;G.keys.add('KeyW');setTimeout(()=>G.keys.clear(),1200)})
  for(let i=0;i<6;i++){await wait(700);await A.page.screenshot({path:`${out}/auto-${i}.png`})}
  await wait(5000)
  const cars=q=>q.evaluate(async()=>{const {G,net,town}=await import('./game.js'),m=[];for(const [id,o] of G.parked){const s=net.state['ride:'+id];if(s?.fell&&o.visible){const g=o.position,w=town.waterUnder(g.x,g.z);m.push({id,at:g.toArray(),sank:!!s.sank,bed:w?.bed,level:w?.level})}}return m})
  const [a,b]=[await cars(A.page),await cars(B.page)];for(const o of a){const q=b.find(q=>q.id===o.id);say('auto',{at:o.at.map(v=>r(v,2)),sank:o.sank,bed:o.bed,level:o.level,vahe:q?r(apart(o.at,q.at)):'puudub'})}
  if(!a.length)say('auto','ei ole kummalgi lehel')
  await B.page.screenshot({path:`${out}/auto-teine.png`})
}
// ---- boats ----
const sail=(page,type,x,z,a,speed=0)=>page.evaluate(async([type,x,z,a,speed])=>{
  const {p}=await import('./game.js');test.boats.land?.();if(test.boats.at)test.boats.sink?.()
  for(let i=0;i<30&&!test.boats.at;i++){test.boats.board(type,'aegna');await new Promise(r=>setTimeout(r,150))}
  const b=test.boats.at;if(!b)return 'ei saanud paati';Object.assign(b,{x,z,a,speed,slip:0,shove:null,from:null});p.x=x;p.z=z;await new Promise(r=>setTimeout(r,1500));Object.assign(b,{x,z,a,speed});return 'jah'
},[type,x,z,a,speed])
const keys=(page,l)=>page.evaluate(async l=>{const {G}=await import('./game.js');G.keys.clear();for(const k of l)G.keys.add(k)},l)
const mine=page=>page.evaluate(()=>{const b=test.boats.at;return b&&{x:b.x,z:b.z,a:b.a,speed:b.speed}})
const seenBy=page=>page.evaluate(async()=>{const {G,w}=await import('./game.js'),q=w.others.find(q=>q.boat),o=q&&G.actors.get(q.id);return o&&{x:o.position.x,z:o.position.z}})
const moored=page=>page.evaluate(()=>test.boatBump.lying().map(o=>{const s=test.boatBump.swinging.get(o.key)?.s;return {key:o.key,x:o.x+(s?.x||0),z:o.z+(s?.z||0),off:s?Math.hypot(s.x,s.z):0}}))
const leave=async()=>{for(const q of both)await q.evaluate(async()=>{const {G}=await import('./game.js');G.keys.clear();window.__eye=null;test.boats.land?.()}).catch(()=>{})}
async function voyage(name,type,x,z,a,keep,secs,look){
  say(name+': paadis',await sail(A.page,type,x,z,a));if(look)for(const q of both)await eye(q,...look)
  await keys(A.page,keep);let fastest=0,far=0,farB=0
  for(let i=0;i<secs*4;i++){await wait(250);const m=await mine(A.page);fastest=Math.max(fastest,Math.abs(m?.speed||0));for(const o of await moored(A.page))far=Math.max(far,o.off);for(const o of await moored(B.page))farB=Math.max(farB,o.off);if(i===secs*2)await A.page.screenshot({path:`${out}/${name}-poolel.png`})}
  await keys(A.page,[]);await wait(16000)
  const m=await mine(A.page),s=await seenBy(B.page),[la,lb]=[await moored(A.page),await moored(B.page)]
  say(name,{lõpp:m&&[r(m.x,2),r(m.z,2)],kiireim:r(fastest,1),vahe:m&&s?r(Math.hypot(m.x-s.x,m.z-s.z)):null,seisjate_vahe:la.map(o=>{const q=lb.find(q=>q.key===o.key);return [o.key,q?r(Math.hypot(o.x-q.x,o.z-q.z)):null,r(o.off)]}),kaugeim:[r(far,2),r(farB,2)]})
  await A.page.screenshot({path:`${out}/${name}.png`});await B.page.screenshot({path:`${out}/${name}-teine.png`})
}
const BOG=[52127,-4275],BRIDGE=[118028,114958] // the Emajõgi in Tartu, under Narva maantee
const quayEye=[[1458,-14,-1186],[14,9,12]]
if(only.includes('kai')){await go(A.page,1452,-1176);await go(B.page,1452,-1166);await voyage('kai','kala',1470,-1170,Math.PI/2,['KeyW'],6,[[1456,-14,-1170],[14,9,12]]);await leave()}
if(only.includes('seisev')){await go(A.page,1452,-1176);await go(B.page,1452,-1166);await voyage('seisev','kala',1476,-1198,Math.PI/2,['KeyW'],5,quayEye);await leave()}
if(only.includes('sild')){
  // The nearest bridge over water a boat can come to: water on both sides of a way, none of it under the way.
  await go(A.page,...BRIDGE);const at=await A.page.evaluate(async()=>{
    const {town,p}=await import('./game.js');let best=null
    for(const t of town.tiles.values())for(const w of t.ways||[])for(let i=1;i<w.line.length;i++){
      const [a,b]=w.line[i-1],[c,d]=w.line[i],L=Math.hypot(c-a,d-b);if(L<4)continue
      for(let u=2;u<L;u+=3){const x=a+(c-a)*u/L,z=b+(d-b)*u/L,nx=-(d-b)/L,nz=(c-a)/L;if(!town.waterUnder(x,z))continue;let ok=true;for(let v=12;v<30&&ok;v+=3)ok=town.water(x+nx*v,z+nz*v);if(!ok)continue;const e=Math.hypot(x-p.x,z-p.z);if(!best||e<best.e)best={e,x,z,nx,nz,name:w.name,level:town.waterUnder(x,z).level}}
    }
    return best
  })
  say('sild: koht',at??'ei leidnud');if(at){await go(B.page,at.x-at.nz*3,at.z+at.nx*3);const far=await A.page.evaluate(async([x,z,nx,nz])=>{const {town}=await import('./game.js');let v=26;while(v<62&&[-3,0,3].every(s=>town.water(x+nx*(v+5)-nz*s,z+nz*(v+5)+nx*s)))v+=1;return v},[at.x,at.z,at.nx,at.nz])
    await voyage('sild','kala',at.x+at.nx*far,at.z+at.nz*far,Math.atan2(at.nx,at.nz),['KeyW'],7,[[at.x+at.nx*12,at.level,at.z+at.nz*12],[at.nx*16+6,7,at.nz*16+6]]);await leave()}
}
// B2383: boats under bridges. --bridges name,name of server/bridge-decks.json (or x:z), --type rib, --input keys|touch|pad for the part sillad.
//   sillad: from 45 m before each bridge through it and back: where the boat was stopped, whether it, its people or the camera left the water for the deck.
//   jogi:   the whole row of Tartu in one go, Kroonuaia sild to Ihaste sild and back.  mast: what is too tall stops where it meets the beam, and how near.
//   ujuja:  a swimmer and a thing that floats under a bridge.
const ROW=['Kroonuaia sild','Vabadussild','Kaarsild','Rahu sild','Turusild','Sõpruse sild','Ihaste sild'],fixes=JSON.parse(readFileSync(new URL('../server/bridge-decks.json',import.meta.url))).fixes
const lineOf=n=>{if(/^-?[\d.]+:-?[\d.]+/.test(n)){const [x,z,u,v]=n.split(':').map(Number);return [[x,z],[u,v]]}return fixes.filter(f=>f.name===n).sort((a,b)=>b.lines[0].width-a.lines[0].width)[0].lines[0].line.map(([e,n])=>[e-E,N-n])}
// The middle of the water under a line, and the way along the river there. Without town.waterOpen (an older game): waterUnder.
const river=(page,line)=>page.evaluate(async line=>{
  const {town}=await import('./game.js'),open=(x,z)=>!!town.waterUnder(x,z);let run=[],best=[]
  for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],L=Math.hypot(c-a,d-b);for(let u=0;u<L;u++){const x=a+(c-a)*u/L,z=b+(d-b)*u/L;if(open(x,z))run.push([x,z]);else{if(run.length>best.length)best=run;run=[]}}}
  if(run.length>best.length)best=run;if(best.length<5)return null
  const [x,z]=best[best.length>>1],[a,b]=best[0],[c,d]=best.at(-1),line0=Math.atan2(-(d-b),c-a);let most=-1,way=line0,free=0
  // Along the river: the way from there on which the water goes on furthest to both sides, rather straight under the bridge than at a slant.
  for(let o=-1.1;o<1.11;o+=.1){const s=Math.sin(line0+o),q=Math.cos(line0+o),go=k=>{let r=0;while(r<60&&[-3,0,3].every(v=>open(x+k*s*(r+3)+q*v,z+k*q*(r+3)-s*v)))r+=3;return r},f=Math.min(go(1),go(-1)),v=f-Math.abs(o)*6;if(v>most){most=v;way=line0+o;free=f}}
  return {x,z,nx:Math.sin(way),nz:Math.cos(way),wide:best.length,free}
},line)
// The hand at the helm: towards the goal where the water is open ahead. It only says which way; the keys, the stick or the controller do it.
const helm=(page,goals,secs,how='keys',retry=true)=>page.evaluate(async([goals,secs,how,retry])=>{
  const {G,town,p,w,camera}=await import('./game.js'),T=window.test.boatBridges,stick=document.querySelector('#pad .stick'),box=stick?.getBoundingClientRect(),open=window.test.boats.open||((x,z)=>town.water(x,z)||!!town.waterUnder(x,z))
  let back=0;const out={läbitud:[],seisis:[],tagurdas:0,kaamera_tekil:0,kaadreid:0,all:0,kõrgus:0,madalaim:9};let k=0,still=0,t0=performance.now(),last=t0,down=false
  const touch=(x,y,type)=>stick.dispatchEvent(new PointerEvent(type,{pointerId:7,pointerType:'touch',bubbles:true,cancelable:true,clientX:box.x+box.width/2+x*52,clientY:box.y+box.height/2+y*52}))
  const say=(gas,turn)=>{
    if(how==='keys'){for(const [c,on] of [['KeyW',gas>0],['KeyS',gas<0],['KeyA',turn>.15],['KeyD',turn<-.15]])if(on)G.keys.add(c);else G.keys.delete(c)}
    else if(how==='touch'){if(!down&&gas){touch(0,0,'pointerdown');down=true}if(down)touch(-turn*.8,-gas,'pointermove');if(!gas&&down){touch(0,0,'pointerup');down=false}}
    else{const b=window.__pad.buttons[7],c=window.__pad.buttons[6];b.value=Math.max(0,gas);b.pressed=b.touched=gas>0;c.value=Math.max(0,-gas);c.pressed=c.touched=gas<0;window.__pad.axes[0]=-turn}
  }
  if(how==='touch')window.Element.prototype.setPointerCapture=()=>{}
  while(k<goals.length&&performance.now()-t0<secs*1000){
    await new Promise(requestAnimationFrame);const b=window.test.boats.at;if(!b){out.viga='paati ei ole';break}
    const [gx,gz]=goals[k],dx=gx-b.x,dz=gz-b.z,d=Math.hypot(dx,dz);if(d<(k<goals.length-1?14:6)){out.läbitud.push(k);k++;continue}
    const want=Math.atan2(-dx,-dz),far=d>160,turned=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));let best=0,score=-1e9
    // Far from the goal it follows the river, whichever way that bends.
    for(let o=-1.5;o<=1.51;o+=.1){const a=(far?b.a:want)+o,s=Math.sin(a),c=Math.cos(a);let free=0;for(let r=2;r<=Math.min(60,d);r++){if(![-2.5,-1.2,0,1.2,2.5].every(q=>open(b.x-s*r+c*q,b.z-c*r-s*q)))break;free=r}const v=far?free-Math.abs(o)*9-turned(a-want)*5:Math.min(free,50)-Math.abs(o)*14;if(v>score){score=v;best=a}}
    const e=Math.atan2(Math.sin(best-b.a),Math.cos(best-b.a));const now=performance.now(),dt=now-last;last=now;out.kaadreid++
    if(now<back)say(-1,e>0?-1:1);else say(Math.abs(e)>1?.5:1,Math.max(-1,Math.min(1,e*2.5)))
    // Held fast: back off and try beside it, as anybody would; for the one who measures where it stops it stays there.
    if(Math.abs(b.speed)<.5)still+=dt;else if(now>back)still=0
    if(still>1200&&retry&&now>back&&out.tagurdas<6){back=now+2200;out.tagurdas++;still=-2500}
    if(still>3500){out.seisis.push([+b.x.toFixed(1),+b.z.toFixed(1),window.test.boats.why?.part||'']);break}
    if(T){
      const over=T.lowest(b.x,b.z),level=T.levelAt(b.x,b.z),cam=T.lowest(camera.position.x,camera.position.z)
      if(over<1e6){out.all++;out.madalaim=Math.min(out.madalaim,+(over-level).toFixed(2))}
      out.kõrgus=Math.max(out.kõrgus,+Math.abs(p.y-level-.12).toFixed(3))
      if(over<1e6&&cam<1e6&&camera.position.y>cam-.2){out.kaamera_tekil++;out.kaamera??=[b.x,b.z,...camera.position.toArray(),cam].map(v=>+v.toFixed(1))}
    }
  }
  say(0,0);out.sekundeid=Math.round((performance.now()-t0)/1000);return out
},[goals,secs,how,retry])
const board=(page,type,x,z,a)=>sail(page,type,x,z,a)
const names=arg('bridges',ROW.join()).split(','),type=arg('type','rib'),how=arg('input','keys')
// Which boats have room somewhere under the bridge at m, in some lane 1 m from the next, all the way along the river; and the least and most room there is.
const room=(page,m)=>page.evaluate(async m=>{
  const R=await import('./boat-clear-rules.js').catch(()=>null),T=window.test.boatBridges,o=window.test.boats.open;if(!R)return null
  const at=T.round(m.x,m.z),level=T.levelAt(m.x,m.z),out={ruumi:[99,0]},a=Math.atan2(m.nx,m.nz),spot=(v,s)=>[m.x+m.nx*s+m.nz*v,m.z+m.nz*s-m.nx*v]
  for(let v=-m.wide/2;v<m.wide/2;v++)for(let s=-15;s<15;s++){const [x,z]=spot(v,s);if(!o(x,z))continue;const u=T.lowest(x,z)-level;if(u<1e6)out.ruumi=[Math.min(out.ruumi[0],u),Math.max(out.ruumi[1],u)].map(v=>+v.toFixed(2))}
  for(const t in R.shapes){let lanes=0;for(let v=-m.wide/2;v<m.wide/2;v++){let free=true;for(let s=-24;s<=24&&free;s+=.5){const [x,z]=spot(v,s);free=o(x,z)&&!R.stopped(t,x,z,a,level,at)}if(free)lanes++}out[t]=lanes}
  return out
},m)
if(only.includes('sillad')){
  let P=A.page
  if(how!=='keys'){const wrap={newPage:async a=>(await browser.newContext(how==='touch'?{...a,hasTouch:true,isMobile:true}:a)).newPage()};P=(await open(wrap,url,{size:how==='touch'?[844,390]:[1000,600],time:'13:00',season:'summer',weather:'clear',renderer,hud:true,'no-freeze':true,init:how==='pad'?plug:undefined},'Roolis')).page;await P.evaluate(()=>window.__cut?.stop?.('shots'))}
  for(const n of names){
    const line=lineOf(n),m0=line[line.length>>1];await go(P,m0[0],m0[1]);const m=await river(P,line);if(!m){say(n,'vett ei ole');continue}
    const D=Math.max(14,Math.min(45,m.free-7));await go(P,m.x+m.nx*D,m.z+m.nz*D);const q=s=>[m.x+m.nx*s,m.z+m.nz*s],got=await board(P,type,...q(D),Math.atan2(m.nx,m.nz))
    const there=await helm(P,[q(3-D)],25,how);await P.screenshot({path:`${out}/${n.replace(/\W/g,'')}-${how}.png`});await board(P,type,...q(-D),Math.atan2(-m.nx,-m.nz));const back=await helm(P,[q(D-3)],25,how)
    say(n+' ruum',await room(P,m));say(n+' '+type+' '+how,{paadis:got,lai:m.wide,sinna:there,tagasi:back})
    await P.evaluate(()=>window.test.boats.at&&window.test.boats.land?.())
  }
}
if(only.includes('jogi')){
  const mid=[];for(const n of names){const line=lineOf(n);await go(A.page,...line[line.length>>1]);const m=await river(A.page,line);mid.push(m);say(n,m??'vett ei ole')}
  const P=A.page,m=mid[0],to=[...mid.slice(0,-1).map(q=>[q.x,q.z]),[mid.at(-1).x,mid.at(-1).z]];await go(P,m.x,m.z);const s=[1,-1].find(s=>(mid[1].x-m.x)*m.nx*s+(mid[1].z-m.z)*m.nz*s<0)
  say('jogi: paadis',await board(P,type,m.x+m.nx*s*40,m.z+m.nz*s*40,Math.atan2(m.nx*s,m.nz*s)));say('jogi: alla',await helm(P,to,420));const e=await mine(P);if(e){await board(P,type,e.x,e.z,e.a+Math.PI);say('jogi: üles',await helm(P,[...to].reverse().slice(1),420))}
}
if(only.includes('mast')){
  for(const [n,t] of names.flatMap(n=>arg('types','kala,purje,jaht').split(',').map(t=>[n,t]))){
    const line=lineOf(n);await go(A.page,...line[line.length>>1]);const m=await river(A.page,line),q=s=>[m.x+m.nx*s,m.z+m.nz*s];await go(A.page,...q(40));await board(A.page,t,...q(40),Math.atan2(m.nx,m.nz))
    const got=await helm(A.page,[q(-42)],30,'keys',false)
    say(n+' '+t,{...got,kuhu:await A.page.evaluate(async([m])=>{const b=test.boats.at,T=test.boatBridges;if(!b||!T)return b&&{x:b.x,z:b.z};const R=await import('./boat-clear-rules.js'),level=T.levelAt(b.x,b.z),s=Math.sin(b.a),c=Math.cos(b.a);let gap=99,part=''
      // How far the nearest part that is too tall still is from the beam, straight ahead.
      for(const o of R.parts(b.type))for(let f=0;f<20;f+=.02){const X=b.x+o.x*c+o.z*s-s*f,Z=b.z-o.x*s+o.z*c-c*f;if(T.lowest(X,Z)<level+R.over(o.y)){if(f<gap){gap=f;part=o.part}break}}
      return {kõrgus:+R.height(b.type).toFixed(2),osa:part,vahe_m:+gap.toFixed(2),teade:document.querySelector('#toast')?.textContent}},[m])})
    await A.page.screenshot({path:`${out}/mast-${t}.png`});await A.page.evaluate(()=>test.boats.at&&test.boats.land?.())
  }
}
if(only.includes('ujuja')){
  const line=lineOf(names[0]);await go(A.page,...line[line.length>>1]);const m=await river(A.page,line);await go(B.page,m.x+m.nx*20,m.z+m.nz*20)
  // Twelve metres beside the middle, where a pier may stand.
  await go(A.page,m.x+m.nx*18+m.nz*12,m.z+m.nz*18-m.nx*12,Math.atan2(m.nx,m.nz));await wait(2000)
  await A.page.evaluate(()=>window.__cut?.stop?.('shots'));await wait(1500);await A.page.bringToFront();await A.page.keyboard.down('KeyW')
  say('ujuja',await A.page.evaluate(async m=>{
    const {G,p,town,camera}=await import('./game.js'),T=test.boatBridges,out={ujub:0,kaadreid:0,tekil:0,kaamera_tekil:0,kõrgus:[9e9,-9e9]};p.a=Math.atan2(m.nx,m.nz)
    for(const t0=performance.now();performance.now()-t0<14000;){await new Promise(requestAnimationFrame);const l=town.waterUnder(p.x,p.z)?.level,u=T?T.lowest(p.x,p.z):9e9;out.kaadreid++;if(p.swimming)out.ujub++;if(p.y>l)out.tekil++;out.kõrgus=[Math.min(out.kõrgus[0],p.y-l),Math.max(out.kõrgus[1],p.y-l)].map(v=>+v.toFixed(2));if(u<1e6&&camera.position.y>u)out.kaamera_tekil++}
    G.keys.clear();out.läbis=Math.round(18-((p.x-m.x)*m.nx+(p.z-m.z)*m.nz));return out
  },m));await A.page.keyboard.up('KeyW');await A.page.screenshot({path:`${out}/ujuja.png`})
  // A crate let go on the water before the bridge, pushed under it.
  const put=q=>q.evaluate(m=>{test.breakables.place('crate',m.x+m.nx*2+m.nz*12,m.z+m.nz*2-m.nx*12,0,test.boatBridges?.levelAt(m.x,m.z)??0)},m);for(const q of both)await put(q)
  await wait(800);await A.page.evaluate(m=>{const q=test.things.all().filter(q=>Math.hypot(q.x-m.x-m.nx*2-m.nz*12,q.z-m.z-m.nz*2+m.nx*12)<.1)[0];test.things.fell(q,Math.atan2(m.nx,m.nz),7)},m).catch(e=>say('kast',e.message));window0=[m.x,m.z];await wait(9000);await compare('kast silla all',both)
}
if(only.includes('kaks')){
  await go(A.page,1452,-1176);await go(B.page,1452,-1166);const X=1560,Z=-1300
  say('kaks: B',await sail(B.page,'rib',X,Z,Math.PI/2));say('kaks: A',await sail(A.page,'kala',X,Z+26,0))
  for(const q of both)await eye(q,[X,-14,Z],[16,10,14]);const before=await mine(B.page);await keys(A.page,['KeyW']);await wait(4200);await A.page.screenshot({path:`${out}/kaks-poolel.png`});await wait(1500);await keys(A.page,[]);await wait(16000)
  const [a,b,aB,bA]=[await mine(A.page),await mine(B.page),await seenBy(B.page),await seenBy(A.page)],counts=await Promise.all(both.map(q=>q.evaluate(()=>test.boatBump.counts)))
  say('kaks',{B_liikus:r(Math.hypot(b.x-before.x,b.z-before.z),2),vahe_A:r(Math.hypot(a.x-aB.x,a.z-aB.z)),vahe_B:r(Math.hypot(b.x-bA.x,b.z-bA.z)),nende_vahel:r(Math.hypot(a.x-b.x,a.z-b.z),2),counts})
  await A.page.screenshot({path:`${out}/kaks.png`});await leave()
}
if(only.includes('asjad')){
  const C=await come('Hilisem');window0=[1452,-1178];await go(C.page,1452,-1174);await go(A.page,1452,-1182);await lay(C.page)
  // The room's state is read once more, now that they stand there.
  await C.page.evaluate(async()=>{const {net}=await import('./game.js');test.things.broken.length=0;net.rooms.city.rev+=.5});await wait(4000)
  await compare('hiljem tulnu',[A.page,C.page]);await eye(C.page,[S[0]+6.5,-14.2,S[1]+2.5],[2.5,3.4,6.5]);await wait(500);await C.page.screenshot({path:`${out}/asjad-hilisem.png`});await C.page.close()
}
// A river, a pond and a bog's pool: what is put into the water there rises or sinks, in the same place for both.
if(only.includes('veed'))for(const [name,x,z] of [['jõgi',118050,114961],['tiik',3080,296],['laugas',...BOG]]){
  await go(A.page,x,z);const at=await A.page.evaluate(async([x,z])=>{
    const {town}=await import('./game.js'),ok=(x,z)=>{const w=town.waterUnder(x,z);return w&&w.level-w.bed>.5}
    for(let r=0;r<140;r+=2)for(let k=0;k<24;k++){const a=k*Math.PI/12,u=x+r*Math.cos(a),v=z+r*Math.sin(a);if(ok(u,v)&&ok(u+1.5,v)&&ok(u-1.5,v)&&ok(u,v+1.5)&&ok(u,v-1.5))return [u,v]}return null
  },[x,z])
  if(!at){say(name,'vett ei leidnud');continue}
  await go(B.page,at[0]+4,at[1]+4);window0=at
  for(const q of both)await q.evaluate(async([x,z])=>{const {town}=await import('./game.js');for(const [i,k] of ['bin','crate','lamp'].entries())test.breakables.place(k,x-.8+i*.8,z,0,town.waterUnder(x,z).level+.6)},at)
  await wait(700);await A.page.evaluate(([x,z])=>{for(const q of test.things.all().filter(q=>Math.hypot(q.x-x,q.z-z)<1.2&&!q.was))test.things.fell(q,0,1.5)},at)
  await wait(1000);for(const q of both){const y=await q.evaluate(async([x,z])=>(await import('./game.js')).town.waterUnder(x,z).level,at);await eye(q,[at[0],y,at[1]-1],[3,2.6,4])}
  await wait(10000);await compare(name,both);await A.page.screenshot({path:`${out}/vesi-${name}.png`});for(const q of both)await eye(q,null)
}
// The same things knocked about in the water itself, for a picture beside that of a server from before (it has no water for them: no numbers asked).
if(only.includes('pilt')){
  await go(A.page,1452,-1182);await A.page.evaluate(()=>{for(const [i,k] of ['bin','cone','crate','box','chair','lamp'].entries())test.breakables.place(k,1459,-1177.5+i*1.1,0)})
  await wait(600);await eye(A.page,[1460.5,-14.2,-1174.8],[3.2,3,6]);await A.page.evaluate(()=>{for(const q of test.things.all().filter(q=>q.x===1459&&!q.was))test.things.fell(q,-Math.PI/2,3)})
  await wait(9000);await A.page.screenshot({path:`${out}/pilt.png`})
}
// ---- how still a thing stands in the picture ----
if(only.includes('lend')){
  // The pictures themselves: a bright post on an empty place, the camera going past it by 2 mm a picture; its middle as the card drew it, against where it should be.
  for(const [name,x,z] of [['Tallinn',400,-300],['Paide',58900,61500],['Võru',136991,174425]]){
    await go(A.page,x,z)
    say('lend '+name,await A.page.evaluate(async([x,z])=>{
      const {G,camera,scene,onFrame}=await import('./game.js'),T=await import('./vendor/three.js'),{renderer}=test,y=(await import('./game.js')).floor(x,z)+60
      const o=new T.Mesh(new T.BoxGeometry(.3,.3,.3),new T.MeshBasicMaterial({color:0xff00ff,fog:false,toneMapped:false}));o.position.set(x+.123,y,z+.456);scene.add(o)
      const to=new T.WebGLRenderTarget(256,256,{colorSpace:T.SRGBColorSpace}),cam=new T.PerspectiveCamera(8,1,.1,50),v=new T.Vector3(),only=new T.Scene();only.add(o);let last=null,most=0,jump=0,n=0
      for(let i=0;i<60;i++){
        cam.position.set(x+6*Math.sin(i*.002),y+.4,z+6*Math.cos(i*.002)+i*.003);cam.lookAt(x+.1,y,z+.4);cam.updateMatrixWorld()
        renderer.setRenderTarget(to);renderer.clear();renderer.render(only,cam);renderer.setRenderTarget(null)
        renderer.flush();const got=await renderer.store.copyOut(to,0,0,256,256);let sx=0,sy=0,k=0;for(let j=0;j<65536;j++)if(got[j*4]>120&&got[j*4+1]<80){sx+=j%256;sy+=j>>8;k++}
        if(!k)continue
        v.copy(o.position).project(cam);const e=[sx/k+.5-(v.x+1)*128,sy/k+.5-(v.y+1)*128];if(last){const d=Math.min(Math.hypot(e[0]-last[0],e[1]-last[1]),Math.hypot(e[0]-last[0],-e[1]-last[1]));jump=Math.max(jump,d);most+=d;n++}last=e
      }
      to.dispose();scene.remove(o);return {pilte:n,hüpe_keskm_px:+(most/n).toFixed(3),hüpe_suurim_px:+jump.toFixed(3),ekraanil_1080p_60:+(jump*(540/Math.tan(Math.PI/6))/(128/Math.tan(Math.PI/45))).toFixed(3)}
    },[x,z]).catch(e=>e.message.slice(0,300)))
  }
  // And the game's own flight, low over the land from Tallinn to Võru: on each leg the still things nearest to the camera, where the card's sums
  // (own/text.js) put them in the picture against where they are, and how even the camera and the machine go.
  say('lend kopteriga',await A.page.evaluate(async()=>{
    const {camera,G,p,floor,town}=await import('./game.js'),T=await import('./vendor/three.js'),O=await import('./own/text.js'),f=Math.fround,wait=n=>new Promise(r=>setTimeout(r,n))
    const h0=test.heli.helipad;debug.teleport(h0.x+3,h0.z);await wait(2500);test.heli.board();for(let i=0;i<60&&!test.heli.at;i++)await wait(100)
    const h=test.heli.at;if(!h)return 'kopterit ei ole'
    const cam=new Float32Array(O.CAMERA.size),own=new Float32Array(O.HEAD),v=new T.Vector3(),row=(m,r,q)=>f(f(f(f(m[r]*q[0])+f(m[4+r]*q[1]))+f(m[8+r]*q[2]))+f((q[3]??1)*m[12+r])),turn=(m,q)=>[0,1,2].map(r=>row(m,r,[...q,0]))
    const split=O.CAMERA.fine!==undefined,mul=(a,b)=>{const o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=row(a,r,[b[c*4],b[c*4+1],b[c*4+2],b[c*4+3]]);return o}
    const card=()=>{const q=split?turn(cam,[0,1,2].map(i=>f(f(0+f(own[12+i]-cam[O.CAMERA.eye+i]))+f(own[O.NORMAL+4*i+3]-cam[O.CAMERA.fine+i])))):mul(cam,own).slice(12,15);return q}
    const out={arvutus:split?'kahes osas':'ühes osas'},from=[2000,2500],to=[136991,172000]
    for(let leg=0;leg<=5;leg++){
      const x=from[0]+(to[0]-from[0])*leg/5,z=from[1]+(to[1]-from[1])*leg/5
      Object.assign(h,{landed:false,spin:1,x,z,y:600,vx:0,vy:0,vz:0,a:-2.4});p.x=x;p.z=z;G.keys.clear()
      for(let i=0;i<150&&!(town.current(h.x,h.z)?.built&&debug.ready());i++){h.y=600;h.vy=0;await wait(200)}
      h.y=floor(h.x,h.z)+40;h.landed=false;G.keys.add('KeyW');await wait(3500)
      const things=[];for(const t of town.tiles.values())t.g?.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&things.length<4000){v.setFromMatrixPosition(o.matrixWorld);const d=v.distanceTo(camera.position);if(d<250)things.push([d,o])}})
      things.sort((a,b)=>a[0]-b[0]);const few=things.slice(0,20).map(q=>q[1]),last=new Map(),rows=[];let most=0,off=0
      for(let i=0;i<150&&test.heli.at;i++){
        await new Promise(requestAnimationFrame);O.fillCamera(cam,camera,1920,1080);const k=540/Math.tan(camera.fov*Math.PI/360)
        for(const o of few){
          O.fillHead(own,0,o.matrixWorld);v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);if(v.z>-2)continue
          const c=card(),e=[(c[0]/-c[2]-v.x/-v.z)*k,(c[1]/-c[2]-v.y/-v.z)*k],w=last.get(o);off=Math.max(off,Math.hypot(...e));if(w)most=Math.max(most,Math.hypot(e[0]-w[0],e[1]-w[1]));last.set(o,e)
        }
        v.set(h.x,h.y,h.z).applyMatrix4(camera.matrixWorldInverse);rows.push([G.elapsed*1000,v.x,v.y,v.z])
      }
      const shake=c=>{let w=0;for(let i=2;i<rows.length;i++){const a=rows[i][0]-rows[i-1][0],b=rows[i-1][0]-rows[i-2][0];if(a>1&&b>1)w=Math.max(w,Math.abs((rows[i][c]-rows[i-1][c])/a-(rows[i-1][c]-rows[i-2][c])/b)*16.7)}return +w.toFixed(4)}
      out['etapp '+leg]={km:Math.round(Math.hypot(h.x,h.z)/1000),kiirus:+Math.hypot(h.vx,h.vz).toFixed(0),asju:few.length,lähim_m:things[0]&&Math.round(things[0][0]),nihe_px:+off.toFixed(3),hüpe_px:+most.toFixed(3),masin_pildis_m:[1,2,3].map(shake)}
    }
    G.keys.clear();return out
  }).catch(e=>e.message.slice(0,300)))
}
say('vead',[...A.errors,...B.errors].slice(0,8));await browser.close();process.exit()
