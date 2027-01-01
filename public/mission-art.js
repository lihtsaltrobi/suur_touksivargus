// B2011: how each kind of work of a mission (mission-steps.js) looks in the street. mission.js makes one for the part that
// is on and asks it for a picture each frame.
//   arts.kind({d: the part, hit(i, kind), inside(), m(): my number, body(m): the figure of that player or companion})
//   -> {draw(s: the kind's view, now, time, v: the mission's view), clear(), from?(i): where opponent i stands, cast?()}
// The opponents of wave and escape are plain. Those with a mind of their own (fight, sneak, chase; mission-foes.js) are drawn
// from what the server says of each (mission-cast.js).
import {T,group,box,cyl,orb,spire,sign,vehicle,batch,dispose} from './art.js'
import {rival,sample,posed,height,speakers} from './mission-cast.js'
import {S} from './mission-foes.js'
import {stepNpc} from './npc-motion.js'
import {locals} from './local-npcs.js'
import {fall as goDown} from './falls.js'
import {headingOf} from './facing.js'
import {wave as waveAt} from './mission-steps.js'
import {trickArts} from './mission-tricks-art.js' // B2014
import {firmArts,firmThings} from './mission-firm-art.js' // B2109
import {cleanArts,cleanThings} from './mission-clean-art.js' // B2111
import {isleArts,isleThings,withRiders,withHeld,withTorch} from './mission-isle-art.js' // B2394
import {seaArts,seaThings} from './mission-sea-art.js'
import {flockArts,flockThings} from './mission-flock-art.js'
import {maskArts,maskThings} from './mission-mask-art.js'
import {ristThings} from './mission-rist-art.js'
import {lightsArts} from './mission-lights-art.js'
import {cellarArts} from './mission-cellar-art.js'
import {wakeArts} from './mission-wake-art.js'
import {personOf} from './mission-people.js'
import {p,net,outside,distance,floor} from './game.js'
import {sayOver} from './chats-bubble.js'

