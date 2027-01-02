// B2014: how the kinds of work of mission-tricks.js look in the street. What an art is: mission-art.js.
import {T,group,box,cyl,orb,sign,vehicle,batch,dispose} from './art.js'
import {ring,guard,thing,foe,snowman} from './mission-art.js'
import {sample,posed,height,speakers,named} from './mission-cast.js'
import {stepNpc} from './npc-motion.js'
import {SCOOTER} from './mission-tricks.js'
import {sizeOf,W} from './mission-snow.js'
import {characters} from './scene-rules.js'
import {aisleArt} from './mission-tram-art.js'
import {runner} from './mission-firm-art.js' // B2109
import {lidBin} from './mission-clean-art.js' // B2111
import {p,G,outside,distance,floor} from './game.js'
import {sayOver} from './chats-bubble.js'

const FAR=220
// A soft light round a lamp: one small picture, bright in the middle.
let soft=null
const glow=()=>{
  if(!soft){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,214,120,.95)');g.addColorStop(.25,'rgba(255,190,70,.45)');g.addColorStop(1,'rgba(255,170,40,0)');x.fillStyle=g;x.fillRect(0,0,64,64);soft=new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending})}
  return new T.Sprite(soft)
}
// A scooter with its number on plates at its stem and its sides and a lamp that blinks. draw(time, how): 0 dark, 1 blinks, 2 green.
export function scooter(no='',parent=outside,label=true){
  const g=group(parent),bike=vehicle(g,'Bolt')
  const lamp=group(g);box(lamp,0xffd34d,0,1.43,-.5,.3,.12,.12);box(lamp,0xff5a3d,0,.42,.66,.16,.1,.06)
  const halo=glow();halo.position.set(0,1.4,-.5);halo.scale.setScalar(1.7);lamp.add(halo)
  const ok=group(g);orb(ok,0x35e08a,0,1.56,-.45,.16,.16,.16);lamp.visible=ok.visible=false
  const tag=no&&label?group(g):null
  if(tag){for(const d of [-1,1]){sign(tag,no,0,1.02,-.5+d*.07,.5,.22,'#10231c','#d9ffe9').rotation.y=d<0?Math.PI:0;sign(tag,no,d*.13,.3,0,.56,.2,'#10231c','#d9ffe9').rotation.y=d*Math.PI/2}box(tag,0x10231c,0,1.02,-.5,.5,.22,.12);box(tag,0x10231c,0,.3,0,.24,.2,.56)}
  return {g,bike,lamp,ok,tag,draw(time,how){lamp.visible=how===1&&time%.5<.28;ok.visible=how===2;bike.rotation.z=how===1?Math.sin(time*26)*.02:.09}}
}
// What a scooter is hidden behind, each a little too small.
const covers={
  poosas(g){for(const [x,z,r] of [[-.5,0,.62],[.45,.1,.66],[0,-.2,.7],[.05,.35,.5]])orb(g,x>0?0x3f6b34:0x4b7a3a,x,.5,z,r*1.5,r*1.5,r*1.3)},
  pesu(g){for(const x of [-1.5,1.5])cyl(g,0x8b7355,x,1,0,.09,2,.09);box(g,0xd9d9d9,0,1.93,0,3,.02,.02);box(g,0xf0eee4,-.35,1.32,0,1.5,1.15,.03);box(g,0x7fa8c9,.95,1.5,0,.7,.8,.03)},
  puud(g){for(let y=0;y<3;y++)for(let i=0;i<7-y;i++)cyl(g,i%2?0x9a6b3f:0xb07d4c,-.95+y*.15+i*.31,.17+y*.29,0,.3,.9,.3).rotation.x=Math.PI/2},
  tynn(g){cyl(g,0x2f5f86,0,.55,0,.85,1.1,.85);cyl(g,0x244a68,0,1.1,0,.9,.05,.9);cyl(g,0x244a68,0,.4,0,.88,.05,.88)},
  kast(g){box(g,0xb98a52,0,.55,0,1.5,1.1,.9);box(g,0x8a6236,0,1.11,0,1.52,.03,.16);box(g,0x3b2a18,.3,.6,.46,.5,.3,.01)},
  kuut(g){box(g,0x9c5a3c,0,.5,0,1.2,1,1.2);for(const s of [-1,1]){const r=box(g,0x4a3328,s*.36,1.13,0,.95,.07,1.4);r.rotation.z=-s*.6}box(g,0x1c1410,0,.42,.61,.5,.62,.02)}
}
const cover=o=>{const g=group(outside,o.x,floor(o.x,o.z),o.z,o.a||0);(covers[o.thing]||covers.kast)(g);batch(g);return g}
const standing=(list,no)=>list.map((o,i)=>{const s=scooter(no(o,i));s.g.position.set(o.x,floor(o.x,o.z),o.z);s.g.rotation.y=o.a||0;return s})

