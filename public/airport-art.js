// B1395: the planes at the airport, built of simple shells and joined into one mesh each. The nose points to -z, y=0
// is the ground under the wheels. Every airline, name and livery is made up: no real airline or logo is copied.
// B1827: they are made in Blender now (tools/blender/planes.py, vessel-model.js) and painted here; the shells below are what is
// drawn when that file cannot be had.
import {T,box,cyl} from './art.js'
import {joining} from './weld.js'
import {finish} from './build-steps.js'
import {has,put,lights} from './vessel-model.js'

const pane=0x1f3040,white=0xf4f5f1,steel=0x9aa2aa,dark=0x22272f,tyre=0x17191d
export const looks=[
  {top:white,belly:0x1fa37a,tail:0x1fa37a,stripe:0xffc21a,engine:0x1fa37a,text:'#1fa37a'},     // Tõuks Air
  {top:white,belly:0x2b5fb3,tail:0x2b5fb3,stripe:0x7fc8f0,engine:white,text:'#2b5fb3'},        // Lahemaa Lennud
  {top:0xf2a33a,belly:0xd97f1e,tail:white,stripe:white,engine:white,text:'#ffffff'},           // Pilvevedu
  {top:0x27325e,belly:white,tail:0x27325e,stripe:0xd8dde6,engine:0x27325e,text:'#ffffff'},     // Põhjakonn
  {top:0xd9dcdf,belly:0xb8bdc2,tail:0xb4452f,stripe:0xb4452f,engine:0xb4452f,text:'#b4452f'},  // Kastivedu
  {top:white,belly:0xdfe3e6,tail:0x7a2d3c,stripe:0x7a2d3c,engine:white,text:''},{top:0x39414d,belly:0x2b313b,tail:0x39414d,stripe:0xc9a24a,engine:0x39414d,text:''},
  {top:white,belly:0xc9ccd1,tail:0x7d848c,stripe:0xc2362f,engine:0x7d848c,text:'#c2362f'}                // Kurelend (B1575)
]
function add(g,c,at){
  if(!at.length)return
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.computeVertexNormals()
  g.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:c})))
}
// A body of round levels [z, y, half width, half height] from the nose to the tail. tint(i, angle) picks the colour of
// each plate: i is the gap between two levels, angle goes from -90 (below) to 90 degrees (above).
export function hull(g,levels,tint,n=16){
  const faces=new Map(),point=([z,y,w,h],k)=>{const a=k/n*Math.PI*2;return [Math.sin(a)*w,y-Math.cos(a)*h,z]}
  for(let i=1;i<levels.length;i++)for(let k=0;k<n;k++){
    const a=point(levels[i-1],k),b=point(levels[i-1],k+1),c=point(levels[i],k+1),d=point(levels[i],k)
    const m=(k+.5)/n*360,up=m<180?m-90:270-m,color=tint(i-1,up)
    if(!faces.has(color))faces.set(color,[])
    faces.get(color).push(...a,...b,...c,...a,...c,...d)
  }
  for(const [c,at] of faces)add(g,c,at)
}
// A wing or fin: corners [x, y, z front, z back, thickness] from the root to the tip, on the side d, closed at the tip.
export function wing(g,c,d,ribs,upright=false){
  const at=[],lift=([,,,,t],s)=>upright?[s*t/2,0]:[0,s*t/2]
  const p=(r,z,s)=>{const [u,v]=lift(r,s);return [d*r[0]+u,r[1]+v,z]}
  const quad=(a,b,e,f)=>{const list=d*(upright?-1:1)>0?[a,b,e,a,e,f]:[a,e,b,a,f,e];for(const q of list)at.push(...q)}
  for(let i=1;i<ribs.length;i++){
    const a=ribs[i-1],b=ribs[i],mid=r=>r[2]+(r[3]-r[2])*.3
    for(const s of [1,-1]){
      const f=s>0?quad:(...q)=>quad(...q.reverse())
      // Sharp in front and behind, thickest at a third of the depth.
      f([d*a[0],a[1],a[2]],p(a,mid(a),s),p(b,mid(b),s),[d*b[0],b[1],b[2]])
      f(p(a,mid(a),s),[d*a[0],a[1],a[3]],[d*b[0],b[1],b[3]],p(b,mid(b),s))
    }
  }
  const t=ribs.at(-1),m=t[2]+(t[3]-t[2])*.3
  quad([d*t[0],t[1],t[2]],p(t,m,-1),[d*t[0],t[1],t[3]],p(t,m,1))
  add(g,c,at)
}
const pipe=(g,c,x,y,z,r,l)=>{cyl(g,c,x,y,z,r*2,l,r*2).rotation.x=Math.PI/2}
function wheels(g,x,y,z,r,twin=true){
  box(g,steel,x,(y+r)/2,z,.16,y-r,.18)
  for(const s of twin?[-1,1]:[0])cyl(g,tyre,x+s*r*.62,r,z,r*2,r*.62,r*2).rotation.z=Math.PI/2
}
// Windows along both sides: most of them lit after dusk.
function windows(g,lit,x,y,from,to,step,w=.32,h=.46){
  let i=0
  for(let z=from;z<=to;z+=step,i++)for(const s of [-1,1]){box(g,pane,s*x,y,z,.05,h,w);if((i*5+s)%7)box(lit,0xffdf9e,s*x,y,z,.08,h*.86,w*.9)}
}
const lamp=(lit,c,x,y,z,r=.22)=>box(lit,c,x,y,z,r,r,r)
const cockpit=(i,up,at,k)=>i===at&&up>14&&up<62?pane:null
function jet(g,gear,lit,k,cargo){
  const levels=[[-18.8,3.1,.04,.04],[-18.3,3.14,.62,.62],[-17.4,3.24,1.12,1.14],[-16.6,3.36,1.46,1.52],[-15.6,3.5,1.74,1.8],[-13.6,3.6,1.95,2.02],[9.6,3.6,1.95,2.02],[12.8,3.85,1.7,1.74],[15.8,4.3,1.14,1.16],[18,4.68,.5,.52],[18.8,4.8,.16,.18]]
  hull(g,levels,(i,up)=>cockpit(i,up,3)??(up<-30?k.belly:up<-18?k.stripe:i>=8?k.tail:k.top),20)
  if(!cargo)windows(g,lit,1.94,3.98,-11.6,9.2,.95)
  else{box(g,k.stripe,-1.9,3.9,-9.6,.14,2.5,3.6);box(g,dark,-1.96,3.9,-9.6,.06,.08,3.4)}
  for(const s of [-1,1])for(const z of cargo?[-13]:[-13,10.3])box(g,z<0?0xd5d9dc:0xd5d9dc,s*1.93,3.75,z,.07,1.8,.85)
  for(const d of [-1,1]){
    wing(g,0xc3c9ce,d,[[1.2,2.5,-4.9,3.6,.75],[6.2,2.95,-2.2,3.5,.5],[16.6,3.85,3.2,5,.16]])
    wing(g,k.tail,d,[[16.6,3.85,3.2,5,.16],[17.2,5.6,4.9,5.8,.07]])
    wing(g,k.tail===white?k.top:0xc3c9ce,d,[[.7,4.7,13.8,17.4,.3],[6.2,5.1,16.6,18.5,.1]])
    pipe(g,k.engine,d*5.8,1.72,-4.2,1.08,3.6);pipe(g,steel,d*5.8,1.72,-5.9,1.12,.5);pipe(g,dark,d*5.8,1.72,-6.16,.92,.06);pipe(g,steel,d*5.8,1.72,-1.9,.62,1.6)
    cyl(g,0x646c75,d*5.8,1.72,-6.2,.5,.1,.5).rotation.x=Math.PI/2;box(g,0xc3c9ce,d*5.8,2.65,-2.6,.22,.9,3)
    box(g,0xb3b9be,d*3.8,2.5,3.1,.6,.34,3.4);wheels(gear,d*3.8,2.5,2.2,.62)
    lamp(lit,d<0?0xff3b30:0x3bff6a,d*17.2,5.5,5);lamp(lit,0xffffff,d*1.6,2.6,-5,.3)
  }
  wing(g,k.tail,1,[[0,4.9,11.4,17.8,.5],[0,6,13.6,18.2,.36],[0,12,17,19.2,.12]],true)
  wheels(gear,0,2.2,-13,.4);lamp(lit,0xff2b20,0,5.7,-1,.26);lamp(lit,0xffffff,0,4.8,18.9,.2)
}
function prop(g,gear,lit,k){
  const levels=[[-13.6,2.1,.04,.04],[-13.2,2.12,.5,.48],[-12.3,2.2,.92,.9],[-11.5,2.32,1.14,1.16],[-10.5,2.42,1.3,1.32],[6.2,2.45,1.34,1.36],[9.4,2.8,1.04,1.04],[12.2,3.25,.5,.54],[13.4,3.45,.14,.16]]
  hull(g,levels,(i,up)=>cockpit(i,up,2)??(up<-30?k.belly:up<-16?k.stripe:i>=6?k.tail:k.top),18)
  windows(g,lit,1.33,2.72,-8.4,5.4,1.05)
  box(g,0xc3c9ce,0,3.95,-.2,2.2,.5,3.4)
  for(const d of [-1,1]){
    wing(g,0xc3c9ce,d,[[.3,4.1,-1.5,1.3,.46],[5,4.14,-1.5,1.25,.42],[13.4,4.4,-.8,.8,.14]])
    wing(g,k.tail,d,[[.1,7.6,11.4,13.4,.2],[3.6,7.66,12,13.4,.09]])
    hull(g,[[-3.6,3.6,.2,.22],[-3.2,3.6,.46,.5],[-1.4,3.6,.5,.62],[1.2,3.62,.46,.5],[3,3.75,.12,.14]].map(q=>q),()=>k.engine,10)
    g.children.slice(-1)[0].position.x=d*4.1
    hull(g,[[-1.2,1.5,.1,.1],[-.4,1.4,.42,.6],[2,1.4,.42,.6],[3.2,1.6,.1,.1]],()=>k.belly,8);g.children.slice(-1)[0].position.x=d*1.5
    wheels(gear,d*1.75,1.1,.9,.46)
    lamp(lit,d<0?0xff3b30:0x3bff6a,d*13.4,4.4,-.8,.2);lamp(lit,0xffffff,d*1.6,1.5,-1.1,.24)
  }
  wing(g,k.tail,1,[[0,3,8.2,12.8,.4],[0,4.4,9.8,12.9,.32],[0,7.7,11.4,13.5,.16]],true)
  wheels(gear,0,1.3,-10.6,.32);lamp(lit,0xff2b20,0,4.35,0,.22)
}
// A small business jet.
function small(g,gear,lit,k){
  const levels=[[-7.9,1.5,.03,.03],[-7.4,1.52,.36,.34],[-6.4,1.6,.64,.62],[-5.6,1.72,.8,.82],[-4.8,1.78,.88,.9],[2.8,1.8,.88,.9],[5.4,2,.6,.62],[7.2,2.25,.2,.22]]
  hull(g,levels,(i,up)=>cockpit(i,up,2)??(up<-24?k.belly:up<-10?k.stripe:i>=5?k.tail:k.top),14)
  windows(g,lit,.87,1.98,-3.4,1.8,1.05,.46,.4)
  for(const d of [-1,1]){
    wing(g,k.belly,d,[[.4,1.15,-1.2,2.4,.32],[7.6,1.65,1.4,2.6,.1]]);wing(g,k.tail,d,[[7.6,1.65,1.4,2.6,.1],[7.8,2.4,2.2,2.9,.05]])
    wing(g,k.tail,d,[[.05,4.5,6.2,7.7,.16],[2.5,4.55,6.9,7.8,.07]])
    pipe(g,k.engine,d*1.32,2.25,3.4,.42,2.2);pipe(g,dark,d*1.32,2.25,2.27,.34,.06);pipe(g,steel,d*1.32,2.25,4.7,.28,.5);box(g,k.top,d*.95,2.25,3.4,.5,.14,1.2)
    wheels(gear,d*1.5,1.1,1.2,.28,false);lamp(lit,d<0?0xff3b30:0x3bff6a,d*7.8,2.3,2.1,.14)
  }
  wing(g,k.tail,1,[[0,2.4,3.8,6.8,.3],[0,4.6,6.1,7.6,.12]],true)
  wheels(gear,0,1.2,-5.4,.22)
}
// B1827: Blender's in the colours of the airline k, with the lamps where they were.
const metal=0xc3c9ce
function model(g,gear,lit,kind,k){
  const cargo=kind==='freighter',body=cargo?'jet':kind
  const own={...k,screen:pane,pane,wing:kind==='small'?k.belly:metal,stab:k.tail===white?k.top:metal,door:0xd5d9dc,lip:steel,fan:0x3a424b,dark}
  put(g,body,own);put(gear,body+'gear',own)
  if(body==='jet')put(g,cargo?'jetcargo':'jetcabin',own)
  if(!cargo)lights(lit,kind==='jet'?'jetcabin':kind,{color:0xffdf9e,out:.02,on:i=>i%7!==4})
  for(const d of [-1,1]){
    const side=d<0?0xff3b30:0x3bff6a
    if(body==='jet'){lamp(lit,side,d*17.2,5.5,5);lamp(lit,0xffffff,d*1.7,2.5,-5.4,.3)}
    else if(kind==='prop'){lamp(lit,side,d*13.4,4.4,-.6,.2);lamp(lit,0xffffff,d*1.42,1.42,-1.65,.24)}
    else lamp(lit,side,d*7.8,2.36,2.2,.14)
  }
  if(body==='jet'){lamp(lit,0xff2b20,0,5.7,-1,.26);lamp(lit,0xffffff,0,4.95,18.85,.2)}else if(kind==='prop')lamp(lit,0xff2b20,0,4.35,0,.22)
}
const builders={jet,freighter:(g,gear,lit,k)=>jet(g,gear,lit,k,true),prop,small}
function joinedIn(g){
  const list=[];g.updateMatrixWorld(true);g.traverse(o=>{if(o.isMesh)list.push({m:o,matrix:o.matrixWorld})})
  return joining(list)
}
const joined=g=>finish(joinedIn(g))
const made=new Map()
export const plane=(kind,look)=>finish(shaping(kind,look))
export function* shaping(kind,look){ // B1982: in steps
  const there=has(kind==='freighter'?'jet':kind),key=kind+look+there
  if(!made.has(key)){
    const g=new T.Group(),gear=new T.Group(),lit=new T.Group();if(there)model(g,gear,lit,kind,looks[look]);else builders[kind](g,gear,lit,looks[look])
    yield;const skin=yield* joinedIn(g);yield;made.set(key,{skin,gear:yield* joinedIn(gear),lit:yield* joinedIn(lit)})
  }
  return made.get(key)
}
// Six blades and a cap, turned about the z axis. Where they sit on the big propeller plane: x, y, z.
export const props=[[-4.1,3.6,-3.75],[4.1,3.6,-3.75]]
const blades={}
export function propeller(){
  const there=has('propeller');if(blades[there])return blades[there]
  const g=new T.Group();if(put(g,'propeller',{dark}))return blades[there]=joined(g)
  for(let i=0;i<6;i++){const b=new T.Group();b.rotation.z=i*Math.PI/3;g.add(b);box(b,dark,0,1.02,0,.24,1.7,.07);box(b,0xf2c230,0,1.86,0,.24,.18,.075)}
  cyl(g,steel,0,0,-.12,.5,.4,.5).rotation.x=Math.PI/2
  return blades[there]=joined(g)
}
// Where the airline's name stands: height, distance behind the nose, letter height, half width of the body there.
export const nameplate={jet:[4.95,6.6,.85,1.66],freighter:[4.2,15,1.5,1.97],prop:[3.35,5.2,.55,1.1]}

