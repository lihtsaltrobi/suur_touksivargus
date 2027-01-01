// B1391: the coaches of the trains at Balti jaam. Each shape is built once of small pieces and joined into one mesh,
// so a coach costs the graphics card one drawing. x runs along the coach, the cab looks to +x. Names, numbers and
// logos of the real trains are left out on purpose.
import {T,box,cyl,group,painted} from './art.js'
import {join} from './weld.js'
import {kinds} from './trains-rules.js'
import {opened,foresee,steps} from './doorway.js'
import {trainDoors} from './doorway-rules.js'
import {models,trainShape,trainLamps} from './transit-model.js'
import {lampClock,lampRow} from './car-shine.js'

const dark=0x1c2026,pane=0x3d4c59,under=0x2a2e35,steel=0x8d949c,W=1.41
const flat=(c,at)=>{
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.computeVertexNormals()
  return new T.Mesh(geo,new T.MeshStandardMaterial({color:c}))
}
// A solid between the two sides of the coach: pts is its outline seen from the side (convex, counterclockwise with +x
// to the right), half(x) how far it reaches to each side at that point of the coach.
function loft(g,c,pts,half){
  const at=[],near=pts.map(([x,y])=>[x,y,half(x)]),far=pts.map(([x,y])=>[x,y,-half(x)])
  for(let i=1;i<pts.length-1;i++)at.push(...near[0],...near[i],...near[i+1],...far[0],...far[i+1],...far[i])
  for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length;at.push(...far[i],...far[j],...near[j],...far[i],...near[j],...near[i])}
  g.add(flat(c,at))
}
// A panel laid on the sloping front from one point of the side outline to another.
function panel(g,c,[x,y],[u,v],half,thick=.04){
  const l=Math.hypot(u-x,v-y),n=[(v-y)/l*thick,-(u-x)/l*thick]
  loft(g,c,[[x,y],[x+n[0],y+n[1]],[u+n[0],v+n[1]],[u,v]],()=>half)
}
const looks={
  // The Škoda units of 2025: orange roof edge and sill, a black band of windows, pale doors, white and teal slashes
  // behind the cab and a long sloping windscreen with a red panel under it.
  skoda:{body:0xf2661c,band:[1.2,3.15],nose:3,door:0xd8dad6,windows:[1.55,2.75],roof:0x9aa0a6,doors:kinds.skoda.doors,
    front:(e,b)=>[[b,.55],[e-.12,.55],[e,1],[e-.15,1.72],[e-2.25,3.86],[b,4.02]],screen:[.15,1.78,2.12,3.74],tip:1.1},
  // The older orange trains: orange sides round the windows, white lines and a shorter, steeper nose.
  flirt:{body:0xff5f14,band:[1.5,2.85],nose:2,door:0x343a42,windows:[1.62,2.72],roof:0xd8dbdd,doors:kinds.flirt.doors,
    front:(e,b)=>[[b,.5],[e-.1,.5],[e,1],[e-.08,1.8],[e-1.15,3.7],[b,4]],screen:[.07,1.86,1.1,3.62],tip:1.18}
}
function build(kind,length,cab){
  const k=looks[kind],g=new T.Group(),lit=new T.Group(),lamps=new T.Group()
  const a=-length/2+.3,e=length/2,b=cab?e-k.nose:e-.3,mid=(a+b)/2,l=b-a,[lo,hi]=k.band
  box(g,under,mid,.43,0,l,.3,2.5)
  box(g,k.body,mid,(.55+lo)/2,0,l,lo-.55,W*2)
  box(g,dark,mid,(lo+hi)/2,0,l,hi-lo,W*2-.02)
  box(g,k.body,mid,(hi+3.78)/2,0,l,3.78-hi,W*2)
  box(g,k.body,mid,3.89,0,l,.24,2.42);box(g,k.roof,mid,4.04,0,l-.4,.08,1.9)
  // Bellows between the coaches.
  box(g,dark,-length/2+.1,2.05,0,.5,3,2.2);if(!cab)box(g,dark,length/2-.1,2.05,0,.5,3,2.2)
  // Bogies.
  for(const x of [-length*.34,length*.34]){
    box(g,0x191c21,x,.5,0,3,.36,1.9)
    for(const u of [-1.15,1.15])for(const s of [-1,1])cyl(g,steel,x+u,.46,s*.8,.84,.14,.84).rotation.x=Math.PI/2
  }
  for(const s of [-1,1])for(const x of [-2.2,.1,2.3])box(g,0x3a3f47,x,.42,s*1.2,1.7,.42,.24)
  // Doors of two leaves with tall panes, windows between them.
  const doors=k.doors.filter(x=>x<b-1.2)
  for(const s of [-1,1]){
    const z=s*(W+.005)
    for(const x of doors){
      for(const d of [-1,1]){box(g,k.door,x+d*.4,1.75,z,.77,2.3,.05);box(g,dark,x+d*.4,2.05,z+s*.02,.4,1.25,.04)}
      box(g,0xffc72b,x,.56,z,1.7,.06,.07);box(g,dark,x,2.98,z,1.8,.1,.06)
    }
    const [y0,y1]=k.windows
    for(let x=a+1.15;x<b-(cab&&kind==='skoda'?3.8:.8);x+=1.92){
      if(doors.some(d=>Math.abs(d-x)<1.75))continue
      box(g,pane,x,(y0+y1)/2,z,1.62,y1-y0,.03);box(lit,0xffffff,x,(y0+y1)/2+.04,z,1.5,y1-y0-.16,.05)
    }
    if(kind==='flirt'){box(g,0xf4f1e8,mid,1.36,z,l,.07,.03);box(g,0xf4f1e8,mid,3.62,z,l,.12,.03)}
  }
  if(!cab){
    // Roof boxes and the current collector.
    box(g,0x777e86,-4.4,4.25,0,3.6,.36,1.7);box(g,0x777e86,3.9,4.25,0,4.2,.3,1.6)
    for(const s of [-1,1]){const r=box(g,dark,.2+s*.55,4.75,0,1.5,.06,.1);r.rotation.z=s*-.75}
    box(g,dark,-.02,5.28,0,.35,.06,1.7);box(g,dark,.2,4.16,0,1.7,.1,1.2)
  }else{
    // The sides narrow in one plane, so that everything laid on them lies flat.
    const w=x=>x<=b?W:W-(W-k.tip)*(x-b)/(e-b),out=x=>w(x)+.012
    loft(g,k.body,k.front(e,b),w)
    loft(g,under,[[b,.3],[e-.5,.25],[e-.12,.55],[b,.55]],x=>w(x)-.06)
    const [x0,y0,x1,y1]=k.screen
    panel(g,0x2a323b,[e-x0,y0],[e-x1,y1],k.tip-.14,.05)
    panel(g,0x55656f,[e-x0-.28*(x1-x0),y0+.28*(y1-y0)],[e-x1+.12*(x1-x0),y1-.12*(y1-y0)],k.tip-.3,.07)
    if(kind==='skoda'){
      panel(g,0xd3202c,[e-.06,1.44],[e-.15,1.76],k.tip-.16,.05)
      panel(g,dark,[e-.14,.5],[e,1.02],k.tip-.12,.06);panel(g,dark,[e,1],[e-.06,1.46],k.tip-.12,.06)
      // The black of the windows runs out into a wedge towards the lamps, with the slashes across it.
      loft(g,dark,[[b-.01,1.2],[e-.2,1.2],[e-.3,1.62],[b+1.1,2.62],[b-.01,3.15]],out)
      // From x,y down to u,v, t high at its upper end and pointed at the lower; bent where the nose begins.
      const slash=(c,x,y,u,v,t)=>{
        const f=Math.max(0,Math.min(1,(b-x)/(u-x))),m=y+(v-y)*f,n=t+(.04-t)*f,half=q=>out(q)+.02
        if(f>0)loft(g,c,[[x,y],[Math.min(b,u),m],[Math.min(b,u),m+n],[x,y+t]],half)
        if(f<1)loft(g,c,[[Math.max(b,x),m],[u,v],[u-.01,v+.04],[Math.max(b,x),m+n]],half)
      }
      slash(0xe6e6e0,b-3.1,2.6,e-.75,1.3,.5);slash(0xe6e6e0,b-1.5,2.8,e-.95,1.86,.32);slash(0x2fa9a8,b-3.5,2.1,b+.9,1.28,.24)
      box(g,pane,b-.5,2.12,0,.8,.95,W*2+.05)
    }else{
      loft(g,dark,[[b-.01,1.5],[e-.45,1.62],[e-.75,2.4],[b-.01,2.85]],out)
      panel(g,dark,[e-.1,.48],[e,1.02],k.tip-.1,.05)
      box(g,0xf4f1e8,e-.02,1.3,0,.1,.12,1.5)
    }
    box(g,steel,e+.05,.62,0,.5,.22,.3)
    for(const s of [-1,1])box(lamps,0xffffff,s*(k.tip-.12),kind==='skoda'?1.24:1.1,.1-e,.26,.16,.2)
  }
  // B1815: the same car with its doors open on side s (+1: larger z), all or those at places, and the inside behind them (doorway.js).
  const skin=meshes(g),open=(s,places=doors,make=opened)=>make(['train',kind,length,cab,s,...places.toSorted((a,b)=>a-b)].join(),skin,()=>trainDoors(doors.filter(x=>places.includes(x)),length,b,s))
  for(const s of [1,-1])open(s,doors,foresee)
  return {skin,open,lit:meshes(lit),lamps:cab?trainLamps(lamps,kind):null}
}
// B2410: the lamps of a cab as a mesh of the vehicles' own material in g, whose cab looks to +x; lead: white ones, else red. They are never off.
const running={state:1,get tick(){return lampClock.tick}}
export function lampMesh(g,lamps,lead){
  const m=new T.Mesh(lamps[lead?'white':'red'],painted);m.userData.tileGeometry=false;m.userData.shineLamps=running;m.onBeforeRender=lampRow;m.rotation.y=-Math.PI/2;g.add(m);return m
}
function meshes(g){
  const list=[];g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)list.push({m:o,matrix:o.matrixWorld})})
  return join(list)
}
// B1821: the car from Blender (tools/blender/train.py): lit: none, as its panes glow by themselves after dark; far: its
// plainer shapes. A diesel train has radiators on its roof for the current collector.
const colours={skoda:{paint:0xf2661c},flirt:{paint:0xff5f14,trim:0xf4f1e8}}
const noses={skoda:3.4,flirt:2.6},bases={skoda:26.4,flirt:18.6}
function fromBlender(kind,look,length,cab){
  const name=(look==='skoda'?'Skoda':'Flirt')+(cab?'Cab':'Mid'),packs=look==='flirt'&&!cab?[kind==='short'?'dies':'elec']:[]
  const [{skin,lamps},...far]=[0,1,2].map(lod=>trainShape(name,packs,colours[look],lod,length,bases[look])),doors=looks[look].doors,b=length/2-(cab?noses[look]:.3)
  const open=(s,places=doors,make=opened)=>make(['made',kind,length,cab,s,...places.toSorted((a,b)=>a-b)].join(),skin,()=>trainDoors(doors.filter(x=>places.includes(x)),length,b,s,look==='skoda'?0xd8dad6:colours.flirt.paint))
  for(const s of [1,-1])open(s,doors,foresee) // B1982: with all doors open, as at most platforms, made ahead
  return {skin,open,lit:null,lamps,far:far.map(q=>q.skin)}
}
// Which shape is drawn d metres off: 0 the full one (doorway.js doorsOn does the same for buses). was: the one until now.
export const farther=(d,was=0)=>{while(was<2&&d>steps[was]*1.06)was++;while(was>0&&d<steps[was-1])was--;return was}
const made=new Map()
export function coach(kind,length,cab){
  const own=models.has(16),look=kind==='skoda'?'skoda':'flirt',key=(own?kind:look)+length+!!cab+own
  if(!made.has(key))made.set(key,own?fromBlender(kind,look,length,!!cab):build(look,length,cab))
  return made.get(key)
}