// By the handlebar, beside whoever leads it.
const led=(g,a)=>{const s=Math.sin(a.rotation.y),c=Math.cos(a.rotation.y);g.position.set(a.position.x+c*.55-s*.35,a.position.y,a.position.z-s*.55-c*.35);g.rotation.y=a.rotation.y}
// The other scooters of the street (`also` of a part): they only stand there, so that they do not vanish between two parts.
function others(d){
  const list=[]
  return {draw(){if(list.length<(d.also?.length||0))list.push(...standing([d.also[list.length]],o=>o.no));for(let i=0;i<list.length;i++)list[i].g.visible=distance(d.also[i])<FAR},clear(){for(const q of list)dispose(q.g)}}
}
// B2014: the snowman (mission-snow.js).
const white=[0xf4f8fc,0xf8fbfe,0xffffff]
const snowArts={
  roll({d,body}){
    const pile=thing('hunnik'),stand=group(outside,d.to.x,floor(d.to.x,d.to.z),d.to.z,d.to.a||0),bike=scooter('0471',stand),mark=ring(d.to,1.7,0x5fe0c0),from=ring(d.pile,2.2),balls=[],up=[]
    pile.position.set(d.pile.x,floor(d.pile.x,d.pile.z),d.pile.z)
    for(let i=0;i<3;i++){const g=group(outside);orb(g,white[i%3],0,0,0,2,2,2);orb(g,0xdde8f1,.35,.55,.2,1.2,.9,1.2);g.visible=false;balls.push({g,x:0,z:0})}
    for(let i=0;i<d.sizes.length;i++){const g=group(stand),one=[[.55,1.45,1.25],[1.32,1.08,.98],[1.94,.76,.72]][i];orb(g,white[i],0,one[0],0,one[1],one[2],one[1]);g.visible=false;up.push(g)}
    return {
      draw(s,now,time,v,m){
        mark.draw(now);from.draw(now);from.g.visible&&=!s.balls.some(b=>b.by===m)
        bike.draw(time,time%6<.9?1:0);bike.tag.visible=s.up<2
        for(let i=0;i<up.length;i++)up[i].visible=i<s.up
        for(let i=0;i<balls.length;i++){
          const b=balls[i],o=s.balls[i];b.g.visible=!!o&&distance(o)<FAR;if(!b.g.visible)continue
          const r=sizeOf(o.l),a=o.by?body(o.by):null,x=a?a.position.x-Math.sin(a.rotation.y)*(.45+r):o.x,z=a?a.position.z-Math.cos(a.rotation.y)*(.45+r):o.z
          const by=Math.min(1.5,Math.hypot(x-b.x,z-b.z));if(a){b.g.rotation.order='YXZ';b.g.rotation.y=a.rotation.y;b.g.rotation.x-=by/r}
          b.x=x;b.z=z;b.g.scale.setScalar(b.g.scale.x+(r-b.g.scale.x)*.1);b.g.position.set(x,floor(x,z)+b.g.scale.x*.92,z)
        }
      },
      clear(){dispose(pile);dispose(stand);mark.clear();from.clear();for(const b of balls)dispose(b.g)}
    }
  },
  watch({d}){
    const g=group(outside,d.at.x,floor(d.at.x,d.at.z),d.at.z,d.at.a||0),lamp=group(g),flash=group(g),say=sayOver(g,'Seisa paigal!',0,2.9,0),cast=[];let last=0,was=0,lit=0
    snowman(group(g),3,true,true);batch(g.children.at(-1));orb(lamp,0xffd34d,0,.95,-.6,.3,.3,.2);const halo=glow();halo.position.set(0,1,-.6);halo.scale.setScalar(2.6);lamp.add(halo)
    const white_=glow();white_.scale.setScalar(9);white_.position.y=1.4;flash.add(white_);flash.visible=say.visible=false
    speakers(i=>cast[i]?.g);named(who=>{for(const n of cast)if(n?.who===who&&n.g.visible)return n.g;return null})
    return {
      cast:()=>cast.filter(Boolean).map(n=>({i:n.i,x:n.g.position.x,z:n.g.position.z,st:n.st})),from:i=>cast[i]?.g.position,
      draw(s,now,time){
        const dt=Math.min(.2,Math.max(0,time-last));last=time
        g.visible=distance(d.at)<FAR;g.position.y=floor(d.at.x,d.at.z);if(s.bad!==was){was=s.bad;lit=time+.25}
        flash.visible=time<lit;lamp.visible=!!s.blink&&time%.5<.28;g.rotation.z=s.blink?Math.sin(time*24)*.015:0;say.visible=!!s.look
        const n=s.g.length;let made=false
        for(let k=0;k<n+2;k++){
          const man=k>=n,id=man?W.men+k-n:k,i=man?n+k-n:k,q=sample(id,now,dt)
          if(!cast[i]){if(made)break;made=true;const c=foe(man?'':'Turist',man?k:k+1,null,false,'suvi',man?[d.who[k-n]]:null);c.i=id;c.who=man?d.who[k-n]:null;cast[i]=c}
          const c=cast[i];c.g.visible=!!q&&distance(q)<FAR&&(man||s.g[k]>0);if(!c.g.visible)continue
          c.st=q.st;c.g.position.set(q.x,height(q,c.y),q.z);c.y=c.g.position.y;c.g.rotation.y=q.a
          stepNpc(c.pose,time,i);posed(c.actor,q,time,now,i,false)
        }
      },
      clear(){speakers(()=>null);named(()=>null);dispose(g);for(const c of cast)if(c)dispose(c.g);cast.length=0}
    }
  }
}
export const trickArts={
  // Those that look alike, one a picture so that nothing stops; the stack of batteries by the van.
  swap({d}){
    const list=[],stack=group(outside,d.from.x,floor(d.from.x,d.from.z),d.from.z,d.from.a||0),r=ring(d.from,1.3)
    for(let i=0;i<6;i++){box(stack,0x2b3138,(i%3-1)*.36,.16+(i>2?.3:0),0,.3,.26,.5);box(stack,0x35e08a,(i%3-1)*.36,.3+(i>2?.3:0),0,.12,.02,.2)}
    batch(stack);const held=thing('battery');held.visible=false
    return {
      draw(s,now,time,v,m,body){
        r.draw(now);r.g.position.y===0||(stack.position.y=r.g.position.y-.06)
        if(list.length<d.items.length)list.push(...standing([d.items[list.length]],o=>o.no))
        const mine=s.held.includes(m),a=mine?body(m):null
        held.visible=!!a;if(a)held.position.set(a.position.x-Math.sin(a.rotation.y)*.42,a.position.y+.95,a.position.z-Math.cos(a.rotation.y)*.42),held.rotation.y=a.rotation.y
        for(let i=0;i<list.length;i++){
          const q=list[i],o=d.items[i];q.g.visible=distance(o)<FAR;if(!q.g.visible)continue
          const k=d.want.indexOf(o.no);q.g.position.y=floor(o.x,o.z)
          q.draw(time,s.al[i]?1:k>=0&&s.done[k]?2:0)
        }
      },
      clear(){for(const q of list)dispose(q.g);list.length=0;dispose(stack);dispose(held);r.clear()}
    }
  },
  blink({d}){
    let list=[];const rest=others(d),one=o=>{if(d.look!=='kast')return standing([o],()=>'')[0];const q=lidBin();q.g.position.set(o.x,floor(o.x,o.z),o.z);q.g.rotation.y=o.a||0;return q}
    return {
      draw(s,now,time){
        rest.draw()
        if(list.length<s.on.length)list.push(one(d.spots[list.length]))
        for(let i=0;i<list.length;i++){const q=list[i];q.g.visible=distance(d.spots[i])<FAR;if(q.g.visible){q.g.position.y=floor(d.spots[i].x,d.spots[i].z);q.draw(time+i*.17,s.on[i]?1:0)}}
      },
      clear(){rest.clear();for(const q of list)dispose(q.g);list=[]}
    }
  },
  stray({d,body}){
    const c=d.look==='koer'?runner():scooter(d.no||'0471',outside,!d.memm),rest=others(d),home=d.to&&ring(d.to,d.to.r,0x5fe0c0);let last=0,at=null
    if(d.memm){const m=group(c.g);snowman(m,3,true,false);batch(m)}
    return {
      from:()=>c.g.position,cast:()=>at?[{i:SCOOTER,x:at.x,z:at.z,st:at.st}]:[],
      draw(s,now,time){
        const dt=Math.min(.2,Math.max(0,time-last));last=time
        rest.draw();home?.draw(now);if(home)home.g.visible&&=!!s.by
        if(s.by){const a=body(s.by);c.g.visible=!!a;if(a)led(c.g,a);c.draw(time,time%7<.9?1:0);return}
        const q=sample(SCOOTER,now,dt);c.g.visible=!!q&&distance(q)<FAR
        if(!c.g.visible)return
        at??={};at.x=q.x;at.z=q.z;at.st=q.st
        c.g.position.set(q.x,floor(q.x,q.z),q.z)
        const by=Math.atan2(Math.sin(q.a-c.g.rotation.y),Math.cos(q.a-c.g.rotation.y));c.g.rotation.y+=by*Math.min(1,dt*9)
        c.draw(time,s.mode==='flat'?0:s.mode==='go'?(time%1<.5?1:0):1)
        if(s.mode==='stuck')c.g.rotation.y+=Math.sin(time*14)*.05
      },
      clear(){dispose(c.g);rest.clear();home?.clear()}
    }
  },
  ...snowArts,
  // What is driven stands on the roof: inside there is no room.
  haul({d,body}){
    const r=ring(d.to,d.to.r,0x5fe0c0),c=d.top===undefined?scooter(d.no||'0471'):{g:d.top?thing(d.top):group(outside),draw(){}};let was=0,kick=0 // B2111: top: another thing on the roof, or '' for none
    return {
      draw(s,now,time,v,m){
        r.draw(now);const car=s.in?body(s.in):null
        c.g.visible=!!car
        if(!car)return
        if(s.bad!==was){was=s.bad;kick=time+1.4}
        const wild=time<kick?Math.sin(time*18)*.35*(kick-time):0,x=Math.sin(car.rotation.y),z=Math.cos(car.rotation.y)
        const back=d.back??.5;c.g.position.set(car.position.x+x*back,car.position.y+(d.roof||2.06)-(d.roof&&s.in===m&&p.wear===3?1.04:0),car.position.z+z*back) // a wrecked lorry has come down (dents.js)
        c.g.rotation.set(0,car.rotation.y,s.bad*.12+wild,'YXZ');c.draw(time,time<kick?1:0)
      },
      clear(){r.clear();dispose(c.g)}
    }
  },
  hide({d,body,def}){
    const home=ring(d.to,d.to.r,0x5fe0c0),c=scooter(d.no||'0471'),hides=[],marks=[];let cast=[],last=0
    speakers(i=>cast[i]?.g);named(who=>{for(const c of cast)if(c&&c.who===who&&c.g.visible)return c.g;return null})
    return {
      cast:()=>cast.map(c=>({i:c.i,x:c.g.position.x,z:c.g.position.z,st:c.st,sure:c.sure})),from:i=>cast[i]?.g.position,
      draw(s,now,time,v,m){
        const dt=Math.min(.2,Math.max(0,time-last));last=time;home.draw(now)
        if(hides.length<d.spots.length){const o=d.spots[hides.length];hides.push(cover(o));marks.push(ring(o,1.5,0x8fd0ff))}
        for(let i=0;i<hides.length;i++){marks[i].draw(now);marks[i].g.visible&&=s.by===m;hides[i].visible=distance(d.spots[i])<FAR;if(marks[i].g.position.y>.07)hides[i].position.y=marks[i].g.position.y-.06}
        const a=s.by?body(s.by):null
        if(a)led(c.g,a)
        else if(!s.by){const o=s.in>=0?d.spots[s.in]:null,t=(o?.a||0)+Math.PI/2;c.g.position.set(s.x-(o?Math.sin(o.a||0)*.55:0),floor(s.x,s.z),s.z-(o?Math.cos(o.a||0)*.55:0));if(o)c.g.rotation.y=t}
        c.g.visible=distance(c.g.position)<FAR;c.draw(time,s.bored===2?1:0)
        let made=false
        for(let i=0;i<s.shy.length;i++){
          const q=sample(i,now,dt)
          if(!q){if(cast[i])cast[i].g.visible=false;continue}
          if(!cast[i]){if(made)break;made=true;const who=d.guards[i].who,person=who&&characters(def())[who];cast[i]=guard({...d,name:person?.name||d.name||'Naaber',dress:d.dress||'naaber'},i,person);cast[i].who=who}
          const n=cast[i];n.g.visible=distance(q)<FAR;if(!n.g.visible)continue
          n.st=q.st;n.sure=q.more||0;n.g.position.set(q.x,height(q,n.y),q.z);n.y=n.g.position.y;n.g.rotation.y=q.a
          stepNpc(n.pose,time,i);posed(n.actor,q,time,now,i,false)
          const hot=q.st==='chase',odd=q.st==='look'||q.st==='search'||n.sure>.3,busy=s.chat[i]>now
          n.sees.visible=!busy&&distance(q)<60;n.sees.material.color.setHex(hot?0xff5a4d:odd?0xffb03d:0xfff2b0)
          n.what.visible=odd&&!hot&&!busy;n.stop.visible=hot;n.tag.visible=busy||!odd&&!hot
        }
      },
      clear(){speakers(()=>null);named(()=>null);home.clear();dispose(c.g);for(const h of hides)dispose(h);for(const r of marks)r.clear();for(const n of cast)if(n)dispose(n.g);cast=[]}
    }
  },
  answer:()=>({draw(){},clear(){}}),
  aisle:o=>aisleArt(o),
  // B2014: 0471 led on foot, very polite people after it, and what stops them (mission-polite.js).
  polite({d,body}){
    const home=ring(d.to,d.to.r,0x5fe0c0),c=scooter(d.no||'0471'),list=d.tricks.map(o=>{const g=group(outside,o.x,floor(o.x,o.z),o.z,o.a||0),q=(tricks[o.how]||tricks.kast)(g);return {g,q}}),marks=d.tricks.map(o=>ring(o,1.6,0xffd34d));let cast=[],last=0
    speakers(i=>cast[i]?.g);named(who=>{for(const n of cast)if(n.who===who&&n.g.visible)return n.g;return null})
    return {
      cast:()=>cast.map(n=>({i:n.i,x:n.g.position.x,z:n.g.position.z,st:n.st})),from:i=>cast[i]?.g.position,
      draw(s,now,time){
        const dt=Math.min(.2,Math.max(0,time-last));last=time;home.draw(now)
        for(let i=0;i<list.length;i++){
          const l=list[i],far=distance(d.tricks[i])>=FAR;l.g.visible=!far;if(far){marks[i].g.visible=false;continue}
          marks[i].draw(now);marks[i].g.visible&&=!!s.by&&s.on[i]<=now&&s.again[i]<=now
          l.g.position.y=floor(d.tricks[i].x,d.tricks[i].z);l.q(s.on[i]>now,time)
        }
        const a=s.by?body(s.by):null
        if(a)led(c.g,a);else c.g.position.set(s.x,floor(s.x,s.z),s.z)
        c.g.visible=distance(c.g.position)<FAR;c.draw(time,time%7<.9?1:0)
        if(cast.length<s.n){const i=cast.length,n=foe(d.names?.[i%d.names.length]||d.name||'Jälitaja',i,null,false,d.dress||'naaber',i<(d.who?.length||0)?[d.who[i]]:null);n.who=d.who?.[i];cast.push(n)}
        for(const n of cast){
          const q=sample(n.i,now,dt);n.g.visible=!!q&&distance(q)<FAR;if(!n.g.visible)continue
          n.st=q.st;n.g.position.set(q.x,height(q,n.y),q.z);n.y=n.g.position.y;n.g.rotation.y=q.a
          stepNpc(n.pose,time,n.i);posed(n.actor,q,time,now,n.i,false)
        }
      },
      clear(){speakers(()=>null);named(()=>null);home.clear();dispose(c.g);for(const l of list)dispose(l.g);for(const r of marks)r.clear();for(const n of cast)dispose(n.g);cast=[]}
    }
  }
}
// What stops polite people: each builds itself into g and returns (on, time) => how it looks while it holds them.
const crate=(g,x,y,z,a=0,b=0)=>{const o=group(g);box(o,0xb98a52,0,0,0,.72,.5,.52);box(o,0x8a6236,0,.255,0,.74,.03,.54);o.position.set(x,y,z);o.rotation.set(b,a,0);return o}
const tricks={
  kast(g){
    const up=group(g),lies=group(g)
    for(const [x,y,z,a] of [[-.4,.25,0,.1],[.42,.25,.05,-.12],[0,.77,0,.2],[-.05,1.29,.02,-.25]])crate(up,x,y,z,a)
    for(const [x,z,a,b] of [[-1,.4,.4,0],[.3,1.1,1.2,Math.PI/2],[1.3,.2,2.1,0],[.1,-.8,2.8,Math.PI/2]])crate(lies,x,.26,z,a,b)
    for(let i=0;i<14;i++)orb(lies,i%3?0xd06a2c:0x6f9a3a,Math.sin(i*2.4)*(.6+i*.09),.09,Math.cos(i*2.4)*(.6+i*.09),.17,.17,.17)
    batch(up);batch(lies);return on=>{up.visible=!on;lies.visible=on}
  },
  lugu(g){
    cyl(g,0x3a2c22,0,.05,0,.5,.03,.5);cyl(g,0x3a2c22,0,.13,0,.3,.16,.3)
    const notes=[0,1,2].map(i=>sign(g,i%2?'♪':'♫',(i-1)*.5,1.6,0,.4,.4,'#2b1d4a','#ffd34d',true))
    return (on,time)=>{for(let i=0;i<3;i++){notes[i].visible=on;notes[i].position.y=1.5+(time*.7+i*.4)%1.4}}
  },
  pilt(g){
    const two=[0,1].map(i=>{const n=foe('Turist',i+2,null,false,'suvi');g.add(n.g);n.g.position.set(i?.45:-.45,0,0);n.g.rotation.y=0;n.tag.visible=false;return n})
    const say=sayOver(two[1].g,'Kas teeksite meist pildi?',0,2.5,0)
    return (on,time)=>{say.visible=!on;for(let i=0;i<2;i++){stepNpc(two[i].pose,time,i);const j=two[i].actor.userData.joints;if(on)j.arms[i].rotation.set(0,0,(i?1:-1)*2.6)}}
  },
  uks(g){
    for(const x of [-1.05,1.05])box(g,0x4c4640,x,1.15,0,.16,2.3,.16);box(g,0x4c4640,0,2.3,0,2.3,.14,.16)
    const leaf=group(g);leaf.position.set(-.95,0,0);for(let i=0;i<6;i++)box(leaf,i%2?0x6d5136:0x7b5d3f,.16+i*.31,1.08,0,.29,2,.07);batch(leaf)
    return (on,time)=>{const to=on?1.35:.25;leaf.rotation.y+=(to-leaf.rotation.y)*.12}
  }
}
