// B1888: what a tile draws of a ski slope besides the snow and the rental hut (slopes.js): the lifts' pylons, cables and
// stations, signs, poles, nets, the slalom, tree runs, cannons, floodlights, the cafe and the people round it, all by
// ski-park.js and ski-lift-rules.js. A tile's standing things are one mesh and its shaped snow (kickers, moguls, waves,
// boxes) another; words go to the sign atlas, lamps to night.js. What moves is in ski-crowd.js.
import {T,group,sign,lit} from './art.js'
import {ROOM,LAMP} from './lit-rules.js'
import {areas,liftAt,along} from './ski.js'
import {kickers,raised,back,side as skirt} from './ski-kickers.js'
import {hills,bumps,boxSize,groves,courses,gateSize,onPiste,edgeOf,guns,levelOf,pisteName} from './ski-park.js'
import {kindOf,typeOf,nodesOf,cable,beside,pylons} from './ski-lift-rules.js'
import {collector,material,has,ready,rgb} from './ski-model.js'

export {ready,has}
const near=(a,t,r=1200)=>Math.abs(a.x-t.x)<=r&&Math.abs(a.z-t.z)<=r
export const wants=t=>areas.some(a=>near(a,t,900))
const owns=(t,x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
const snowLook=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});snowLook.name='shaped snow'
const jackets=[0xd23a2c,0x2368c4,0xffc233,0x1f9e8f,0xe0568b,0x7a4fc0,0xff7a1e,0x3fae4a,0xf2f0e8],pants=[0x39424f,0x23324a,0x5a4636,0x6b7480,0x2b323d]
export const clothes=n=>({top:jackets[n*7%jackets.length],low:pants[n*3%pants.length]})
const local=(q,d,[ahead,right])=>{const p=liftAt(q.line,d),c=Math.cos(p.a),s=Math.sin(p.a);return {x:p.x+c*right-s*ahead,z:p.z-s*right-c*ahead,a:p.a}}