// ---- The little plane the player flies: "Pääsuke P-1", an open two-seater in the colours of a swallow.
export const cabin=[0,.56,.3]
const own={}
export function swallow(){
  const there=has('swallow');if(own[there])return own[there]
  const g=new T.Group(),blue=0x1f2f63,red=0xc4532d,prop=new T.Group()
  if(there){
    put(g,'swallow',{blue,red,white,rim:0x5a3a28,seat:0x7a4a2c,glass:0x9fdcff,dark});put(prop,'swallowprop',{blade:0x7a4a2c,red})
    return own[there]={skin:joined(g),prop:joined(prop),at:[0,1.2,-3.2]}
  }
  const levels=[[-3.1,1.2,.3,.3],[-2.9,1.2,.46,.46],[-1.7,1.2,.55,.58],[-.4,1.22,.56,.62],[1.1,1.24,.52,.58],[3,1.4,.28,.32],[4.3,1.52,.1,.14]]
  hull(g,levels,(i,up)=>up<-20?white:i===0?red:blue,14)
  box(g,dark,0,1.86,.36,.74,.05,1.15);box(g,0x7a4a2c,0,1.93,1,.46,.22,.1)
  const glass=box(g,0x9fdcff,0,2.02,-.42,.74,.36,.05);glass.rotation.x=-.5;for(const s of [-1,1])box(g,dark,s*.38,2.02,-.42,.04,.4,.06).rotation.x=-.5
  for(const d of [-1,1]){
    // Blue above, white below, with a red band near the tip.
    wing(g,blue,d,[[.3,.94,-1.25,.35,.2],[3.8,1.23,-1.04,.25,.14]]);wing(g,red,d,[[3.8,1.23,-1.04,.25,.14],[4.5,1.28,-1,.23,.13]]);wing(g,blue,d,[[4.5,1.28,-1,.23,.13],[5.4,1.35,-.9,.18,.08]])
    wing(g,white,d,[[.3,.89,-1.2,.3,.2],[5.2,1.28,-.9,.17,.09]])
    wing(g,blue,d,[[.05,1.6,3.3,4.3,.12],[1.9,1.64,3.7,4.5,.06]])
    const leg=box(g,steel,d*.72,.68,-.95,.1,.8,.14);leg.rotation.z=d*.35;cyl(g,tyre,d*.9,.3,-.95,.6,.2,.6).rotation.z=Math.PI/2;box(g,red,d*.9,.5,-.95,.26,.2,.56)
    pipe(g,dark,d*.4,.95,-2.4,.07,.7)
  }
  // A forked tail, as a swallow has.
  wing(g,blue,1,[[0,1.6,3,4.4,.16],[0,2.9,4.1,4.9,.06]],true)
  for(const d of [-1,1])wing(g,red,d,[[.05,1.56,4.2,4.5,.06],[.7,1.6,4.7,5.5,.03]])
  box(g,steel,0,.8,4.2,.07,1.3,.1);cyl(g,tyre,0,.14,4.25,.28,.1,.28).rotation.z=Math.PI/2
  box(prop,0x7a4a2c,0,0,0,.2,2.1,.07);for(const s of [-1,1])box(prop,0xf2c230,0,s*.98,0,.2,.14,.075);cyl(prop,red,0,0,-.14,.36,.36,.36).rotation.x=Math.PI/2
  own[there]={skin:joined(g),prop:joined(prop),at:[0,1.2,-3.2]}
  return own[there]
}

