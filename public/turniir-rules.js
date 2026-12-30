// B2034: the tournament ground before the Viru Gate. At fixed hours of the city's day two knights fight a show whose every
// step follows from the shared clock and the number of the show, so all who watch see the same fight. Between the shows a
// player takes a borrowed sword and shield against one of the knights or another player; that bout is judged by the server
// (server/turniir.mjs) by the measures below. Nobody dies: the loser ends on one knee. Pure, for the page, the server and
// the tests; the drawing is turniir-art.js, the poses turniir-pose.js.
import {dayMs,cityEpoch} from './clock.js'
import {headingOf} from './facing.js'

// ---- The ground: u runs along the flower kiosks from the gate to the east, v to them. The street's middle stays 1.6 m off
// its northern side and the way along the flowers half a metre off the southern one.
export const ring={x:928.4,z:205.9,a:.0997,u:4.2,v:2.6,gate:.85} // gate: half the opening in both short sides
const C=Math.cos(ring.a),S=Math.sin(ring.a)
export const world=(u,v)=>({x:ring.x+u*C+v*S,z:ring.z-u*S+v*C})
export const local=(x,z)=>{const dx=x-ring.x,dz=z-ring.z;return {u:dx*C-dz*S,v:dx*S+dz*C}}
export const inRing=(x,z,m=0)=>{const q=local(x,z);return Math.abs(q.u)<ring.u+m&&Math.abs(q.v)<ring.v+m}
export const facing=(from,to)=>{const a=world(from.u,from.v),b=world(to.u,to.v);return headingOf(b.x-a.x,b.z-a.z)}
export const near={build:95,drop:125,hear:45,join:9}
export const knights=[{id:'raudrein',name:'Raud-Rein',color:0xb3262b,home:{u:-5.5,v:-1.5}},{id:'plekkpeeter',name:'Plekk-Peeter',color:0x2b57a5,home:{u:5.5,v:1.5}}]
export const herald={id:'heerold',name:'Heerold Eevald',u:5.75,v:-1.7}
// Those who watch stand past the short sides, off both ways.
export const watchers=[{u:-6.9,v:.7},{u:-6.1,v:-.5},{u:6.6,v:-.6},{u:6.9,v:.7}]
// Where the two of a bout begin.
export const marks=[{u:-1.7,v:0},{u:1.7,v:0}]

// ---- The shows: numbered through the days; t is the seconds since one began, below 0 while its people are called.
export const hours=[11,15,19],early=25
const perDay=hours.length,midnight=epoch=>epoch-dayMs/2 // the epoch is a noon
export const startOf=(id,epoch=cityEpoch)=>midnight(epoch)+(Math.floor(id/perDay)+hours[id%perDay]/24)*dayMs
export function nextShow(now,epoch=cityEpoch){
  for(let id=Math.max(0,Math.floor((now-midnight(epoch))/dayMs)*perDay);;id++)if(startOf(id,epoch)>now)return {id,start:startOf(id,epoch)}
}
export function showAt(now,epoch=cityEpoch){
  const day=Math.max(0,Math.floor((now-midnight(epoch))/dayMs))
  for(let id=day*perDay;id<(day+1)*perDay;id++){
    const t=(now-startOf(id,epoch))/1000
    if(t>=-early&&t<plan(id).end)return {id,t,start:startOf(id,epoch)}
  }
  return null
}
// The watchers are there by day.
export const awake=minutes=>minutes>=480&&minutes<1320

// ---- The measures of a fight, in metres and milliseconds; the show keeps them too.
export const M={reach:2.15,slack:.35,arc:1.05,cover:1.5,windup:430,quick:230,cooldown:900,show:820,parry:330,rearm:650,hold:2300,rest:700,reel:1050,counter:1300,
  safe:450,life:5,count:3500,length:75e3,after:6000,wait:60e3,push:.45,step:.4,gap:1.75}
export const prize=15,reason='turniir'
export const near2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Whether a stroke from one who stands at a (x,z, facing a.a) meets who stands at b.
export function meets(a,b,slack=M.slack){
  const u=b.x-a.x,v=b.z-a.z,d=Math.hypot(u,v)
  return d<=M.reach+slack&&(d<.4||-(u*Math.sin(a.a)+v*Math.cos(a.a))/d>=Math.cos(M.arc))
}
// Whether b's shield is between him and who strikes from a.
export function covered(b,a){const u=a.x-b.x,v=a.z-b.z,d=Math.hypot(u,v);return d<.4||-(u*Math.sin(b.a)+v*Math.cos(b.a))/d>=Math.cos(M.cover)}

