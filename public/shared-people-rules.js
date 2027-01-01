// B1922: the people one page used to make for itself (Tõnu, Helmi, Arvo, Kertu, Malle, the gang fight, the motorcade,
// Kapajev) are the same for all players near them. Who stands where, and when, comes from the shared clock and the place
// alone, so every page works it out without a message. The server keeps only what the clock cannot know: who is busy with
// somebody, where that one has been taken to, and what has happened to them. That is a short note under the person's key,
// and every change of it goes whole to those near by, so a page that comes late asks once and has it all.
// Pure: the pages, the server (server/msg/people.mjs) and the tests run the same book().
import {cityDay} from './flags-rules.js'
import {dayMs,cityEpoch} from './clock.js'
import {dice} from './gang-rules.js'
import {speed,gap,centre,square} from './motorcade-rules.js'
import {spot as garage} from './kapajev-rules.js'
import {spot as bridge} from './kaarsild-pair-rules.js'
import {placeAt,places,shiftOf,slot as half,stay} from './helper-rules.js'
export {dice}

// By the first letter of a key: c care, s shady, g gang fight, m motorcade, k Kapajev, l the two on Kaarsild (B1784). cell: metres of the square one
// person belongs to, always inside one 300 m tile, so whoever has the tile has the person; slot: ms one stays, or, with stay
// (B2258), from one to the next, of which one is there for stay ms; reach:
// how far off a player may be who takes them, and far: whoever does something to them (a shot carries).
export const kinds={
  c:{cell:100,slot:half,stay,reach:40,far:260,events:{h:2}},
  s:{cell:150,slot:240e3,reach:30,far:260,events:{h:2}},
  g:{cell:150,slot:180e3,reach:30,far:260,events:{s:0,c:0,p:0,h:3,b:1,e:0}},
  m:{cell:300,slot:dayMs,reach:40,far:500,events:{s:0,x:0,g:0,h:3,a:0,f:0,t:0}},
  k:{cell:300,slot:0,reach:25,far:260,events:{h:2,p:0}},
  l:{cell:300,slot:0,reach:0,far:260,events:{h:2}},
}
// Those who are always the same, each at one place: their keys, and where. Nobody takes the two on the bridge anywhere.
const fixed={k:{keys:['k:0,0:0'],at:garage},l:{keys:['l:0,0:0','l:0,0:1'],at:bridge}}
// Told to those within TELL m; a page asks again after ASK m. HOLD: ms without a word until somebody is free again;
// LEFT: the same after their helper has gone (the same identity may come back to them in that time); BEAT: the helper's word.
export const TELL=700,ASK=200,HOLD=30e3,LEFT=8e3,BEAT=3e3,MOST=400,LIST=40
const BURST=16,RATE=5

export const keyOf=(kind,cx,cz,n)=>kind+':'+cx+','+cz+':'+n
export function parse(k){
  const m=typeof k==='string'&&k.length<40&&/^([csgmkl]):(-?\d{1,5}),(-?\d{1,5}):(\d{1,9})$/.exec(k)
  return m?{kind:m[1],cx:+m[2],cz:+m[3],n:+m[4]}:null
}
export const cellAt=(kind,x,z)=>{const s=kinds[kind].cell;return [Math.floor((x+150)/s),Math.floor((z+150)/s)]}
// B2258: somebody who needs help belongs to a place, not to the middle of a square.
export const middle=(kind,cx,cz)=>{const q=kind==='c'&&placeAt(cx,cz);if(q)return {x:q.x,z:q.z};const s=kinds[kind].cell;return {x:(cx+.5)*s-150,z:(cz+.5)*s-150}}
export function seedOf(k){
  let h=2166136261
  for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619)
  return Math.floor(dice(h,7)*2**32)>>>0
}
export const rolls=(seed,n=20)=>()=>dice(seed,n++)
// The people of a kind change cell by cell, not all at one moment.
const shift=(kind,cx,cz)=>kind==='c'?shiftOf(placeAt(cx,cz)||{i:0}):seedOf(kind+cx+','+cz)%kinds[kind].slot
export function slotAt(kind,cx,cz,now){
  if(fixed[kind])return 0
  if(kind==='m')return Math.max(0,cityDay(now))
  return Math.floor((now+shift(kind,cx,cz))/kinds[kind].slot)
}
export function endOf(kind,cx,cz,n){
  if(fixed[kind])return Infinity
  if(kind==='m')return cityEpoch+(n+.5)*dayMs
  return bornOf(kind,cx,cz,n)+(kinds[kind].stay||kinds[kind].slot)
}
// When this one came.
export const bornOf=(kind,cx,cz,n)=>n*kinds[kind].slot-shift(kind,cx,cz)
// The keys of a kind whose cells come within r m of x,z now.
export function keysNear(kind,x,z,r,now){
  if(kind==='c'){ // B2258: only at their places
    const out=[];for(const q of places)if(Math.abs(q.x-x)<=r&&Math.abs(q.z-z)<=r){const n=slotAt(kind,q.cx,q.cz,now);if(now<endOf(kind,q.cx,q.cz,n)&&present(seedOf(keyOf(kind,q.cx,q.cz,n)),CARE))out.push(keyOf(kind,q.cx,q.cz,n))}
    return out
  }
  const out=[],[a,b]=cellAt(kind,x-r,z-r),[c,d]=cellAt(kind,x+r,z+r)
  for(let i=a;i<=c;i++)for(let j=b;j<=d;j++)out.push(keyOf(kind,i,j,slotAt(kind,i,j,now)))
  return out
}