const FAR=220
const cone=(g,r,h,y,z=0)=>spire(g,0x2f6b3c,0,y+h/2-.1,z,r*2,h,r*2)
// A flat ring on the ground round a place; full: how much of it is bright (0 to 1).
export function ring(o,r,color=0xffd34d){
  const g=group(outside,o.x,floor(o.x,o.z,o.up&&o.up+12)+.06,o.z),mat=new T.MeshBasicMaterial({color,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide})
  const m=new T.Mesh(new T.RingGeometry(r-.16,r,48),mat);m.rotation.x=-Math.PI/2;g.add(m)
  let next=0
  return {g,mat,draw(now){g.visible=distance(o)<FAR;if(now>next){next=now+700;g.position.y=floor(o.x,o.z,o.up&&o.up+12)+.06}},clear(){dispose(g)}} // the ground may come later than the ring
}
const rings=(list,r,color)=>{const l=list.map(o=>ring(o,o.r||r,color));return {l,draw:now=>l.forEach(q=>q.draw(now)),clear:()=>l.forEach(q=>q.clear())}}
// Small things by name (a part's `thing`); a new one is a line here.
const props={
  box(g){box(g,0xb98a52,0,.22,0,.5,.44,.4);box(g,0x7a5a3c,0,.45,0,.52,.03,.12)},
  flask(g){cyl(g,0x2f6f8f,0,.3,0,.24,.5,.24);cyl(g,0xd7dde0,0,.6,0,.18,.14,.18);box(g,0x1d3440,.17,.32,0,.06,.3,.06)},
  battery(g){box(g,0x2b3138,0,.13,0,.34,.24,.2);box(g,0x35e08a,0,.26,0,.14,.02,.1);box(g,0x9aa3a8,0,.3,0,.2,.03,.04)}, // B2014
  // A snowman whose arms are a scooter's handlebar. memm: dressed, memmalus: only snow; memmita: without the scooter.
  memm(g){snowman(g,3,true,true)},memmalus(g){snowman(g,3,false,true)},memmita(g){snowman(g,3,true,false)},
  porgand(g){const c=spire(g,0xe8762c,0,.3,0,.18,.5,.18);c.rotation.z=-1.2;box(g,0x5b8f3a,-.2,.36,0,.16,.05,.05)},
  aamber(g){cyl(g,0x8b9299,0,.2,0,.34,.4,.34);cyl(g,0x3f454b,0,.41,0,.3,.02,.3)},
  soed(g){for(let i=0;i<7;i++)orb(g,0x23211f,Math.sin(i*2.4)*.16,.06+(i%2)*.07,Math.cos(i*2.4)*.16,.13,.11,.12)},
  hunnik(g){for(const [x,z,s] of [[0,0,1.9],[1,.3,1.3],[-.9,.4,1.4],[.2,-.9,1.3],[-.3,1,1.1]])orb(g,x?0xe9f0f7:0xf6fafe,x,.12,z,s*1.3,s*1.1,s*1.3);box(g,0x3b6ea5,1.5,.8,-.6,.06,1.7,.06).rotation.z=.25;box(g,0xb9c2ca,1.72,1.65,-.6,.5,.4,.05)},
  jope(g){for(const x of [-.55,.55])box(g,0x35e08a,0,.1,x,.12,.2,.2);for(const [x,y,z,w,h,l] of [[0,.42,0,.66,.5,1.05],[0,.85,-.4,.5,.5,.3],[0,1.14,-.42,.86,.13,.13]])box(g,0x3f7d4c,x,y,z,w,h,l);box(g,0xffd34d,0,1.02,-.6,.2,.08,.04)},
  kraam(g){for(const [x,z,a,c] of [[-.5,.1,.3,0xb98a52],[.4,-.2,1.1,0xa87a45],[0,.6,.7,0xc49a62]]){const b=box(g,c,x,.24,z,.62,.46,.5);b.rotation.y=a}for(let i=0;i<7;i++)orb(g,i%2?0xd98a3d:0x8fb04a,Math.sin(i*2.4)*1.1,.08,Math.cos(i*2.4)*1,.16,.16,.16)},
  // B2014: what 0471 is dressed as, and what it takes.
  mantel(g){box(g,0x7a2f4a,0,.12,0,.5,.12,.7);box(g,0xd9c27a,0,.19,0,.06,.02,.6)},
  kybar(g){cyl(g,0x4a3a6b,0,.1,0,.44,.05,.44);cyl(g,0x5a4a7f,0,.2,0,.26,.18,.26);orb(g,0xe06a8c,.12,.22,.1,.1,.1,.1)},
  sall(g){for(let i=0;i<4;i++)box(g,i%2?0xf0e6c8:0xc0504d,-.27+i*.18,.07,0,.18,.08,.3)},
  vorstid(g){cyl(g,0xd7dde0,0,.05,0,.5,.04,.5);for(let i=0;i<4;i++)cyl(g,0x9c4a2f,-.15+i*.1,.1,0,.07,.32,.07).rotation.x=Math.PI/2},
  tangid(g){for(const s of [-1,1])box(g,0xaab2b8,s*.05,.06,0,.03,.03,.6).rotation.y=s*.09},
  kaas(g){cyl(g,0x2b2f33,0,.1,0,.62,.16,.62);cyl(g,0x9aa3a8,0,.22,0,.1,.08,.1)},
  ehted(g){for(const [x,z,c] of [[-.15,0,0xe04848],[.12,.08,0xf2c94c],[0,-.14,0x4a90e2],[.05,.2,0x8fd06a]])orb(g,c,x,.12,z,.2,.2,.2)},
  taht(g){for(let i=0;i<5;i++){const b=box(g,0xf2c94c,Math.sin(i*1.257)*.14,.2+Math.cos(i*1.257)*.14,0,.1,.24,.05);b.rotation.z=-i*1.257}},
  kuusk(g){cyl(g,0x6b4a2f,0,.12,0,.1,.3,.1);for(let i=0;i<3;i++)cone(g,.42-i*.1,.4,.35+i*.24)},
  vanaema(g){vehicle(g,'Bolt');box(g,0x7a2f4a,0,.86,-.3,.62,.95,.56);box(g,0xd9c27a,0,.86,-.59,.05,.9,.02);orb(g,0xf0d3bd,0,1.55,-.45,.34,.38,.32);orb(g,0xdedede,0,1.62,-.4,.4,.34,.36);cyl(g,0x4a3a6b,0,1.78,-.42,.52,.05,.52);cyl(g,0x5a4a7f,0,1.88,-.42,.3,.18,.3);box(g,0xc0504d,0,1.35,-.42,.46,.12,.44);box(g,0xffd34d,0,1.52,-.63,.1,.04,.03)},
  grill(g){vehicle(g,'Bolt');orb(g,0x2b2f33,0,.95,-.05,.95,.6,.95);cyl(g,0x3a3f45,0,1.06,-.05,.92,.06,.92);for(let i=0;i<5;i++)cyl(g,0x9c4a2f,-.28+i*.14,1.13,-.05,.08,.4,.08).rotation.x=Math.PI/2;box(g,0xaab2b8,.5,1.1,.1,.03,.03,.5)},
  jolupuu(g){vehicle(g,'Bolt');for(let i=0;i<4;i++)cone(g,.8-i*.17,.62,.5+i*.4,-.1);[[.4,.62,.2,0xe04848],[-.45,.7,-.1,0xf2c94c],[.1,.95,.35,0x4a90e2],[-.2,1.3,-.35,0xe04848],[.25,1.35,.05,0x8fd06a],[0,1.62,-.32,0xf2c94c]].forEach(([x,y,z,c])=>orb(g,c,x,y,z,.16,.16,.16));box(g,0xf2c94c,0,2.12,-.1,.26,.26,.06).rotation.z=.78},
  ratas(g){vehicle(g,'Bike',0xb03a3a);for(const d of [-1,1])sign(g,'0471',d*.07,.66,0,.5,.2,'#10231c','#d9ffe9').rotation.y=d*Math.PI/2},
  stove(g){box(g,0x4a4f55,0,.16,0,.6,.1,.44);for(const x of [-.24,.24])for(const z of [-.16,.16])box(g,0x2b2f33,x,.06,z,.04,.12,.04);cyl(g,0x9aa3a8,0,.38,0,.36,.32,.36)}
}
// The lowest `n` balls of a snowman, with its nose, bucket and buttons, round a scooter or without one.
export function snowman(g,n,dressed,bike){
  if(n>0)orb(g,0xf4f8fc,0,.55,0,1.45,1.25,1.45)
  if(n>1)orb(g,0xf8fbfe,0,1.32,0,1.08,.98,1.08)
  if(n>2)orb(g,0xffffff,0,1.94,0,.76,.72,.76)
  if(bike){box(g,0x35e08a,0,.09,.05,.17,.06,2.05);for(const z of [-.95,1.05])cyl(g,0x23282d,0,.1,z,.2,.09,.2).rotation.z=Math.PI/2;box(g,0x2a2f34,0,1.4,-.1,1.5,.055,.055);for(const x of [-.78,.78])box(g,0x16191c,x,1.4,-.1,.2,.085,.085)}
  if(dressed){
    const c=spire(g,0xe8762c,0,1.92,-.55,.15,.42,.15);c.rotation.x=-Math.PI/2
    cyl(g,0x8b9299,0,2.36,.02,.42,.36,.42);cyl(g,0x6f767d,0,2.2,.02,.5,.04,.5)
    for(const x of [-.13,.13])orb(g,0x1f1d1b,x,2.03,-.335,.08,.08,.06)
    for(let i=0;i<3;i++)orb(g,0x1f1d1b,0,1.55-i*.2,-.5-i*.035,.08,.08,.06)
  }
}
// Snow on the ground, lying on the slope as it is, thin at its uneven edge.
function snowField({x,z,r=9}){
  const R=9,N=30,y0=floor(x,z),pos=[0,.1,0],index=[],g=new T.BufferGeometry()
  for(let k=1;k<=R;k++)for(let i=0;i<N;i++){const t=i/N*Math.PI*2,l=r*k/R*(1+(k/R)**2*.12*Math.sin(t*5+x)+(k/R)**2*.07*Math.sin(t*11)),u=Math.sin(t)*l,v=Math.cos(t)*l;pos.push(u,floor(x+u,z+v)-y0+(k===R?-.06:.1+.05*Math.sin(u*1.7)*Math.cos(v*1.3)),v)}
  for(let i=0;i<N;i++){const j=(i+1)%N;index.push(0,1+i,1+j);for(let k=1;k<R;k++){const a=1+(k-1)*N,b=a+N;index.push(a+i,b+i,b+j,a+i,b+j,a+j)}}
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals()
  const o=group(outside),m=new T.Mesh(g,new T.MeshStandardMaterial({color:0xf3f7fb,roughness:1}));m.receiveShadow=true;o.add(m);return o
}
export function thing(name,parent=outside,at){
  if(name==='lumi')return snowField(at)
  const g=group(parent);(props[name]||firmThings[name]||cleanThings[name]||isleThings[name]||seaThings[name]||flockThings[name]||maskThings[name]||ristThings[name]||props.box)(g,at);batch(g);return g}