// ---- The show, worked out once from its number.
export function luck(id,k){let h=Math.imul(id+1,0x27d4eb2d)^Math.imul(k+11,0x165667b1);h=Math.imul(h^h>>>15,0x85ebca6b);return ((h^h>>>13)>>>0)/4294967296}
const open=['Head linlased ja kaugelt tulnud turistid! Turniir algab!','Kes piletit ei ostnud, see vaatab ka. Pilet on tasuta!']
const calls={hit:['Tabamus! Seda on homme tunda.','Pihtas! Plekksepp hõõrub käsi.','Otse kilbi kõrvalt! Kilp ei osanud midagi öelda.','Tabas! Publik ohkab, rüütel ka.'],
  parry:['Tõrje! Nagu ämma küsimus pulmalauas.','Ilus tõrje! Selle eest hinde saab.'],block:['Kilp pidas. Kilp ongi tark pool.','Kilpi! Mölk läheb arvele.'],
  miss:['Mööda! Tuul sai haavata.','Mööda! Õhk palub vabandust.']}
const over=['Kaotaja jääb ellu, ainult uhkus vajab õmblemist.','Mõlemad saavad suppi. Võitja saab lihaga.','Verd ei tulnud, ketšupit pole eelarves.']
const begin='Turniir algab kohe! Astuge köie äärde, aga mitte üle.',bow=knights[0].name+' punases, '+knights[1].name+' sinises. Kummardus!'
const back=k=>'Vastulöök! '+k.name+' ei tänanud isegi.',wins=k=>k.name+' võitis!'
// B2308: the score stands on the plate; say: the words without it, which have a clip.
const called=(scored,score,say)=>({text:(scored?score[0]+' : '+score[1]+'. ':'')+say,say})
// Between the fights: the herald's words and those of the talk with him, and the knights', whom one may ask.
export const words={calls:['Kes julgeb? Mõõk on laenuks, au jääb endale!','Võitjale '+prize+' eurot, kaotajale kogemus!','Kilp ette, telefon taskusse!','Rüütel otsib vastast. Hambaarst on teisel pool tänavat.'],
  draw:'Viik! Kohtunik sõi samal ajal saiakest.',swords:'Mõõgad välja!',soon:'Rüütlid võitlevad varsti! Jää vaatama!',busy:'„Plats on kinni. Vaata ja õpi, järgmine oled sina.“',show:'„Praegu võitlevad rüütlid. Tule pärast nende suppi.“',
  wait:'„Hüüan su nime, aga vastased uurivad kõik äkki oma telefoni.“',ask:'„Mõõk ja kilp on laenuks. Viis tabamust ja vastane on põlvili, keegi ei sure.“'}
export const knightLines=['Mina räägin ainult mõõgaga.','Kiiver on kinni, ma ei kuule.','Küsi heeroldilt.']
export const voiced=[...[begin,bow,...open,...Object.values(calls).flat(),...over,...knights.flatMap(k=>[back(k),wins(k)]),...words.calls,words.draw,words.swords,words.soon,words.busy,words.show,words.wait,words.ask]
  .map(text=>({who:herald.name,voice:'m2',text})),...knightLines.map(text=>({who:'rüütel',voice:'m',text}))]