// ---- The note: {k, by (who is busy with them, 0 nobody), at (ms, since when), x, z, m (the kind's own small number),
// g (where to: numbers), c (a word: which car), ev: [[what, ms, who, …]], h (motorcade: metres driven, since, rolling),
// gone (ms, when it was over)}. beat, left and uid stay on the server.
const wire=({k,by,at,x,z,m,g,c,ev,h,gone})=>({k,by,at,x,z,...m&&{m},...g&&{g},...c&&{c},...ev.length&&{ev},...h&&{h},...gone&&{gone}})
export const happened=(r,what)=>r?.ev?.findLast(e=>e[0]===what)
const settled=r=>r.ev.some(e=>e[0]==='b'||e[0]==='e')
const spared=(r,now)=>r.by&&!(now-r.beat>HOLD)
export const rolled=(h,now)=>h[2]?h[0]+Math.max(0,now-h[1])/1000*speed:h[0]

const num=(v,most)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=most
const whole=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi
// What a page may ask, made anew: {o:'near'} or {k,o,x,z,…}, o one of t take, u where they are now, f let go, d done,
// e something happened. null for anything else.
export function clean(m){
  if(!m||typeof m!=='object')return null
  if(m.o==='near')return {o:'near'}
  const key=parse(m.k)
  if(!key||!['t','u','f','d','e'].includes(m.o)||!num(m.x,1e6)||!num(m.z,1e6))return null
  if(fixed[key.kind]&&!fixed[key.kind].keys.includes(m.k)||key.kind==='l'&&m.o!=='e')return null
  const op={k:m.k,o:m.o,x:Math.round(m.x*100)/100,z:Math.round(m.z*100)/100}
  if(m.m!==undefined){if(!whole(m.m,0,255))return null;op.m=m.m}
  if(m.g!==undefined){
    if(!Array.isArray(m.g)||m.g.length>4||!m.g.every(v=>num(v,1e6))||m.g.length>1&&Math.hypot(m.g[0]-m.x,m.g[1]-m.z)>300)return null
    op.g=m.g.map(v=>Math.round(v*100)/100)
  }
  if(m.c!==undefined){if(typeof m.c!=='string'||!/^[\w:.,-]{1,60}$/.test(m.c))return null;op.c=m.c}
  if(m.o==='e'){
    const list=kinds[key.kind].events
    if(!Array.isArray(m.e)||!Object.hasOwn(list,m.e[0])||m.e.length!==list[m.e[0]]+1||!m.e.slice(1).every(v=>whole(v,-1000,1000)))return null
    op.e=[...m.e];op.t=num(m.t,1e14)?Math.round(m.t):0
  }
  return op
}

