// B2388: a vehicle that somebody drives on this page after something that moves, and not by a line of the clock: the patrol car and the van of a chase
// (callout.js driver()), the police of a traffic stop, the escort before a wide load. Its place comes only from its wheels (drive-rules.js, traffic-drive.js).
// The line it is given is where it wants to be; a few times a second it looks what stands and goes round it, tries the lines beside where that is not free,
// brakes for the room there is, backs off where there is none, and what is light it pushes over. docs/driving.md.
import {wheel,place,drive as steer,look,roomOn,backFor,bodyOf,sights,putBy,bringBack,grip} from './traffic-drive.js'
import {about,box,touches,within,specOf,X,Z,A,V} from './drive-rules.js'
import {wayOf} from './vehicle-trip.js'
import {near as propsNear,grid} from './props-rules.js'
import {massOf,impact,weight} from './mass-rules.js'
import {body,collide,own} from './collide-rules.js'
import * as sound from './sound.js'
import {G,town,testApi} from './game.js'

// TOP: m/s the paces of a line are shares of: not of the speed it is given, which grows with its own (police-care.js) and never would on a slow piece.
// BEND: m/s² in a bend. LOOK: s between two looks round. ASIDE: m beside its line it tries. SEES: m round it that it reckons with, and FURTHER: m more for each m/s. STUCK: s it stands before it backs off.
const BEND=3.2,LOOK=.14,ASIDE=[0,.9,-.9,1.8,-1.8,2.7,-2.7,3.7,-3.7],SEES=15,FURTHER=1.1,STUCK=.7,TOP=20,BRAKE=5.5,LIGHT=70
// A house wall as its outline's pieces, each a thin box.
let sees=SEES
function walls(b,x,z){
  for(let i=1;i<b.line.length;i++){
    const [u,v]=b.line[i-1],[s,t]=b.line[i],dx=s-u,dz=t-v,l=Math.hypot(dx,dz);if(l<.05)continue
    const f=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(l*l)));if(Math.hypot(u+dx*f-x,v+dz*f-z)>sees)continue
    box((u+s)/2,(v+t)/2,Math.atan2(dx,dz),l/2,.08)
  }
}
// Whether a thing of the street gives way to a car's bumper: what stands loose or is thin.
export const light=q=>{const m=massOf(q.kind);return !m.fixed||m.kg<=LIGHT&&m.strength<=40}
const props=[],grids=new WeakMap()
function solids(x,z,y){
  const t=town.current(x,z)
  const add=b=>{
    if(b.thing&&(b.thing.was||light(b.thing))||!(b.h>y+.45)||b.base>y+1.7||b.floor||b.stand)return
    if(b.line){if(b.maxX>x-sees&&b.minX<x+sees&&b.maxZ>z-sees&&b.minZ<z+sees)walls(b,x,z)}
    else if(Math.abs(b.x-x)<sees+b.d/2&&Math.abs(b.z-z)<sees+b.d/2)box(b.x,b.z,b.a||0,b.d/2,b.w/2)
  }
  if(t){
    for(const b of t.solids)add(b)
    if(t.props?.length){let g=grids.get(t.props);if(!g||g.n!==t.props.length||g.version!==t.props.version)grids.set(t.props,g=grid(t.props));props.length=0;for(const b of propsNear(g,x,z,sees,props))add(b);props.length=0}
  }
}
const mid={x:0,z:0,dx:0,dz:-1,pace:1}
// q: its place (x, y, z), which it moves; a: its heading (rotation.y).
export function chauffeur(q,a=0,type='Car'){
  const k=specOf(type),w=wheel(type);place(w,q.x,q.z,a)
  let way=null,d=0,gap=Infinity,at=-1,turnTo=0,turnTill=-1,lead=0,stood=0,to=0,want=0,hits=0
  const path={on(m,out){way.on(d+m,out);out.pace=1;return out}} // go() has reckoned with the line's pace already
  const seat=-2,seen=sights()
  function plan(free){
    const v=Math.abs(w.b[V]),reach=Math.min(44,7+v*1.9),on=v*FURTHER;sees=SEES+on*.5
    look(town.about.obstacles||[],w,seat,q.y,true,false,on*2);solids(q.x-Math.sin(w.b[A])*on*.5,q.z-Math.cos(w.b[A])*on*.5,q.y);putBy(seen)
    let best=-Infinity,room=0,side=want
    for(const s of ASIDE){
      const off=want+s,m=roomOn(w,path,off,reach),note=m-.7*Math.abs(s)-.35*Math.abs(off-to)+(G.elapsed<turnTill&&Math.abs(off-turnTo)<.5?6:0) // what it backed for
      if(m>=reach-.01&&s===0){best=Infinity;room=m;side=off;lead=0;break}
      if(note>best){
        best=note;room=m;side=off
        const p=m<reach?bodyOf(about.hit):null;lead=p?.ride&&p.a!==undefined?Math.max(0,(p.v??p.pace??p.speed??0)*Math.cos(p.a-w.b[A])):0
      }
    }
    to=side;gap=room
    if(room<.8&&Math.abs(w.b[V])<.3&&stood>STUCK&&free){
      let back=-1
      // First a line that gets it all the way past, then one that gets it on a little.
      const ways=[to,want,want+1.8,want-1.8,want-3.4,want+3.4]
      for(let n=0;n<ways.length*2&&back<=0;n++){const s=ways[n%ways.length];back=backFor(w,path,s,7,n>=ways.length);if(back>0){to=s;turnTo=s;turnTill=G.elapsed+5}}
      if(back>0)w.back=back
      stood=0
    }
  }
  // What it drives against after all: a light thing flies, a fixed one stops it.
  function met(){
    const b=w.b,t=town.current(b[X],b[Z]);if(!t?.things||Math.abs(b[V])<.5)return
    const s=Math.sin(b[A]),c=Math.cos(b[A]),sign=b[V]<0?-1:1
    for(const o of t.things){
      const dx=o.x-b[X],dz=o.z-b[Z];if(dx>6||dx<-6||dz>6||dz<-6||o.was||!o.solids.length||!light(o))continue
      const half=Math.max(o.solids[0].w,o.solids[0].d)/2
      if(Math.abs(dx*s+dz*c)>k.long+Math.min(.25,half)||Math.abs(dx*c-dz*s)>k.wide+half)continue
      const v=Math.abs(b[V]),out=impact(weight(type),v,o.kind)
      G.fell?.(o,sign>0?b[A]:b[A]+Math.PI,v,false,true);b[V]=sign*(out.gives==='stops'?0:out.after);hits++
    }
  }
  // Into a car of the traffic: the two share the blow by their weight (collide-rules.js). Answers whether it was one.
  function share(p){
    if(!p?.of||!p.type)return false
    const b=w.b,s=Math.sin(p.a),c=Math.cos(p.a),sign=b[V]<0?-1:1,nose=b[X]-Math.sin(b[A])*k.long*sign,tip=b[Z]-Math.cos(b[A])*k.long*sign,o=specOf(p.type)
    // Which of its four sides the bumper met, and where.
    const on=(nose-p.x)*s+(tip-p.z)*c,to=(nose-p.x)*c-(tip-p.z)*s,end=Math.abs(on)-o.long>Math.abs(to)-o.wide,u=Math.max(-o.long,Math.min(o.long,on)),v=Math.max(-o.wide,Math.min(o.wide,to)),f=Math.sign(end?on:to)||1
    const A_=body(type,{x:b[X],z:b[Z],a:b[A],speed:b[V]}),B=body(p.type,{x:p.x,z:p.z,a:p.a,speed:p.v||0}),hit=collide(A_,B,p.x+s*u+c*v,p.z+c*u-s*v,(end?s:c)*f,(end?c:-s)*f)
    if(!hit.j)return false
    b[V]=own(A_,hit.a.vx,hit.a.vz).speed;G.nudge?.(p.of,hit.b);return true
  }
  return {
    w,k,get v(){return w.b[V]},get a(){return w.b[A]},get off(){return w.off},get gap(){return gap},get left(){return way?way.length-d:0},get hits(){return hits},
    // A new line to drive, from where it is now.
    follow(line){way=line?.length>1?wayOf(line):null;d=0;at=-1;if(way){d=way.nearest(q.x,q.z,0,30);w.lag=0;const o=mid;way.on(d,o);w.off=w.lat=(w.b[Z]-o.z)*o.dx-(w.b[X]-o.x)*o.dz}},
    get has(){return !!way},
    // The place m on along its line, off to the right of it.
    ahead(m,off,out){
      if(way)way.on(d+m,mid);else{mid.dx=-Math.sin(w.b[A]);mid.dz=-Math.cos(w.b[A]);mid.x=w.b[X]+mid.dx*m;mid.z=w.b[Z]+mid.dz*m}
      out.x=mid.x-mid.dz*off;out.z=mid.z+mid.dx*off
    },
    // dt s further at speed m/s at the most, aside m right of its line. before: m it keeps from the line's end. Answers its heading.
    go(speed,dt,aside=0,before=0){
      if(!(dt>0))return w.b[A]
      // Somebody else has moved it: a blow (accident.js), a place of the room.
      if(Math.hypot(w.b[X]-q.x,w.b[Z]-q.z)>.03)place(w,q.x,q.z,w.b[A])
      want=aside
      if(!way){stop(dt);return w.b[A]}
      stood=speed>.5&&Math.abs(w.b[V])<.3&&!w.back?stood+dt:0
      if(G.elapsed>=at&&(speed>.1||w.b[V]>.3)){at=G.elapsed+LOOK;plan(true)}else gap-=Math.max(0,w.b[V]*dt)
      let most=speed
      for(let m=2;m<34;m+=4){
        way.on(d+m-2.5,mid);const u=mid.dx,v=mid.dz,slow=mid.pace;way.on(d+m+2.5,mid)
        const bend=Math.acos(Math.max(-1,Math.min(1,u*mid.dx+v*mid.dz)))/5,cap=Math.min(TOP*Math.min(slow,mid.pace),bend>.02?Math.max(3,Math.sqrt(BEND/Math.min(bend,1/k.tight))):Infinity)
        most=Math.min(most,Math.sqrt(cap*cap+2*BRAKE*Math.max(0,m-2.5)))
      }
      most=Math.min(most,Math.sqrt(2*BRAKE*Math.max(0,way.length-d-before)))
      if(gap<40)most=Math.min(most,Math.sqrt(2*BRAKE*Math.max(0,gap-1)+lead*lead)+.3) // so that it can stop behind who is before it, or drive on behind him
      const x=w.b[X],z=w.b[Z],turned=w.b[A],b=w.b
      w.lag=0;steer(w,path,dt,most,to,gap,grip.now)
      const on=Math.max(-d,-w.lag);d+=on;w.lag+=on
      if(d>way.length)d=way.length
      met()
      // Against what stands it gets no further than that, and it stands.
      if(seen.n)bringBack(seen);else about.n=0
      const against=about.n?touches(b[X],b[Z],b[A],k.long,k.wide,within(x,z,b[A],k.long,k.wide)):0
      if(against){if(Math.abs(b[V])>2)sound.thud(Math.min(6,Math.abs(b[V])*.6));b[X]=x;b[Z]=z;b[A]=turned;if(!share(bodyOf(against-1)))b[V]*=-.12;hits++}
      q.x=b[X];q.z=b[Z];return b[A]
    },
    // Where it stands after a blow: from there it drives on.
    stop,at(a){place(w,q.x,q.z,a);at=-1}
  }
  function stop(dt){
    const b=w.b,l=way||(way=wayOf([[b[X],b[Z]],[b[X]-Math.sin(b[A])*20,b[Z]-Math.cos(b[A])*20]]))
    if(Math.abs(b[V])<.01&&!w.back){b[V]=0;return b[A]}
    w.lag=0;steer(w,path,dt,0,w.lat,Infinity,grip.now);const on=Math.max(-d,-w.lag);d+=on;w.lag+=on;if(l&&d>l.length)d=l.length
    q.x=b[X];q.z=b[Z];return b[A]
  }
}
testApi({chauffeur})