// Somebody of the other side, in a straw hat and a summer shirt unless the part has another `dress`.
// who: characters of the story instead, by turns (B2014).
export function foe(name,i,hit,gun,dress,who){
  const own=who?.[i%who.length],person=own&&(own.profile?own:personOf(own));if(person)name=person.name // B2109: or the figure itself, of a mission's own people
  const c={i,...rival(name,i,{gun,dress,person}),down:false,seen:false},{g}=c
  if(hit){c.local={actor:g,name,lawful:true,hit:kind=>hit(i,kind)};locals.add(c.local)}
  return c
}
const bye=c=>{if(c.local)locals.delete(c.local);dispose(c.g)}

export const arts={
  ...trickArts,...firmArts,...cleanArts,...isleArts,...seaArts,...flockArts,...maskArts,...lightsArts,...cellarArts,...wakeArts,rist:()=>({draw(){},clear(){}}), // the hill draws its own
 
  reach({d}){const r=ring(d.at,d.r);return {draw:(s,now)=>r.draw(now),clear:r.clear}},
  carry({d,body}){
    const home=d.to&&ring(d.to,d.to.r,0x5fe0c0),list=[]
    return {
      draw(s,now){
        home?.draw(now)
        s.items.forEach(([x,z,by,in_],i)=>{
          const g=list[i]??=thing(d.items[i].thing||d.thing),a=by?body(by):null
          g.visible=!in_&&(!by||!!a)&&Math.hypot(x-p.x,z-p.z)<FAR
          if(!g.visible)return
          if(a)g.position.set(a.position.x-Math.sin(a.rotation.y)*(d.ahead||.5),a.position.y+(d.up??.85),a.position.z-Math.cos(a.rotation.y)*(d.ahead||.5)),g.rotation.y=a.rotation.y // up, ahead (B2109): something big is held lower and further off
          else g.position.set(x,floor(x,z)+(d.items[i].up&&x===d.items[i].x&&z===d.items[i].z?d.items[i].up:0),z) // up (B2394): it waits on a table
        })
      },
      clear(){home?.clear();for(const g of list)dispose(g);list.length=0}
    }
  },
  hold({d}){
    let r=null
    return {draw(s,now){r??=rings(d.spots.slice(0,s.ms.length),d.r);r.draw(now);r.l.forEach((q,i)=>{q.g.visible&&=s.ms[i]<s.full;q.mat.color.setHex(s.on[i]?0x5fe0c0:0xffd34d)})},clear(){r?.clear();r=null}}
  },
  use({d}){
    let list=[]
    return {
      draw(s,now,time){
        if(!list.length)list=s.spots.map((_,i)=>{const o=d.spots[i],g=thing(d.thing);g.position.set(o.x,floor(o.x,o.z),o.z);const lit=group(g);orb(lit,0xff9b3d,0,.13,0,.3,.16,.3);return {g,lit,r:ring(o,1.1)}})
        s.spots.forEach(([by,,done],i)=>{const q=list[i];q.r.draw(now);q.g.visible=q.r.g.visible;if(q.g.visible)q.g.position.y=q.r.g.position.y-.06;q.r.g.visible&&=!done;q.r.mat.color.setHex(by?0x5fe0c0:0xffd34d);q.lit.visible=!!done||!!by&&time%.4<.2})
      },
      clear(){for(const q of list){dispose(q.g);q.r.clear()}list=[]}
    }
  },
  wave({d,hit}){
    let cast=[]
    return {
      cast:()=>cast.map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z,down:c.down})),from:i=>cast[i]?.g.position,
      draw(s,now,time){
        const near=distance(d.at)<FAR
        if(near&&!cast.length)cast=s.hp.map((_,i)=>foe(d.name||'Vastane',i,hit,true))
        for(const c of cast){
          c.g.visible=near
          if(!near)continue
          const up=s.hp[c.i]>0
          if(up||!c.seen){const q=waveAt.place(s,d,c.i,now);c.g.position.set(q.x,floor(q.x,q.z),q.z);c.g.rotation.y=q.a}
          if(up){c.seen=true;stepNpc({position:c.g.position,userData:c.actor.userData},time,c.i)}
          else if(!c.down){c.down=true;if(c.local)c.local.down=true;c.tag.visible=false;goDown(c.g,c.actor,{how:'shot',since:c.seen?net.now():0,seed:c.i*7919});c.seen=true}
        }
      },
      clear(){cast.forEach(bye);cast=[]}
    }
  },
  escape({d}){
    let cast=[],last=0,to=d.to&&ring(d.to,d.to.r)
    return {
      cast:()=>cast.map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z})),from:i=>cast[i]?.g.position,
      draw(s,now,time){
        const dt=Math.min(.2,Math.max(0,time-last));last=time;to?.draw(now)
        while(cast.length<s.foes.length)cast.push(foe(d.name||'Jälitaja',cast.length,null,false,undefined,d.who))
        for(const c of cast){
          // Two places a second come from the server: they run evenly from one to the next.
          const [x,z]=s.foes[c.i],q=c.g.position,u=x-q.x,v=z-q.z,l=Math.hypot(u,v)
          c.g.visible=distance({x,z})<FAR
          if(!c.seen||l>15){q.set(x,0,z);c.seen=true}
          else if(l>.05){const k=Math.min(1,Math.max(6.5,l*2)*dt/l);q.x+=u*k;q.z+=v*k;if(l>.4){const turn=headingOf(u,v)-c.g.rotation.y;c.g.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*10)}}
          if(c.g.visible){q.y=floor(q.x,q.z);stepNpc({position:q,userData:c.actor.userData},time,c.i)}
        }
      },
      clear(){cast.forEach(bye);cast=[];to?.clear();to=null}
    }
  },
  choose:()=>({draw(){},clear(){}}),
  // B2012: they surround, go in, strike and back off.
  fight({d,hit}){
    let cast=[],last=0
    const by=i=>cast.find(c=>c.i===i&&c.g.visible)
    speakers(i=>by(i)?.g)
    return {
      cast:()=>cast.map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z,st:c.st,down:c.down})),from:i=>by(i)?.g.position,
      draw(s,now,time){
        const dt=Math.min(.2,Math.max(0,time-last));last=time
        let made=false // one new figure a picture
        for(let i=0;i<s.hp.length;i++){
          if(!cast[i]){if(made)break;made=true;cast[i]=foe(d.name||'Vastane',i,hit,!!d.gun,d.dress,d.who)}
          const h=s.hp[i],c=cast[i],q=c.down?null:sample(i,now,dt)
          if(c.down){c.g.visible=distance(c.g.position)<FAR;continue}
          c.g.visible=!!q&&distance(q)<FAR
          if(!q)continue
          c.st=q.st;c.g.position.set(q.x,height(q,c.y),q.z);c.y=c.g.position.y;c.g.rotation.y=q.a
          if(h>0){c.seen=true;stepNpc(c.pose,time,i);posed(c.actor,q,time,now,i,true)}
          else{c.down=c.local.down=true;c.tag.visible=false;goDown(c.g,c.actor,{how:d.gun?'shot':'blow',since:c.seen?net.now():0,seed:i*7919})}
        }
      },
      clear(){speakers(()=>null);cast.forEach(bye);cast=[]}
    }
  },
  // Guards with what they see on the ground before them, and a mark over the head when they notice something.
  sneak({d}){
    const home=ring(d.to,d.to.r,0x5fe0c0);let cast=[],last=0
    speakers(i=>cast[i]?.g)
    return {
      cast:()=>cast.map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z,st:c.st,sure:c.sure})),from:i=>cast[i]?.g.position,
      draw(s,now,time){
        const dt=Math.min(.2,Math.max(0,time-last));last=time;home.draw(now)
        let made=false
        for(let i=0;i<10;i++){
          const q=sample(i,now,dt)
          if(!q){if(cast[i])cast[i].g.visible=false;continue}
          if(!cast[i]){if(made)break;made=true;cast[i]=guard(d,i)}
          const c=cast[i]
          c.g.visible=distance(q)<FAR
          if(!c.g.visible)continue
          c.st=q.st;c.sure=q.more||0;c.g.position.set(q.x,height(q,c.y),q.z);c.y=c.g.position.y;c.g.rotation.y=q.a
          stepNpc(c.pose,time,i);posed(c.actor,q,time,now,i,false)
          const hot=q.st==='chase'||q.st==='swing',odd=q.st==='look'||q.st==='search'||c.sure>.3
          c.sees.visible=distance(q)<60;c.sees.material.color.setHex(hot?0xff5a4d:odd?0xffb03d:0xfff2b0)
          c.what.visible=odd&&!hot;c.stop.visible=hot;c.tag.visible=!odd&&!hot
        }
      },
      clear(){speakers(()=>null);home.clear();cast.forEach(bye);cast=[]}
    }
  },
  // Cars after the players: the game's own, tilted with the road.
  chase({d}){
    const to=d.to&&ring(d.to,d.to.r,0x5fe0c0),boxes=[];let cast=[],last=0
    return {
      cast:()=>cast.filter(Boolean).map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z,st:c.st})),from:i=>cast[i]?.g.position,
      draw(s,now,time){
        const dt=Math.min(.2,Math.max(0,time-last));last=time;to?.draw(now)
        if(s.boxes){ // B2014: what was thrown out for them
          if(boxes.length<s.boxes.length)boxes.push(thing('kraam'))
          for(let i=0;i<boxes.length;i++){const b=s.boxes[i];boxes[i].visible=!!b&&Math.hypot(b[0]-p.x,b[1]-p.z)<FAR;if(boxes[i].visible)boxes[i].position.set(b[0],floor(b[0],b[1]),b[1])}
        }
        for(let i=0;i<s.n;i++){
          const q=sample(i,now,dt);if(!q)continue
          const c=cast[i]??=car(d,i),x=Math.sin(q.a)*1.4,z=Math.cos(q.a)*1.4
          c.g.visible=distance(q)<FAR*2;c.st=q.st
          if(!c.g.visible)continue
          const y=floor(q.x,q.z,c.y==null?undefined:c.y+.1);c.y=y
          const tilt=Math.max(-.3,Math.min(.3,Math.atan((floor(q.x-x,q.z-z,y+.1)-floor(q.x+x,q.z+z,y+.1))/2.8)))
          c.tilt=(c.tilt||0)+(tilt-(c.tilt||0))*Math.min(1,dt*8)
          c.g.position.set(q.x,y+.03,q.z);c.g.rotation.set(c.tilt,q.a,0,'YXZ')
        }
      },
      clear(){for(const c of cast)if(c)dispose(c.g);cast=[];to?.clear();for(const b of boxes)dispose(b)}
    }
  }
}
export function guard(d,i,person){
  const c={i,...rival(d.name||'Valvur',i,{dress:d.dress||'valvur',person})},range=d.range||S.range
  // The cone he sees in, over the ground: a sector ahead of him (his -z).
  const mat=new T.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide})
  c.sees=new T.Mesh(new T.CircleGeometry(range,20,Math.PI/2-S.half,S.half*2),mat);c.sees.rotation.x=-Math.PI/2;c.sees.position.y=.12;c.sees.renderOrder=3;c.g.add(c.sees)
  c.what=sayOver(c.g,'Kes seal on?',0,2.5,0);c.stop=sayOver(c.g,'Hei! Seis!',0,2.5,0);c.what.visible=c.stop.visible=false
  return c
}
export function car(d,i){
  const g=group(outside);g.name=d.name||'Jälitaja'
  vehicle(g,d.car||'Van',d.color??0x2a2d33);// whose it is: the map's mark and how it drives
  return {i,g,y:null}
}
// B2394: whose truck has people in its back (a part's `riders`), has them while one pushes it or fetches something too.
for(const k of ['reach','use','carry']){const make=arts[k];arts[k]=o=>o.d.riders?withRiders(make(o),o):make(o)}
const stay=arts.hold;arts.hold=o=>o.d.held?withHeld(stay(o),o.d.held,o.d.over):stay(o)
for(const k of Object.keys(arts)){const make=arts[k];arts[k]=o=>o.d.torch?withTorch(make(o)):make(o)}