// One city's notes. q: the player {id,uid,x,z,room}. do() gives the note to tell, null when it is refused,
// undefined when there is nothing new in it.
export function book(){
  const notes=new Map()
  const free=(r,now)=>{
    if(r.k[0]==='g'&&!settled(r))r.ev.push(['u',now,r.by])
    if(r.k[0]==='c')r.m&=~1 // no longer on anybody's back
    r.by=0;r.at=now;r.left=0;r.uid=''
  }
  function start(op,key,q,now){
    // Somebody not noted yet: only one who is there now, and in their own square.
    // The slot before counts for somebody already being helped when this server started.
    const slot=d=>slotAt(key.kind,key.cx,key.cz,now+d)
    if(!fixed[key.kind]&&slot(0)!==key.n&&slot(5e3)!==key.n&&!(op.o==='t'&&slot(0)===key.n+1))return null
    if(key.kind==='c'&&(!placeAt(key.cx,key.cz)||op.o==='t'&&now>endOf('c',key.cx,key.cz,key.n)+90e3))return null // B2258
    const c=middle(key.kind,key.cx,key.cz),room=key.kind==='m'?600:kinds[key.kind].cell
    if(key.kind==='m'&&Math.hypot(c.x-square[0],c.z-square[1])>centre+300)return null
    const own=fixed[key.kind]?.at
    if(own?Math.hypot(op.x-own.x,op.z-own.z)>(key.kind==='l'?45:30):Math.abs(op.x-c.x)>room||Math.abs(op.z-c.z)>room)return null
    if(notes.size>=MOST)return null
    return {k:op.k,by:0,at:now,x:op.x,z:op.z,m:0,ev:[],beat:now}
  }
  function change(r,op,kind,q,now){
    const mine=r.by===q.id
    if(r.gone)return false
    if(op.o==='t'){
      if(r.by&&!mine&&spared(r,now)&&!(r.left&&r.uid&&r.uid===q.uid)||kind==='g'&&(settled(r)||r.ev.length>30))return false
      if(mine)return false
      for(const o of notes.values())if(o!==r&&o.by===q.id&&!o.gone&&o.k[0]===kind)return false // one at a time; B1795: whoever has been helped does not count
      if(r.by)free(r,now)
      r.by=q.id;r.uid=q.uid||'';r.left=0;r.at=r.beat=now
      if(op.m!==undefined)r.m=op.m
      if(op.g)r.g=op.g
      if(op.c)r.c=op.c
      if(kind==='g')r.ev.push(['q',now,q.id])
    }else if(op.o==='e'){
      const what=op.e[0],t=Math.min(now,Math.max(now-3e3,op.t||now)),has=w=>r.ev.some(e=>e[0]===w)
      if(kind!=='m'&&Math.hypot(op.x-r.x,op.z-r.z)>150)return false
      if(kind==='g'&&(what==='b'||what==='e')&&(!mine||settled(r)))return false
      if(['s','c','f','t'].includes(what)&&has(what))return false
      if((kind==='g'&&what==='p'||what==='a')&&has(what))return false
      if(kind==='k'&&what==='p'&&(!mine||now-(happened(r,'p')?.[1]??0)<45e3))return false
      if(kind==='m'){
        if(what==='s')r.h=[3*gap+1,t,1]
        else if(!r.h)return false
        else if(what==='x'||what==='g'){
          if(!!r.h[2]===(what==='g'))return false
          r.h=[Math.round(rolled(r.h,t)*100)/100,t,what==='g'?1:0]
          if(what==='g')r.ev=r.ev.filter(e=>e[0]!=='h'&&e[0]!=='a') // the guards get in again
          r.x=op.x;r.z=op.z;return true
        }else if(what==='f'&&!mine||what==='t'&&!has('f')||what==='h'&&r.h[2])return false
      }
      if(what==='h'){
        const [,a,b,c]=op.e
        if(kind==='g'||kind==='m'){if(c===undefined||r.ev.some(e=>e[0]==='h'&&e[3]===a)||a<0||a>5)return false}
        else r.ev=r.ev.filter(e=>e[0]!=='h')
        r.ev.push(['h',t,q.id,...op.e.slice(1)])
        if(kind==='c'||kind==='k'){if(r.by)free(r,now)}
        if(kind==='s'){r.by=0;r.gone=t}
        if(kind==='m'&&!has('a'))r.ev.push(['a',t,q.id]) // the other guard shoots back at whoever did it
        if(kind==='m'&&new Set(r.ev.filter(e=>e[0]==='h').map(e=>e[3])).size>1&&!has('f'))r.ev.push(['f',t,q.id])
        if(kind!=='c'&&kind!=='s')return true
      }else{
        if(kind==='k')r.ev=r.ev.filter(e=>e[0]!==what)
        r.ev.push([what,t,q.id,...op.e.slice(1)])
      }
      if(kind==='g'||kind==='m'||kind==='k')return true
    }else{
      if(!mine)return false
      const same=op.o==='u'&&(op.m??r.m)===r.m&&(!op.c||op.c===r.c)&&Math.hypot(op.x-r.x,op.z-r.z)<.3
      r.beat=now;r.left=0
      if(same)return 'quiet'
      if(op.m!==undefined)r.m=op.m
      if(op.c)r.c=op.c
      if(op.o==='f')free(r,now)
      if(op.o==='d')r.gone=now
    }
    r.x=op.x;r.z=op.z
    return true
  }
  return {
    notes,
    has:k=>notes.has(k),
    get:k=>{const r=notes.get(k);return r?wire(r):null},
    put:r=>notes.set(r.k,{ev:[],m:0,beat:r.at,...r}),
    do(op,q,now){
      const key=parse(op.k),{reach,far}=kinds[key.kind],off=Math.hypot(op.x-q.x,op.z-q.z)
      let r=notes.get(op.k)
      // B2138: whoever went in at a door lets go of the one they were helping from in there.
      const away=op.o==='f'&&r?.by===q.id&&Math.hypot(op.x-r.x,op.z-r.z)<=far
      if(!away&&(q.room!=='city'||off>(op.o==='t'?reach:far)))return null
      r||=start(op,key,q,now)
      const done=r&&change(r,op,key.kind,q,now)
      if(!done)return null
      notes.set(op.k,r);return done==='quiet'?undefined:wire(r)
    },
    near(q,r=TELL){
      return [...notes.values()].map(o=>[Math.hypot(o.x-q.x,o.z-q.z),o]).filter(o=>o[0]<r).sort((a,b)=>a[0]-b[0]).slice(0,LIST).map(o=>wire(o[1]))
    },
    // Whoever is held by somebody gone, elsewhere or silent is free again; a note nobody needs any more is thrown away.
    // here(id): whether that player is in the city now. Gives the notes to tell.
    tick(now,here){
      const out=[]
      for(const r of notes.values()){
        if(r.by&&!r.gone){
          if(here(r.by))r.left=0
          else r.left||=now
          if(r.left&&now-r.left>=LEFT||now-r.beat>HOLD){free(r,now);out.push(wire(r))}
        }
        const {kind,cx,cz,n}=parse(r.k),last=Math.max(r.at,r.gone||0,r.beat,...r.ev.map(e=>e[1]))
        if((!r.by||r.gone)&&now-last>(kind==='k'?600e3:150e3)&&(fixed[kind]||now>endOf(kind,cx,cz,n)+5e3))notes.delete(r.k)
      }
      return out
    }
  }
}
// The messages a connection may still send: s is its own state.
export function allow(s,now){
  s.left=Math.min(BURST,(s.left??BURST)+(now-(s.at??now))/1000*RATE);s.at=now
  if(s.left<1)return false
  s.left--;return true
}

// ---- What the pages work out by themselves.
// Whether anybody comes there this time, by its seed: to a place for those who need help four times of five, the shady types by the quarter.
export const HOT=.35,TOWN=.1,CARE=.8,GANG=.5
export const present=(seed,share)=>dice(seed,3)<share
// Their time is up: they walk off along the street for OFF s, then they are gone.
export const OFF=7
export const strolled=(at,a,ms,pace=1.3)=>{const d=Math.max(0,ms)/1000*pace;return {x:at.x+Math.sin(a)*d,z:at.z+Math.cos(a)*d}}
// How a hit put them down, by number on the wire.
export const hows=['shot','blow','car','blast']
export const taken=(who,name)=>who+' on praegu ametis · temaga tegeleb '+name
