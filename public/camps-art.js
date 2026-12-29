// B1572: what the military camps (camps-rules.js) build into their tiles: the chain-link fence with barbed wire on
// grey steel posts, open at the gate and torn at the hole (a bent flap and a few bushes outside), the gate pillars,
// the guard booth with a floodlight, and the tank on its stand. Also the tank's body and its turret, olive and
// without any marking. Boxes are batched per tile; the netting is one see-through instanced sheet per tile.
import {T,group,box,cyl,orb,batch,bake,wheel,bodies,ink} from './art.js'
import {floors} from './clearings.js'
import {solid} from './city.js'
import {camps,pieces,gateOf,booth,fenceHigh,gateWide,onFence,tankId,olive} from './camps-rules.js'

const steel=0x8d949a,wire=0x4a4e52,concrete=0xb9b6ad,green=0x355c2f,dark=0x22262a,glass=0x1d3a52
const net=new T.MeshStandardMaterial({color:0x9aa1a6,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide,roughness:.8})
const sheet=new T.PlaneGeometry(1,1)
const owns=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
export let built=0 // pieces of fence the tiles built (tests)

// B1982: every tile of the country asked for each camp's fence, a millisecond and more a tile (four on a console): the box of all that
// decides whose tile a camp is on is worked out once, and a tile that has none of it asks no further.
export const about=camps.map(c=>{
  const at=[...pieces(c).map(([x0,z0,x1,z1])=>[(x0+x1)/2,(z0+z1)/2]),...[gateOf(c),onFence(c,c.hole),...c.tank?[c.tank]:[]].map(q=>[q.x,q.z])],xs=at.map(q=>q[0]),zs=at.map(q=>q[1])
  return {c,x0:Math.min(...xs)-150,x1:Math.max(...xs)+150,z0:Math.min(...zs)-150,z1:Math.max(...zs)+150}
})
floors.push(t=>{
  for(const {c,x0:west,x1:east,z0:north,z1:south} of about){
    if(t.x<west||t.x>east||t.z<north||t.z>south)continue
    const mine=pieces(c).filter(([x0,z0,x1,z1])=>owns(t,(x0+x1)/2,(z0+z1)/2)),gate=gateOf(c),hut=booth(c),hole=onFence(c,c.hole)
    const atGate=owns(t,gate.x,gate.z),atHole=owns(t,hole.x,hole.z),tank=c.tank&&owns(t,c.tank.x,c.tank.z)
    if(!mine.length&&!atGate&&!atHole&&!tank)continue
    const g=group(t.g),sheets=[]
    for(const [x0,z0,x1,z1] of mine){
      const mx=(x0+x1)/2,mz=(z0+z1)/2,len=Math.hypot(x1-x0,z1-z0),a=Math.atan2(x1-x0,z1-z0),base=t.height(mx,mz),y0=t.height(x0,z0)
      cyl(g,steel,x0,y0+fenceHigh/2,z0,.09,fenceHigh,.09)
      for(const [y,w] of [[fenceHigh-.12,.05],[.12,.04]])box(g,steel,mx,base+y,mz,w,w,len).rotation.y=a
      // Three strands of barbed wire on arms that lean out.
      for(const k of [0,1,2])box(g,wire,mx,base+fenceHigh+.08+k*.13,mz,.025,.025,len).rotation.y=a
      sheets.push([mx,base+fenceHigh/2-.05,mz,len,a])
      t.solids.push({...solid(mx,mz,.3,len,base+fenceHigh,a),fence:c.id})
      built++
    }
    // The posts at the far ends of the runs, where the gate and the hole open.
    for(const [x,z] of mine.flatMap(([x0,z0,x1,z1])=>[[x1,z1]]))if(!mine.some(([x0,z0])=>Math.hypot(x0-x,z0-z)<.01))cyl(g,steel,x,t.height(x,z)+fenceHigh/2,z,.09,fenceHigh,.09)
    if(atGate){
      t.keep.push([gate.x,gate.z,gateWide],[hut.x,hut.z,4])
      for(const s of [-1,1]){
        const x=gate.x+gate.ux*s*(gateWide/2+.25),z=gate.z+gate.uz*s*(gateWide/2+.25),y=t.height(x,z)
        box(g,concrete,x,y+1.5,z,.5,3,.5);box(g,0xc8392f,x,y+3.05,z,.56,.1,.56)
        t.solids.push(solid(x,z,.5,.5,y+3,0))
      }
      // The booth: walls, a flat roof over them, windows all round and a door to the camp side.
      const y=t.height(hut.x,hut.z),b=group(g,hut.x,y,hut.z,hut.a)
      box(b,0x7d8566,0,1.25,0,hut.w,2.5,hut.d);box(b,dark,0,2.58,0,hut.w+.5,.16,hut.d+.5)
      for(const [x,z,w,d] of [[0,hut.d/2+.01,1.6,.04],[0,-hut.d/2-.01,1.6,.04],[hut.w/2+.01,0,.04,1.6],[-hut.w/2-.01,0,.04,1.2]])box(b,glass,x,1.6,z,w,.8,d)
      box(b,0x5a5f50,-hut.w/2-.02,.95,.6,.04,1.9,.8)
      // The floodlight on its pole lights the gate at night.
      cyl(b,steel,hut.w/2+.4,2.6,hut.d/2+.4,.12,5.2,.12);box(b,dark,hut.w/2+.4,5.2,hut.d/2,.5,.3,.4);box(b,0xfff4c8,hut.w/2+.4,5.12,hut.d/2-.2,.42,.2,.04)
      t.solids.push(solid(hut.x,hut.z,hut.w,hut.d,y+2.7,hut.a))
    }
    if(atHole){
      // The cut netting bent back on both sides, and bushes outside that hide the way in.
      const y=t.height(hole.x,hole.z),out=-1
      for(const s of [-1,1]){
        const m=new T.Mesh(sheet,net),x=hole.x+hole.ux*s*1.05+hole.nx*out*.35,z=hole.z+hole.uz*s*1.05+hole.nz*out*.35
        m.position.set(x,y+.6,z);m.scale.set(.7,1.1,1);m.rotation.y=Math.atan2(-hole.uz,hole.ux)+s*.9;g.add(m)
      }
      for(const [u,v,r] of [[-2.6,-2.2,1.5],[2.4,-2.6,1.3],[-.4,-3.6,1.1],[3.8,-1.6,1]]){
        const x=hole.x+hole.ux*u+hole.nx*v,z=hole.z+hole.uz*u+hole.nz*v
        orb(g,green,x,t.height(x,z)+r*.45,z,r*2,r*1.3,r*1.8)
      }
    }
    if(tank){
      t.rides.push({x:c.tank.x,z:c.tank.z,a:c.tank.a,type:'Tank',color:olive,id:tankId(c)})
      t.keep.push([c.tank.x,c.tank.z,7])
      // Its stand: a concrete pad with yellow lines.
      const y=t.height(c.tank.x,c.tank.z),s=group(g,c.tank.x,y,c.tank.z,c.tank.a)
      box(s,concrete,0,.02,0,5.2,.04,9);for(const d of [-1,1])box(s,0xe0b52a,d*2.5,.05,0,.12,.02,9)
    }
    batch(g)
    if(sheets.length){
      const m=new T.InstancedMesh(sheet,net,sheets.length),q=new T.Object3D()
      sheets.forEach(([x,y,z,len,a],i)=>{q.position.set(x,y,z);q.rotation.set(0,a-Math.PI/2,0);q.scale.set(len,fenceHigh-.1,1);q.updateMatrix();m.setMatrixAt(i,q.matrix)})
      m.userData.tileGeometry=true;g.add(m)
    }
  }
})