// The light of the floodlights on the snow: a soft patch in front of each, on the ground, one mesh a tile. How strong it
// is comes from the clock (flood, ski-crowd.js); by day it is not drawn at all.
const beams=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,opacity:0,visible:false,fog:false})
beams.name='floodlight'
export function flood(level){beams.opacity=level;beams.visible=level>.01}
const patch={r:25,ahead:11,rings:[0,.16,.32,.48,.64,.82,1],spokes:18}
function beam(t,list){
  if(!list.length)return
  const at=[],tint=[],index=[],[r,g,b]=rgb(0xffe9c4)
  for(const [x0,z0] of list){
    const first=at.length/3
    patch.rings.forEach((f,i)=>{
      for(let k=0;k<patch.spokes;k++){
        const w=k/patch.spokes*2*Math.PI,x=x0+Math.cos(w)*f*patch.r,z=z0+Math.sin(w)*f*patch.r,v=(1-f*f)**2*.15
        at.push(x-t.x,t.height(x,z)+.2,z-t.z);tint.push(r*v,g*v,b*v)
        if(i){const a=first+(i-1)*patch.spokes,c=a+patch.spokes,n=(k+1)%patch.spokes;index.push(a+k,a+n,c+k,a+n,c+n,c+k)}
      }
    })
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));geo.setIndex(index)
  const m=new T.Mesh(geo,beams);m.name='Suusamäe valgus';m.position.set(t.x,0,t.z);m.userData.tileGeometry=true;m.renderOrder=2;t.g.add(m)
}
// The shaped snow: whiter on the heaps, bluer in the hollows, so that they show from above.
function* snow(t){
  const list=[...kickers.filter(k=>owns(t,k.x,k.z)).map(k=>({k,x:k.x,z:k.z,dx:k.dx,dz:k.dz,long:k.long+back,wide:k.wide+2*skirt,high:k.high})),
    ...bumps.filter(b=>owns(t,b.x,b.z))]
  if(!list.length)return
  const at=[],tint=[],index=[],low=rgb(0xc2d0ea),top=rgb(0xfdfeff),plain=rgb(0xf3f7ff),line=rgb(0x2f7fe0)
  const quad=(us,vs,b,lift,paint)=>{
    const first=at.length/3,n=vs.length
    for(const u of us)for(const v of vs){
      const x=b.x+b.dx*u-b.dz*v,z=b.z+b.dz*u+b.dx*v,h=t.height(x,z)
      at.push(x-t.x,h+lift,z-t.z)
      // Towards the rim it takes the colour of the piste round it.
      const f=Math.min(1,raised(b.k?[b.k]:[b],x,z)/b.high),rim=Math.max(0,Math.min(1,Math.min(u,b.long-u)/3,(b.wide/2-Math.abs(v))/1.8))
      for(let i=0;i<3;i++){const c=low[i]+(top[i]-low[i])*(b.k?.35+.65*f:f);tint.push(paint?paint[i]:b.k?c:plain[i]+(c-plain[i])*rim)}
    }
    for(let i=1;i<us.length;i++)for(let j=1;j<n;j++){const a=first+(i-1)*n+j-1,c=first+i*n+j-1;index.push(a,a+1,c,a+1,c+1,c)}
  }
  const steps=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
  for(const b of list){
    if(b.k){ // a kicker: its lip and its sides are drawn in blue, as on real ones
      const k=b.k,w=k.wide/2,us=steps(0,k.long,8)
      quad([...us,k.long+back],[-w-skirt,-w,-w/2,0,w/2,w,w+skirt],b,.1)
      quad([k.long-.45,k.long-.02],[-w,-w/2,0,w/2,w],b,.13,line);for(const v of [-w,w-.16])quad(us,[v,v+.16],b,.13,line)
    }else if(b.kind==='box'){
      const s=boxSize,w=s.wide/2;quad([0,s.ramp*.5,s.ramp,s.ramp+s.long,s.ramp+s.long+s.off],[-w-s.side,-w,w,w+s.side],b,.07)
    }else quad(steps(0,b.long,Math.round(b.long/.9)),steps(-b.wide/2,b.wide/2,Math.round(b.wide/.9)),b,.1)
    yield
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setIndex(index);g.computeVertexNormals()
  const m=new T.Mesh(g,snowLook);m.name='Suusamäe lumi';m.position.set(t.x,0,t.z);m.receiveShadow=m.userData.tileGeometry=true;t.g.add(m)
}

function* lift(t,area,q,k,solid,dress){
  const kind=kindOf(q),L=q.length,y=(x,z)=>t.height(x,z)
  const put=(name,at,h=0,turn=0,o={})=>k.add(name,at.x,y(at.x,at.z)+h,at.z,at.a+turn,{dress,...o})
  if(kind==='carpet'){
    for(const [d,turn] of [[0,Math.PI],[L,0]]){const p=liftAt(q.line,d);if(owns(t,p.x,p.z))put('portal',p,0,turn)}
    for(let d=1.5;d<L-1;d+=1){const p=liftAt(q.line,d);if(!owns(t,p.x,p.z))continue;const f=liftAt(q.line,d+.5),b=liftAt(q.line,d-.5);put('rail',p,.06,0,{tilt:Math.atan2(y(f.x,f.z)-y(b.x,b.z),1)})}
  }else{
    const type=typeOf(q),c=kind==='chair'?'c':'d',r=type.radius,nodes=nodesOf(q)
    for(const {d,top} of pylons(q)){
      const p=beside(q,d,r);if(!owns(t,p.x,p.z))continue
      const g=y(p.x,p.z)
      k.add(c+'foot',p.x,g,p.z,p.a,{dress}).add(c+'mast',p.x,g,p.z,p.a,{dress,sy:top-g-(c==='c'?.35:.28)}).add(c+'head',p.x,top,p.z,p.a,{dress})
      t.solids.push(solid(p.x,p.z,.75,.75,top-.6,p.a));t.keep.push([p.x,p.z,r+2.6])
    }
    yield
    // Both cables, a bar for each stretch, drawn by the tile under its middle.
    for(let i=1;i<nodes.length;i++){
      const [a]=nodes[i-1],[b]=nodes[i],n=Math.max(1,Math.ceil((b-a)/6))
      for(const side of [0,2*r])for(let j=0;j<n;j++){
        const d0=a+(b-a)*j/n,d1=a+(b-a)*(j+1)/n,p=beside(q,d0,side),v=beside(q,d1,side)
        if(owns(t,(p.x+v.x)/2,(p.z+v.z)/2))k.bar([p.x,cable(q,d0),p.z],[v.x,cable(q,d1),v.z],.026,0x232932,3)
      }
    }
    yield
    // The stations: the wheel on its mast between the two cables, the motor's house over the lower one.
    for(const [d,name,turn] of [[0,'drive',Math.PI],[L,'end',0]]){
      const p=beside(q,d,r);if(!owns(t,p.x,p.z))continue
      const g=y(p.x,p.z),top=cable(q,d)
      k.add(c+'foot',p.x,g,p.z,p.a,{dress}).add(c+'mast',p.x,g,p.z,p.a,{dress,sy:top-g-.3}).add(c+name,p.x,top,p.z,p.a+turn,{dress})
      t.solids.push(solid(p.x,p.z,.75,.75,top+1,p.a));t.keep.push([p.x,p.z,r+4])
    }
  }
  // The operator's cabin beside the way in, and the hut at the top on the flatter side.
  const foot=local(q,0,[-.6,-3.7])
  if(owns(t,foot.x,foot.z)){
    const g=y(foot.x,foot.z);k.add('cabin',foot.x,g,foot.z,foot.a,{dress})
    t.solids.push(solid(foot.x,foot.z,2.1,2.3,g+2.5,foot.a));t.keep.push([foot.x,foot.z,3])
    const b=group(t.g,foot.x,g,foot.z,foot.a)
    sign(b,'TÕSTUK',1.03,.52,0,1.5,.38,'#ffffff','#1b2a3d').rotation.y=Math.PI/2
    lit(b,0x35506a,ROOM,.96,1.55,0,.02,1.02,1.9)
  }
  const first=liftAt(q.line,0)
  if(kind!=='carpet'&&owns(t,first.x,first.z)){
    for(const ahead of [-5.4,-7.4])for(const side of [-1.3,1.3])put('queue',local(q,0,[ahead,side]))
    if(kind==='chair')put('turnstile',local(q,0,[-4.2,0]))
    t.keep.push([first.x,first.z,8])
  }
  const e=liftAt(q.line,L)
  if(owns(t,e.x,e.z)){
    const rise=side=>Math.abs(y(local(q,L,[1.5,side]).x,local(q,L,[1.5,side]).z)-y(e.x,e.z)),right=kind==='carpet'?3.4:2*typeOf(q).radius+3
    const s=rise(-4)<=rise(right)?-4:right,p=local(q,L,[1,s]),g=y(p.x,p.z)
    k.add('cabin',p.x,g,p.z,p.a+(s>0?Math.PI:0),{dress});t.solids.push(solid(p.x,p.z,2.1,2.3,g+2.5,p.a));t.keep.push([p.x,p.z,3],[e.x,e.z,8])
    const b=group(t.g,p.x,g,p.z,p.a+(s>0?Math.PI:0));sign(b,'TIPP',1.03,.52,0,1.3,.4,'#162a4a').rotation.y=Math.PI/2;lit(b,0x35506a,ROOM,.96,1.55,0,.02,1.02,1.9)
  }
  yield
}

// The edge poles, and what the hill's own data puts on its pistes.
function* dress(t,area,h,k,solid,dress){
  const y=(x,z)=>t.height(x,z),edge=(i,at,side,out)=>edgeOf(area,i,at,side,out)
  const mine=p=>owns(t,p.x,p.z),put=(name,p,turn=0,o={})=>k.add(name,p.x,y(p.x,p.z),p.z,p.a+turn,{dress,...o})
  const clear=(i,p)=>!area.pistes.some((q,j)=>j!==i&&along(q.line,p.x,p.z).d<q.width/2)&&!area.lifts.some(l=>along(l.line,p.x,p.z).d<(kindOf(l)==='carpet'?2:4.5))
  for(const [i,q] of area.pistes.entries()){
    const [paint,word]=levelOf(area,i)
    for(let at=9;at<q.length-4;at+=18)for(const side of [-1,1]){const p=edge(i,at,side,.4);if(mine(p)&&clear(i,p))put('edge',p,0,{dress:{accent:paint},sx:1.7,sy:1.2,sz:1.7})}
    // The sign at the start, read from above: its face looks up the piste.
    const p=onPiste(area,i,6,q.width/2-2.4)
    if(mine(p)){
      put('marker',p,Math.PI,{dress:{accent:paint}})
      const b=group(t.g,p.x,y(p.x,p.z),p.z,p.a);sign(b,pisteName(area,i),0,1.60,.04,1.75,.32,'#f5fbff','#1b2a3d');sign(b,word,0,1.28,.04,1.5,.23,'#f5fbff','#'+paint.toString(16).padStart(6,'0'))
      t.keep.push([p.x,p.z,1.5])
    }
  }
  yield
  for(const kind of ['nets','fences'])for(const [i,from,to,side] of h[kind]||[])for(let at=from+1.5;at<to;at+=3){
    const p=edge(i,at,side,1.4);if(!mine(p)||!clear(i,p))continue
    const a=onPiste(area,i,at-1.5,side),b=onPiste(area,i,at+1.5,side),slope=Math.atan2(y(b.x,b.z)-y(a.x,a.z),3)
    put(kind==='nets'?'net':'fence',p,0,{tilt:slope});t.solids.push(solid(p.x,p.z,.12,3,y(p.x,p.z)+1.2,p.a));t.keep.push([p.x,p.z,1.6])
  }
  for(const p of guns(area)){
    if(!mine(p))continue
    put('cannon',p);t.solids.push(solid(p.x,p.z,1.3,1.5,y(p.x,p.z)+2.2,p.a));t.keep.push([p.x,p.z,2.5])
  }
  yield
  const lamps=[]
  for(const [i,from,to] of h.lights||[])for(let at=from,n=0;at<=to;at+=30,n++){
    const side=n%2?1:-1,p=edge(i,at,side,2.2);if(!mine(p)||!clear(i,p))continue
    // Its lamps look across the piste (the piece looks to +x, which is the right going down).
    const a=p.a+(side>0?Math.PI:0),g=y(p.x,p.z);k.add('flood',p.x,g,p.z,a,{dress})
    lamps.push([p.x+Math.cos(a)*patch.ahead,p.z-Math.sin(a)*patch.ahead])
    const b=group(t.g,p.x,g,p.z,a);for(const z of [-.5,.5])lit(b,0xfff1cf,LAMP,.46,8.66,z,.05,.27,.4).rotation.z=-.2
    ;(t.lamps??=[]).push([p.x+Math.cos(a)*.8,g+8.6,p.z-Math.sin(a)*.8,true]);t.solids.push(solid(p.x,p.z,.3,.3,g+9,a));t.keep.push([p.x,p.z,1.5])
  }
  beam(t,lamps)
  for(const c of courses)if(c.area===area)for(const [n,g] of c.gates.entries()){
    if(!mine(g))continue
    const paint={accent:n%2?0x2368c4:0xd23a2c},end=n===0||n===c.gates.length-1
    for(const s of [-1,1])put('gate',{...g,x:g.x+Math.cos(g.a)*s*(gateSize.half+.36),z:g.z-Math.sin(g.a)*s*(gateSize.half+.36)},Math.PI,{dress:paint})
    if(end){const b=group(t.g,g.x,y(g.x,g.z),g.z,g.a);for(const s of [-1,1])k.add('edge',g.x+Math.cos(g.a)*s*3.05,y(g.x,g.z)+1.6,g.z-Math.sin(g.a)*s*3.05,g.a,{dress:{accent:0xd23a2c}});sign(b,n?'FINIŠ':'SLAALOM · START',0,3.05,0,6.1,.62,'#d23a2c');sign(b,n?'FINIŠ':'SLAALOM · START',0,3.05,-.02,6.1,.62,'#d23a2c').rotation.y=Math.PI}
  }
  yield
  for(const b of bumps)if(b.area===area&&b.kind==='box'){
    const u=boxSize.ramp+boxSize.long/2,p={x:b.x+b.dx*u,z:b.z+b.dz*u,a:b.a};if(!mine(p))continue
    // Along the slope between its two ends.
    const at=u=>t.height(b.x+b.dx*u,b.z+b.dz*u),y0=at(boxSize.ramp+.05),y1=at(boxSize.ramp+boxSize.long-.05);k.add('funbox',p.x,(y0+y1)/2-boxSize.high+.06,p.z,p.a,{dress:{accent:0x7a4fc0},tilt:Math.atan2(y1-y0,boxSize.long)})
  }
  for(const g of groves)if(g.area===area){
    for(const s of g.trees)if(mine(s)){k.add('spruce',s.x,y(s.x,s.z),s.z,s.at,{sx:s.size,sy:s.size*1.25,sz:s.size});t.solids.push(solid(s.x,s.z,.45,.45,y(s.x,s.z)+4))}
    const p=onPiste(area,g.piste,g.from-6,g.aside+g.wide/2-1);if(mine(p)){put('marker',p,Math.PI,{dress:{accent:0x2f5f49}});const b=group(t.g,p.x,y(p.x,p.z),p.z,p.a);sign(b,'METSARADA',0,1.60,.04,1.75,.32,'#f5fbff','#1b2a3d');sign(b,'Hoia puudest eemale',0,1.28,.04,1.7,.22,'#f5fbff','#2f5f49')}
  }
  for(const [i,at,aside] of h.arches||[]){const p=onPiste(area,i,at,aside);if(mine(p))put('arch',p)}
  yield
}

// The foot of the hill: the cafe with its tables and people, the board of the pistes, a snowman or two.
function* foot(t,area,h,k,solid,dress){
  const q=area.lifts.reduce((b,l)=>l.length>b.length?l:b),y=(x,z)=>t.height(x,z),mine=p=>owns(t,p.x,p.z)
  const [ahead,right,deg]=h.cafe.at,c=local(q,0,[ahead,right]),a=c.a+deg*Math.PI/180,big=h.cafe.kind==='cafe',half=big?2.4:1.2
  // metres [out of the counter's wall, to its right] of the cafe
  const by=(out,side,turn=0)=>({x:c.x-Math.sin(a)*(half+out)+Math.cos(a)*side,z:c.z-Math.cos(a)*(half+out)-Math.sin(a)*side,a:a+turn})
  const put=(name,p,o={})=>{if(mine(p))k.add(name,p.x,y(p.x,p.z),p.z,p.a,{dress,...o})}
  if(mine(c)){
    const hs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{const p={x:c.x+Math.cos(a)*u*half*1.4-Math.sin(a)*v*half,z:c.z-Math.sin(a)*u*half*1.4-Math.cos(a)*v*half};return y(p.x,p.z)}),g=Math.max(...hs)
    k.add(h.cafe.kind,c.x,g,c.z,a,{dress})
    const w=big?7.4:3,d=big?4.8:2.4;t.solids.push(solid(c.x,c.z,w,d,g+3.4,a));t.keep.push([c.x,c.z,big?8:5])
    const b=group(t.g,c.x,g,c.z,a),f=-(d/2+.12)
    sign(b,h.cafe.name,big?-.2:0,big?2.72:2.62,big?-(d/2+2.86):-(d/2+.62),big?4.6:2.7,big?.62:.42,'#5f3d28','#fff1cf').rotation.y=Math.PI
    lit(b,0xffce68,ROOM,big?-2.15:0,1.62,f,big?2:1.8,.9,.05);if(big){lit(b,0xffce68,ROOM,.95,1.55,f-.02,1.2,1,.05);for(const s of [-1,1])lit(b,0xffce68,ROOM,s*3.86,1.55,0,.05,1,1.4)}
    for(const s of [-1,1])lit(b,0xfff1cf,LAMP,s*(w/2-.3),big?2.5:2.3,big?-(d/2+2.5):f-.3,.14,.16,.14)
    ;(t.lamps??=[]).push([by(3,0).x,g+2.6,by(3,0).z,false])
  }
  yield
  const out=big?5.2:3.4,wide=big?2.6:2
  for(const [n,s] of [-1,1].entries()){
    const p=by(out,s*wide,.2*s);put('table',p);if(mine(p)){t.solids.push(solid(p.x,p.z,1.4,1.9,y(p.x,p.z)+.75,p.a));t.keep.push([p.x,p.z,2])}
    for(let i=0;i<(big?3:2);i++)put('person',by(out+(i-1)*1.1,s*wide+(i%2?1.45:-1.45),(i%2?1:-1)*1.4+i*.3),{dress:clothes(n*5+i+h.skiers)})
  }
  put('rack',by(big?3.6:1.4,big?4.6:2.6,Math.PI*.9))
  put('person',by(big?3.3:1.3,big?-2.1:.3,Math.PI),{dress:clothes(h.skiers+4)})
  if(h.fire){const p=by(10,.5);put('campfire',p);for(let i=0;i<4;i++){const v=i*1.5+.6;put('person',{x:p.x+Math.cos(v)*2.4,z:p.z-Math.sin(v)*2.4,a:v+Math.PI/2},{dress:clothes(i+20)})}if(mine(p)){(t.lamps??=[]).push([p.x,y(p.x,p.z)+.9,p.z,false]);const b=group(t.g,p.x,y(p.x,p.z),p.z);lit(b,0xffa424,LAMP,0,.45,0,.2,.45,.2);t.solids.push(solid(p.x,p.z,1.2,1.2,y(p.x,p.z)+.5));t.keep.push([p.x,p.z,3])}}
  for(let i=0;i<(h.snowmen||0);i++)put('snowman',by(1.2+i*1.7,-(big?6.5:4)-i*1.1,-.4+i*.5))
  if(h.groomer){const [f,r,d]=h.groomer,p=local(q,0,[f,r]);p.a+=d*Math.PI/180;put('groomer',p);if(mine(p)){t.solids.push(solid(p.x,p.z,4,6,y(p.x,p.z)+2.6,p.a));t.keep.push([p.x,p.z,5])}}
  // Skiers in the queue of the main lift.
  for(let i=0;i<Math.min(3,h.skiers>>1);i++)put('stand',local(q,0,[-5.2-i*1.5,i%2?.45:-.4]),{dress:clothes(i+30)})
  yield
  // The board: every piste with its colour, read by who comes up to the hut.
  const p=local(q,0,[-6,-14.6])
  if(mine(p)){
    const g=y(p.x,p.z);k.add('board',p.x,g,p.z,p.a+Math.PI,{dress});t.solids.push(solid(p.x,p.z,3,.2,g+2.6,p.a));t.keep.push([p.x,p.z,2.5])
    const b=group(t.g,p.x,g,p.z,p.a),n=area.pistes.length,two=n>4,rows=two?Math.ceil(n/2):n
    sign(b,area.name.toUpperCase(),0,2.46,.055,2.4,.26,'#f5fbff','#1b2a3d')
    for(let i=0;i<n;i++){
      const [paint,word]=levelOf(area,i),col=two?Math.floor(i/rows):0,x=two?col*1.3-.65:0,Y=2.12-(i%rows)*.29
      sign(b,pisteName(area,i)+(two?'':' · '+word),x,Y,.055,two?1.22:2.4,.24,'#'+paint.toString(16).padStart(6,'0'))
    }
  }
}

// Everything of the slopes near tile t, a step at a time.
export function* scenery(t,solid){
  if(!has())return
  yield* snow(t)
  const k=collector(t.x,t.z)
  for(const area of areas){
    if(!near(area,t))continue
    const h=hills[area.name],paint={accent:h.accent}
    for(const q of area.lifts)yield* lift(t,area,q,k,solid,paint)
    yield* dress(t,area,h,k,solid,paint)
    yield* foot(t,area,h,k,solid,paint)
  }
  if(!k.count)return
  yield
  const m=new T.Mesh(k.geometry(),material);m.name='Suusamägi';m.position.set(t.x,0,t.z);m.castShadow=m.receiveShadow=m.userData.tileGeometry=true;t.g.add(m)
}
