// B2011: how each kind of work of a mission (mission-steps.js) looks in the street. mission.js makes one for the part that
// is on and asks it for a picture each frame.
//   arts.kind({d: the part, hit(i, kind), inside(), m(): my number, mate(m): that player})
//   -> {draw(s: the kind's view, now, time, v: the mission's view), clear(), from?(i): where opponent i stands, cast?()}
// The opponents are plain: they pace, shoot and run as the server says. Ones with a mind of their own come in here.
import {T,group,box,cyl,orb,sign,figure,batch,dispose} from './art.js'
import {holdGun} from './guns.js'
import {stepNpc} from './npc-motion.js'
import {locals} from './local-npcs.js'
import {fall as goDown} from './falls.js'
import {headingOf} from './facing.js'
import {wave as waveAt} from './mission-steps.js'
import {G,p,net,outside,distance,floor} from './game.js'

const FAR=220
// A flat ring on the ground round a place; full: how much of it is bright (0 to 1).
function ring(o,r,color=0xffd34d){
  const g=group(outside,o.x,floor(o.x,o.z)+.06,o.z),mat=new T.MeshBasicMaterial({color,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide})
  const m=new T.Mesh(new T.RingGeometry(r-.16,r,48),mat);m.rotation.x=-Math.PI/2;g.add(m)
  let next=0
  return {g,mat,draw(now){g.visible=distance(o)<FAR;if(now>next){next=now+700;g.position.y=floor(o.x,o.z)+.06}},clear(){dispose(g)}} // the ground may come later than the ring
}
const rings=(list,r,color)=>{const l=list.map(o=>ring(o,o.r||r,color));return {l,draw:now=>l.forEach(q=>q.draw(now)),clear:()=>l.forEach(q=>q.clear())}}
// Small things by name (a part's `thing`); a new one is a line here.
const props={
  box(g){box(g,0xb98a52,0,.22,0,.5,.44,.4);box(g,0x7a5a3c,0,.45,0,.52,.03,.12)},
  flask(g){cyl(g,0x2f6f8f,0,.3,0,.24,.5,.24);cyl(g,0xd7dde0,0,.6,0,.18,.14,.18);box(g,0x1d3440,.17,.32,0,.06,.3,.06)},
  stove(g){box(g,0x4a4f55,0,.16,0,.6,.1,.44);for(const x of [-.24,.24])for(const z of [-.16,.16])box(g,0x2b2f33,x,.06,z,.04,.12,.04);cyl(g,0x9aa3a8,0,.38,0,.36,.32,.36)}
}
const thing=(name,parent=outside)=>{const g=group(parent);(props[name]||props.box)(g);batch(g);return g}
// Somebody of the other side: a straw hat and a summer shirt.
function foe(name,i,hit,gun){
  const g=group(outside);g.name=name
  const actor=figure(g,i%4,{model:i%2,hair:0,hairColor:1,skin:i%4,gear:0,fit:[1,3,2,4,1,3],bag:3,jewel:0}),head=actor.userData.joints.body
  cyl(head,0xe2c069,0,1.98,0,.66,.05,.66);cyl(head,0xd2ae55,0,2.08,0,.34,.18,.34)
  if(gun)holdGun(actor,0)
  const c={i,g,actor,down:false,seen:false,tag:sign(g,name,0,2.5,0,1.2,.26,'#3b2f12','#ffeebb',true)}
  if(hit){c.local={actor:g,name,lawful:true,hit:kind=>hit(i,kind)};locals.add(c.local)}
  return c
}
const bye=c=>{if(c.local)locals.delete(c.local);dispose(c.g)}

export const arts={
  reach({d}){const r=ring(d.at,d.r);return {draw:(s,now)=>r.draw(now),clear:r.clear}},
  carry({d,m,mate}){
    const home=d.to&&ring(d.to,d.to.r,0x5fe0c0),list=[]
    return {
      draw(s,now){
        home?.draw(now)
        s.items.forEach(([x,z,by,in_],i)=>{
          const g=list[i]??=thing(d.thing),q=by?by===m()?p:mate(by):null,a=q&&G.actors.get(q===p?'me':q.id)
          g.visible=!in_&&(!by||!!a)&&Math.hypot(x-p.x,z-p.z)<FAR
          if(!g.visible)return
          if(a)g.position.set(a.position.x-Math.sin(a.rotation.y)*.5,a.position.y+.85,a.position.z-Math.cos(a.rotation.y)*.5)
          else g.position.set(x,floor(x,z),z)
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
        while(cast.length<s.foes.length)cast.push(foe(d.name||'Jälitaja',cast.length,null,false))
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
  choose:()=>({draw(){},clear(){}})
}
