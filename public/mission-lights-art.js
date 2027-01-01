// B2394: how the kind `lights` (mission-lights.js) looks and its words: the marks on the shore with the way the nose goes, a beam out over the water from each vehicle that stands
// right, and the ferry, which turns towards the line as it grows. Nothing to press: the beam itself says that one stands right.
import {T,group,box,cyl,bake,dispose} from './art.js'
import {halo} from './mission-isle-art.js'
import {meshOf,list,shine} from './mission-bay.js'
import {sample} from './mission-cast.js'
import {fires} from './light-kit.js'
import {markOf,stands} from './mission-lights.js'
import * as sound from './sound.js'
import {p,outside,distance,floor} from './game.js'

const idle=0xffd34d,near=0xffffff,right=0x5ef08a
// The mark: a bar on each side of the vehicle and an arrow before it, flat on the ground, nose to -z.
function mark(q){
  const g=group(outside,q.x,0,q.z,q.a),mat=new T.MeshBasicMaterial({color:idle,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide}),s=new T.Shape()
  for(const e of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(.18,5.4),mat);m.rotation.x=-Math.PI/2;m.position.set(e*1.75,.07,0);g.add(m)}
  s.moveTo(-1.1,0);s.lineTo(0,1.5);s.lineTo(1.1,0);s.lineTo(.55,0);s.lineTo(0,.75);s.lineTo(-.55,0);s.closePath()
  const a=new T.Mesh(new T.ShapeGeometry(s),mat);a.rotation.x=-Math.PI/2;a.position.set(0,.07,-3.6);g.add(a);g.mat=mat;g.arrow=a;return g
}
// The beam: two crossed sheets that widen and fade to nothing, so it has no edge and no end.
function beam(parent){
  const q=list(),long=90,tone=(k,s)=>{const v=.34*(1-k)**1.7*(s?0:1);return [v,v*.88,v*.62]}
  const quad=(a,b,c,d,ta,tb,tc,td)=>{q.at.push(...a,...b,...c,...a,...c,...d);q.tone.push(...ta,...tb,...tc,...ta,...tc,...td)}
  for(let i=0;i<9;i++){const k=i/9,l=(i+1)/9,w=.7+5.2*k,u=.7+5.2*l,z=-1.6-long*k,e=-1.6-long*l
    for(const s of [-1,1]){quad([0,.9,z],[s*w,.9,z],[s*u,.9,e],[0,.9,e],tone(k,0),tone(k,1),tone(l,1),tone(l,0));quad([0,.9,z],[0,.9+s*w*.35,z],[0,.9+s*u*.35,e],[0,.9,e],tone(k,0),tone(k,1),tone(l,1),tone(l,0))}}
  const g=group(parent);g.add(meshOf(q,shine()));for(const s of [-1,1]){const h=halo(0xffe9b8);h.position.set(s*.62,.9,-2);h.scale.setScalar(1.7);g.add(h)}
  return g
}
// Two hundred people on their way home: two rows of warm windows, the bow shut, its lamps lit.
function ferry(into){
  const g=group(into),white=0xe9eef0,blue=0x24506f,pane=0xffd98c
  box(g,blue,0,1.6,0,13,3.4,48);for(let i=0;i<4;i++)box(g,blue,0,1.9+i*.25,-25-i*1.5,11-i*2.6,2.9-i*.3,3);box(g,white,0,5.2,1,12.6,4,44);box(g,white,0,8.6,3,10.6,2.9,31);box(g,white,0,11.3,-9,9.4,2.5,7);cyl(g,blue,0,12.6,13,3,5,3);box(g,0xf2c94c,0,13.4,13,3.1,1,3.1)
  for(const s of [-1,1])for(let i=0;i<13;i++){box(g,pane,s*6.33,5.7,-18+i*3,.06,1.1,1.7);if(i<9)box(g,pane,s*5.33,8.9,-10+i*3,.06,1,1.6)}
  for(let i=0;i<5;i++)box(g,pane,-3.6+i*1.8,11.6,-12.53,1.4,1.1,.06);cyl(g,0x5e6a70,0,15,-9,.25,6,.25);bake(g,'lights:ferry')
  for(const [c,x,y,z,k] of [[0xfff2cf,0,18,-9,7],[0xff5a4d,-6.4,10,-11,4],[0x58e08a,6.4,10,-11,4],[0xffcf80,-7,6,2,15],[0xffcf80,7,6,2,15]]){const h=halo(c);h.position.set(x,y,z);h.scale.setScalar(k);if(k>10)h.material.opacity=.3;into.add(h)}
}
export const lightsArts={lights({d}){
  const marks=[],ship=group(outside);ferry(ship);let was=-1,next=0
  const clear=()=>{for(const k of marks)if(k){fires.delete(k.fire);dispose(k.g);dispose(k.b)}dispose(ship)}
  return {
    cast:()=>[{i:0,x:ship.position.x,z:ship.position.z}],from:()=>ship.position,
    draw(s,now,time){
      const fresh=now>next;if(fresh)next=now+700
      s.lit.forEach((on,i)=>{
        const q=markOf(d,i),k=marks[i]??=(()=>{const g=mark(q),b=beam(outside),fire={x:q.x-Math.sin(q.a)*6,y:0,z:q.z-Math.cos(q.a)*6,foot:0,r:1,g:.86,b:.6,power:0,reach:16};b.position.set(q.x,0,q.z);b.rotation.y=q.a;fires.add(fire);return {g,b,fire,k:0}})()
        if(fresh){const y=floor(q.x,q.z);k.g.position.y=y;k.b.position.y=y;k.fire.foot=y;k.fire.y=y+1.1}
        k.k+=((on?1:0)-k.k)*.12;k.b.visible=k.k>.02;k.b.scale.set(1,1,Math.max(.02,k.k));k.fire.power=14*k.k
        const mine=on?0:stands(d,i,{up:true,ride:p.ride,x:p.x,z:p.z,a:p.a,speed:p.speed})
        k.g.visible=!on&&distance(q)<220;k.g.mat.color.setHex(mine===2?right:mine===1?near:idle);k.g.arrow.position.z=-3.6-.35*(.5+.5*Math.sin(time*4))
      })
      const n=s.lit.filter(Boolean).length;if(was>=0&&n>was)sound.ping();was=n
      const o=sample(0,now,0);ship.visible=!!o;if(o){ship.position.set(o.x,.1+.35*Math.sin(time*.8),o.z);ship.rotation.set(.012*Math.sin(time*.7),o.a,.035*Math.sin(time*.9))}
    },clear
  }
}}
export const lightsDoes=t=>({lights:{
  line(s,d){
    const n=s.lit.filter(Boolean).length,i=s.lit.findIndex((on,i)=>!on&&stands(d,i,{up:true,ride:p.ride,x:p.x,z:p.z,a:p.a,speed:p.speed})===1)
    return n+'/'+s.lit.length+(n===s.lit.length?' · praam tuleb':i>=0?' · nina noole poole ja seisa':d.rides.includes(p.ride)?'':' · võta järgmine masin')+(n<s.lit.length?' · praam '+s.left+' m':'')
  },
  prompt:()=>false,
  // In something with lamps: the nearest free mark. On foot: the nearest of what stands there and is not on a mark yet.
  goal(s,d){
    const free=s.lit.map((on,i)=>on?null:markOf(d,i)).filter(Boolean);if(!free.length)return null
    const close=l=>l.reduce((a,b)=>distance(b)<distance(a)?b:a)
    if(d.rides.includes(p.ride))return close(free)
    const yard=(d.yard||[]).filter((_,i)=>i>=s.lit.length-free.length);return close(yard.length?yard:free)
  }
}})