// ---- B1572: the jet at Ämari, "Kiirkajakas K-9" (parody-names.js army): a small grey two-seat trainer jet with
// swept wings, two fins and one engine; no roundel, number or any other marking. prop is the glowing nozzle ring.
const gull={}
export function kajakas(){
  const there=has('kajakas');if(gull[there])return gull[there]
  const g=new T.Group(),grey=0x8e979f,belly=0xb9c0c6,edge=0x5d666e,prop=new T.Group()
  if(there){
    put(g,'kajakas',{grey,belly,edge,canopy:0x2a4a66,frame:0x1b2c40,dark});put(prop,'kajakasprop',{fire:0xff8a3c,core:0x9c4a26,hole:0x3a2f2a})
    return gull[there]={skin:joined(g),prop:joined(prop),at:[0,1.55,4.75]}
  }
  const levels=[[-5.2,1.45,.04,.04],[-4.6,1.45,.3,.3],[-3.4,1.5,.55,.55],[-1.8,1.55,.7,.72],[0,1.55,.78,.74],[2.4,1.55,.72,.66],[4.2,1.55,.5,.5],[4.7,1.55,.44,.44]]
  hull(g,levels,(i,up)=>up<-25?belly:i===0?edge:grey,14)
  const glass=box(g,0x2a4a66,0,2.2,-2.3,.86,.42,2.2);glass.rotation.x=-.06;box(g,edge,0,2.24,-1.2,.9,.06,.06)
  for(const d of [-1,1]){
    wing(g,grey,d,[[.6,1.25,-.6,2.6,.22],[4.6,1.3,1.7,3.1,.08]])
    wing(g,grey,d,[[.4,1.55,3.6,4.6,.1],[2,1.6,4.3,4.9,.05]])
    wing(g,grey,d,[[.35,1.95,3.2,4.6,.1],[.6,3.2,4.2,4.9,.05]],true)
    // Intakes beside the cockpit, the main legs under the wings.
    box(g,edge,d*.78,1.45,-.8,.3,.5,1.4)
    const leg=box(g,steel,d*1.5,.66,1.2,.1,.9,.14);leg.rotation.z=d*.12;cyl(g,tyre,d*1.56,.3,1.2,.6,.22,.6).rotation.z=Math.PI/2
  }
  box(g,steel,0,.7,-3.6,.09,1.1,.12);cyl(g,tyre,0,.24,-3.6,.48,.16,.48).rotation.z=Math.PI/2
  cyl(prop,0xff8a3c,0,0,0,.62,.12,.62).rotation.x=Math.PI/2;cyl(prop,0x3a2f2a,0,0,-.05,.4,.14,.4).rotation.x=Math.PI/2
  gull[there]={skin:joined(g),prop:joined(prop),at:[0,1.55,4.75]}
  return gull[there]
}