export const needs=4 // strokes that decide the show
const kept=new Map()
// {end, winner, beats:[{t (the stroke lands), i (who strikes), r, side, score}], keys:[{t,u:[..]}], lines:[{t,text}], over}
export function plan(id){
  if(kept.has(id))return kept.get(id)
  const winner=luck(id,1)<.5?0:1,score=[0,0],beats=[],keys=[{t:-early,u:[knights[0].home.u,knights[1].home.u]},{t:0,u:[knights[0].home.u,knights[1].home.u]},{t:4,u:[-M.gap,M.gap]}]
  const lines=[{t:-early+2,text:begin},{t:.3,text:open[id%open.length]},{t:4.2,text:bow}]
  let t=9,mid=0,k=2,last=-1,told=''
  const pick=(list,x)=>{let n=Math.floor(x*list.length);if(list[n]===told)n=(n+1)%list.length;return told=list[n]}
  keys.push({t:7,u:[-M.gap,M.gap]},{t:8.2,u:[-M.gap/2,M.gap/2]})
  while(score[winner]<needs&&k<400){
    // Who strikes: rather the other one than the same again. The winner is not told in advance by more than a little.
    const tired=beats.length>13,i=tired?winner:luck(id,k++)<(last===0?.35:last===1?.65:.5)?0:1,x=luck(id,k++),foe=1-i
    let r=tired||x<.38?'hit':x<.6?'parry':x<.82?'block':'miss'
    if(r==='hit'&&i!==winner&&score[i]>=needs-1)r='block'
    const dir=i?-1:1
    if(r==='miss'&&Math.abs(mid+dir*.9)>1.9)r='block' // no room behind to step out of it
    if(r==='hit')score[i]++
    const side=beats.length%2,push={hit:.35,parry:-.25,block:.3,miss:.9}[r]
    // Who gives way steps back, before the stroke when it misses; the other follows. Both stay off the ropes.
    const to=Math.max(-1.9,Math.min(1.9,mid+dir*push)),u=(a,b)=>i?[b,a]:[a,b],at=(m,s)=>m+s*dir*M.gap/2
    keys.push({t:t-.45,u:u(at(mid,-1),at(mid,1))})
    if(r==='miss')keys.push({t:t-.05,u:u(at(mid,-1)+dir*.3,at(to,1))})
    else keys.push({t,u:u(at(mid,-1)+dir*.15,at(mid,1))})
    keys.push({t:t+.55,u:u(at(to,-1),at(to,1))})
    beats.push({t,i,r,side,score:[...score]})
    if(r!=='block'||luck(id,k)<.4)lines.push({t:t+.35,...called(r==='hit',score,pick(calls[r],luck(id,k+900)))})
    k++;mid=to;last=i
    // A parry is answered at once.
    if(r==='parry'&&luck(id,k++)<.7&&(score[foe]<needs-1||foe===winner)){
      const s=t+1.05,m2=Math.max(-1.9,Math.min(1.9,mid-dir*.35));score[foe]++
      keys.push({t:s,u:u(at(mid,-1),at(mid,1)-dir*.12)},{t:s+.5,u:u(at(m2,-1),at(m2,1))})
      beats.push({t:s,i:foe,r:'hit',side:1-side,quick:true,score:[...score]});lines.push({t:s+.35,...called(true,score,back(knights[foe]))})
      mid=m2;last=foe;t=s
    }
    t+=2.1+1.3*luck(id,k++)
  }
  const done=beats.at(-1).t,end=done+15,stay=keys.at(-1).u
  lines.push({t:done+1.4,text:knights[winner].name+' võitis '+score[winner]+' : '+score[1-winner]+'!',say:wins(knights[winner])},{t:done+4.6,text:over[id%over.length]})
  keys.push({t:done+9,u:stay},{t:end-1.5,u:[knights[0].home.u,knights[1].home.u]},{t:end,u:[knights[0].home.u,knights[1].home.u]})
  lines.sort((a,b)=>a.t-b.t)
  const p={id,winner,score,beats,keys,lines,over:done,end}
  if(kept.size>5)kept.clear()
  kept.set(id,p);return p
}
// How far a stroke gets: to the body, or to the shield before it.
export const strokeOf={hit:1,block:.8,parry:.8}
const smooth=f=>f*f*(3-2*f)
const between=(keys,t,i)=>{
  let k=1;while(k<keys.length-1&&keys[k].t<t)k++
  const a=keys[k-1],b=keys[k],f=Math.max(0,Math.min(1,(t-a.t)/Math.max(.01,b.t-a.t)))
  return a.u[i]+(b.u[i]-a.u[i])*(b.t-a.t>2?f:smooth(f))
}
// How far to the side of the middle one stands: at home beside the opening, in the ring on its line.
const aside=(u,v)=>v*Math.max(0,Math.min(1,(Math.abs(u)-3)/1.8))
// Knight i at second t of show id, written into out: {u,v,at (what he looks at, u), act, age (s), side, quick, guard (s), bow}
export function sample(id,t,i,out={}){
  const p=plan(id),{beats}=p
  out.u=between(p.keys,t,i);out.v=aside(out.u,knights[i].home.v);out.act='';out.age=0;out.side=0;out.quick=false;out.stopped=0;out.guard=0;out.bow=0
  if(t>4.4&&t<6.6)out.bow=Math.sin((t-4.4)/2.2*Math.PI)
  for(let k=beats.length-1;k>=0;k--){
    const b=beats[k],w=(b.quick?M.quick:M.windup)/1000
    if(t<b.t-w-.35)continue
    if(b.i===i){
      if(t>=b.t-w&&t<b.t-w+M.show/1000&&!(b.r==='parry'&&t>=b.t)){out.act='cut';out.age=t-b.t+w;out.side=b.side;out.quick=!!b.quick;out.stopped=strokeOf[b.r]||0}
      else if(b.r==='parry'&&t>=b.t&&t<b.t+M.reel/1000){out.act='reel';out.age=t-b.t}
    }else{
      const up=b.r==='parry'?.2:b.r==='block'?.5:0
      if(up&&t>=b.t-up&&t<b.t+.45){out.guard=Math.min(1,(t-b.t+up)/.14);if(t>=b.t){out.act='shield';out.age=t-b.t}}
      if(b.r==='hit'&&t>=b.t&&t<b.t+.6){out.act='hurt';out.age=t-b.t}
    }
    if(out.act||out.guard||t>b.t+1.1)break
  }
  if(t>p.over+.6&&t<p.over+8.5){out.act=i===p.winner?'win':'kneel';out.age=t-p.over-.6;out.left=p.over+8.5-t}
  return out
}
// The line of the herald at second t of a show, or null.
export function lineAt(id,t){let q=null;for(const l of plan(id).lines){if(l.t>t)break;q=l}return q&&t<q.t+3.6?q:null}
// What there is to hear of a show between the seconds a and b: the strokes that land.
export const landed=(id,a,b)=>plan(id).beats.filter(q=>q.t>a&&q.t<=b)

// ---- The words of a bout.
export const dots=(n,of=M.life)=>'●'.repeat(Math.max(0,n))+'○'.repeat(Math.max(0,of-n))
export const errors={far:'Tule heeroldi juurde',busy:'Plats on kinni, oota oma korda',show:'Rüütlite võitlus algab kohe, tule pärast seda',ride:'Mõõgaga ainult jalgsi',self:'Iseendaga siin ei võidelda'}