// ---- The tank: a low hull on two tracks of road wheels, a sloped front, boxes on the mudguards, lights, a towing eye
// and exhausts at the back. The turret is drawn apart (turret()), so it can turn.
bodies.Tank=(o,color)=>{
  const hull=color??olive,shade=0x3d4628,track=0x26282b
  for(const d of [-1,1]){
    const x=d*1.42
    box(o,track,x,.14,0,.6,.16,6.2);box(o,track,x,1.02,0,.6,.1,6);box(o,0x34373b,x,.58,0,.42,.8,6)
    for(const z of [-3.05,3.05])cyl(o,track,x,.56,z,.86,.6,.86).rotation.z=Math.PI/2
    for(let i=0;i<6;i++){const hub=wheel(o,x,.42,-2.3+i*.92,.36,Math.PI/4);cyl(hub,0x4a5236,0,0,0,.72,.5,.72).rotation.z=Math.PI/2;cyl(hub,0x2c2f33,d*.26,0,0,.3,.04,.3).rotation.z=Math.PI/2}
    for(let i=0;i<20;i++)box(o,0x17191b,x,.05,-2.95+i*.31,.62,.04,.12)
    // The mudguard over the track with a stowage box on it.
    box(o,hull,x,1.1,0,.66,.06,6.6);box(o,shade,x,1.32,1.2,.5,.38,1.6)
  }
  // The hull between the tracks, the sloped front plate and the engine deck.
  box(o,hull,0,.95,.3,2.3,.9,6);const nose=box(o,hull,0,.92,-3.05,2.3,.16,1.25);nose.rotation.x=-.62
  box(o,shade,0,1.42,2.2,2.2,.06,2.1);for(let i=0;i<5;i++)box(o,0x2f3622,0,1.46,1.4+i*.4,2,.03,.08)
  box(o,hull,0,1.15,-1.9,1.2,.5,1.2)
  for(const d of [-1,1]){box(o,0xe6eef5,d*1.05,1.25,-3.42,.22,.16,.08);box(o,ink,d*1.05,1.25,-3.38,.3,.24,.08);box(o,0xd2262c,d*1.2,1.3,3.42,.16,.1,.06)}
  cyl(o,0x2b2d30,.8,1.25,3.42,.2,.3,.2).rotation.x=Math.PI/2;cyl(o,0x2b2d30,-.8,1.25,3.42,.2,.3,.2).rotation.x=Math.PI/2
  box(o,0x2b2d30,0,.7,-3.5,.5,.2,.2)
}
// The turret on its ring, the gun ahead (-z) and a hatch with a periscope on top; one mesh, turned by tank.js.
export function turret(parent){
  const o=group(parent,0,1.45,0)
  const g=new T.Group(),hull=olive,shade=0x3d4628
  box(g,hull,0,.38,.35,2.1,.62,2.6);const front=box(g,hull,0,.34,-1.02,1.8,.5,.5);front.rotation.x=.5
  box(g,shade,0,.08,.3,2.3,.1,2.9);box(g,shade,0,.42,1.75,1.9,.5,.4)
  cyl(g,shade,0,.42,-1.3,.34,.5,.34).rotation.x=Math.PI/2
  cyl(g,0x454e2c,0,.42,-2.85,.17,3.1,.17).rotation.x=Math.PI/2;cyl(g,0x2d3320,0,.42,-4.35,.24,.2,.24).rotation.x=Math.PI/2
  cyl(g,shade,.45,.74,.55,.62,.1,.62);box(g,0x22262a,.45,.86,.25,.2,.16,.16);cyl(g,shade,-.5,.74,.9,.4,.08,.4)
  box(g,0x2b2d30,-.95,.62,1.2,.06,.9,.06)
  o.add(bake(g,'tank-turret'))
  return o
}
