// B2074: a home of several floors that stands at its real place in the world (public/luxury-rules.js). Everything in plugins/home is
// written for a room round 0, 0 whose floor is at 0. This is the world as such a home sees it: the player, the root, the walls and the
// doors in the home's own frame (luxury-kit.js), put into the world's on the way out. One moves among all its floors, so what stands in
// the way is laid out with the height it stands at, and what the furniture is asked about is the floor one is on.
import {T,group} from '../../art.js'
import {solid} from '../../city.js'
import {floorAt,poolAt,lidAt,levelAt} from '../../luxury-kit.js'
import {toWorld,toHome} from '../../luxury-rules.js'

export const FOOT=.09 // how far over the floor the feet's height is kept (movement.js)
export function framed(world,rm){
  const h=rm.house,{a:turn,y:base}=h.at,P=world.p,q={},u={},up=new T.Vector3(0,1,0),spin=new T.Quaternion().setFromAxisAngle(up,turn),back=spin.clone().invert()
  const root=group(world.root,h.at.x,base,h.at.z,turn);root.updateMatrixWorld(true)
  const inHome=()=>toHome(h,P.x,P.z,q)
  const p=new Proxy(P,{
    get:(o,k)=>k==='x'?inHome().x:k==='z'?inHome().z:k==='y'?o.y-base:k==='a'?o.a-turn:o[k],
    set(o,k,v){
      if(k==='x'||k==='z'){const s=inHome(),x=k==='x'?v:s.x,z=k==='z'?v:s.z;toWorld(h,x,z,u);o.x=u.x;o.z=u.z}
      else if(k==='y')o.y=v+base
      else if(k==='a')o.a=v+turn
      else o[k]=v
      return true
    }})
  // The house itself: thick walls at their own heights; a rail and the outer glass go up out of a jump's reach.
  const house=h.parts.filter(b=>b.solid).map(b=>{const high=b.rail||b.edge;return {x:b.x,z:b.z,w:b.w,d:b.d,y0:b.y0,y1:high?b.y0+3.1:b.y1,rail:!!high}})
  const covers=h.lids.map(b=>out({...b,y0:b.y,y1:b.y+.3}))
  function out({x,z,w,d,y0,y1,a=0,rail=false}){toWorld(h,x,z,u);const s=solid(u.x,u.z,w,d,base+y1,a+turn);s.base=base+y0;if(rail)s.rail=true;return s}
  const shell=house.map(out),inner=h.floors.map(f=>house.filter(b=>b.y1>f.y+.32&&b.y0<f.y+1.7).map(b=>solid(b.x,b.z,b.w,b.d,4)))
  let floors=inner,level=0
  const eye=new T.Vector3(),me={}
  const w=Object.create(world,{
    p:{value:p},root:{value:root,writable:true},turn:{value:turn},house:{value:h},
    solids:{get:()=>floors[level]},
    homelock:{value:world.homelock&&Object.create(world.homelock,{held:{value:y=>world.homelock.held(base+y+(y===h.floors[level].y?FOOT:0))}})},
    level:{get:()=>level},
    distance:{value:o=>{const s=inHome();return Math.hypot(o.x-s.x,o.z-s.z)}},
    warp:{value(x,z,a=0,f=h.spawn.f){toWorld(h,x,z,u);world.warp(u.x,u.z,a+turn);P.y=base+h.floors[f].y+FOOT;level=f}},
    // What stands in the home now: [{x,z,w,d,h,a,f}], h from its own floor.
    lay:{value(list){
      floors=inner.map((b,f)=>[...b,...list.filter(o=>(o.f||0)===f).map(o=>solid(o.x,o.z,o.w,o.d,o.h,o.a))])
      world.solids=[...shell,...list.map(o=>{const y=h.floors[o.f||0].y;return out({...o,y0:y,y1:y+o.h})})]
    }},
    way:{value(x,z,a,o){toWorld(h,x,z,u);world.ways?.push({x:u.x,z:u.z,y:base,a:a+turn,half:o.half??.65,run:null})}},
    // The camera, for what thinks in the home's frame, and back again.
    seen:{value(camera,at,way){at.copy(camera.position);at.x-=h.at.x;at.y-=base;at.z-=h.at.z;at.applyQuaternion(back);if(way){camera.getWorldDirection(way);way.applyQuaternion(back)}}},
    show:{value(camera){camera.position.applyQuaternion(spin);camera.position.x+=h.at.x;camera.position.y+=base;camera.position.z+=h.at.z;camera.quaternion.premultiply(spin)}},
    // Every frame: the floor one is on, and what hangs over the head and the camera.
    step:{value(camera){
      const s=inHome(),y=P.y-base;level=levelAt(h,y)
      let lid=lidAt(h,s.x,s.z,y)
      if(camera&&lid<Infinity||camera&&y<h.floors.at(-1).y){eye.copy(camera.position);toHome(h,eye.x,eye.z,me);lid=Math.min(lid,lidAt(h,me.x,me.z,y))}
      world.lid=lid<Infinity?{y:base+lid,back:-Infinity}:null
    }}
  })
  world.covers=covers
  return w
}
// What the game asks a live room (movement.js, view.js, game.js), in the world's metres.
const at={}
export const surface=(h,x,z,y)=>{
  toHome(h,x,z,at);const v=y-h.at.y,pool=poolAt(h,at.x,at.z,v)
  if(pool)return h.at.y+pool.y
  const f=floorAt(h,at.x,at.z,v);return f<-1e5?h.at.y+h.floors[levelAt(h,v)].y:h.at.y+f
}
export const wet=(h,x,z,y)=>{toHome(h,x,z,at);return !!poolAt(h,at.x,at.z,y-h.at.y)}
export const roofed=(h,c)=>{toHome(h,c.x,c.z,at);return lidAt(h,at.x,at.z,c.y-h.at.y-1.2)<Infinity}
