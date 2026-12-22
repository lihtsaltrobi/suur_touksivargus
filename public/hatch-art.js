// B1616: the ride-hailing taxi (bolt-rules.js): a compact five-door hatch and its estate, the Touring with roof rails,
// both made in Blender (tools/blender/hatch.py, sport-model.js), with the brand's wordmark on both front doors and a
// small sticker low in the windscreen. It rides as a Car. When the file cannot be had, the hand-built bodies below stand
// in: a low swept nose with slim lamps, a wide dark lower grille, a long glasshouse, on the plain car's wheels.
import {T,bodies,wheels,wipers,form,box,group,vehicle,flats,ink,white} from './art.js'
import {blenderBody} from './vehicles-art.js'
import {blender} from './sport-model.js'
import {dentTrim} from './dents.js'
import {brand,bodyOf,isDark,platesOf,doorDecal} from './bolt-rules.js'

const glass=0x23476c,silver=0xc9d3dc,red=0xff3638,lamp=0xfff9e9
// A ring of form() by where its section starts and ends along z (a round section reaches .984 of its depth).
const ring=(y,w,front,rear)=>[y,w,+((rear-front)/.984).toFixed(3),+((rear+front)/2).toFixed(3)]
// The windscreen of both, from (y .95, z -1.3) to (y 1.34, z -.55); back is the
// rear end of the body, top and low where the rear glass ends at the roof and at the waist.
function glasshouse(o,color,back,low,top){
  const lower=ring(.95,1.78,-1.3,low),upper=ring(1.34,1.48,-.55,top)
  form(o,glass,[lower,upper],-12)
  form(o,color,[ring(1.32,1.51,-.57,top+.02),ring(1.42,1.4,-.47,top-.06)],-12)
  wipers(o,lower,upper)
}
// The lower body, the same for both: a long bonnet that slopes down to the nose, a high waist, the flanks at |x| .965.
function shell(o,color,back){
  form(o,color,[ring(.21,1.82,-2.04,back-.08),ring(.38,1.96,-2.2,back),ring(.74,1.96,-2.18,back),ring(.88,1.86,-2,back-.04),ring(.97,1.8,-1.75,back-.1)],-12)
  // The dark lower grille with the fog lamps, the slim upper grille under a bright bar, the plate.
  box(o,ink,0,.42,-2.16,1.14,.25,.1)
  box(o,ink,0,.68,-2.12,.7,.07,.06);box(o,silver,0,.73,-2.09,.66,.02,.04)
  box(o,white,0,.47,-2.215,.47,.1,.02);box(o,0x166ce6,-.2,.47,-2.226,.05,.1,.014)
  for(const d of [-1,1]){
    box(o,ink,d*.7,.4,-2.13,.22,.13,.08);box(o,0xe8eef4,d*.7,.4,-2.175,.12,.06,.02)
    // Slim head lamps swept back round the corners of the nose.
    box(o,lamp,d*.6,.8,-2.0,.46,.075,.08).rotation.y=-d*.6
    box(o,ink,d*.6,.76,-2.0,.48,.03,.08).rotation.y=-d*.6
    // Sill, door seams and handles, the wing mirror, a dark lip over each wheel.
    box(o,ink,d*.965,.31,0,.05,.11,2.4)
    for(const z of [-.72,.4,1.3])box(o,ink,d*.972,.63,z,.012,.62,.02)
    for(const z of [.22,1.18])box(o,silver,d*.975,.83,z,.02,.035,.16)
    box(o,color,d*.95,1.02,-.95,.2,.12,.17);box(o,ink,d*.86,.99,-.92,.06,.06,.1)
    for(const z of [-1.35,1.35])box(o,ink,d*.95,.73,z,.06,.05,.9)
    // The black B pillar on the side glass (flat there at |x| .8 halfway up).
    box(o,ink,d*.815,1.15,.4,.04,.42,.09).rotation.z=d*.37
  }
}
// The rear: lamps wrapping round the rounded corners, the bumper, the plate. z: the rear of the body at the lamps.
function tail(o,z){
  const corner=(z-2)/2+.92*(z+2)/2/.984 // halfway along the corner of the round section (form()), at x .65
  box(o,ink,0,.42,z+.04,1.6,.16,.08)
  box(o,white,0,.62,z+.01,.47,.1,.02);box(o,0x166ce6,-.2,.62,z+.02,.05,.1,.014)
  for(const d of [-1,1]){
    box(o,red,d*.4,.84,z,.26,.12,.06)
    box(o,red,d*.65,.84,corner,.42,.12,.06).rotation.y=d*.75
  }
}
// The estate: the roof carried to a tailgate leaning a little forward, a third side window and roof rails.
const touring=(o,color)=>{
  shell(o,color,2.3);glasshouse(o,color,2.3,2.2,1.95)
  for(const d of [-1,1]){
    box(o,color,d*.815,1.15,1.32,.04,.42,.1).rotation.z=d*.37
    // Roof rails on two feet each.
    box(o,0x9aa5b1,d*.58,1.47,.7,.05,.04,2.4)
    for(const z of [-.4,1.8])box(o,ink,d*.58,1.43,z,.07,.07,.12)
  }
  box(o,color,0,1.39,1.98,1.25,.05,.16)
  box(o,ink,.08,1.12,2.17,.03,.3,.02).rotation.z=.9
  tail(o,2.26)
  wheels(o,.921,1.35,.733,5)
}
// The hatch: shorter, the rear window sloping down to a small spoiler over the tailgate.
const hatch=(o,color)=>{
  shell(o,color,2.12);glasshouse(o,color,2.12,1.95,1.2)
  // A wide C pillar along the sloping rear window, where the side glass is still flat.
  for(const d of [-1,1])box(o,color,d*.815,1.13,1,.04,.5,.2).rotation.set(-.8,0,d*.27)
  box(o,color,0,1.4,1.22,1.25,.05,.2).rotation.x=-.2
  tail(o,2.08)
  wheels(o,.921,1.35,.733,5)
}

// The wipers' places on the Blender bodies' windscreen; the hand-built ones are made as narrow as those, so the
// wordmark lies on their doors too (the sticker is then behind the glass, out of sight).
const windscreen=[[1.01,1.1,0,-.985],[1.43,0,0,-.15]]
for(const [name,code] of [['Hatch',hatch],['Touring',touring]])bodies[name]=(o,color)=>{
  if(blender[name])return blenderBody(o,name,color,windscreen)
  const g=group(o);g.scale.x=.9;code(g,color)
}

// The wordmark and the sticker: one picture and one mesh shared by every such car in the city (one draw more a car,
// where the TAKSO's roof light and trim cost three).
const word=Math.round(512*.24/.8),tag=Math.round(512*.11/.22),high=word+tag+word
let look=null
const leaves=new Map(),shapes=new Map()
function picture(){
  const c=document.createElement('canvas'),w=512;c.width=w;c.height=high
  const x=c.getContext('2d'),draw=()=>{
    x.clearRect(0,0,w,high);x.textAlign='center';x.textBaseline='middle'
    x.fillStyle=brand.green;x.font='800 '+Math.round(word*.8)+'px DM, Arial';x.fillText(brand.name,w/2,word*.54,w*.9)
    x.fillStyle=brand.ink;x.fillText(brand.name,w/2,word+tag+word*.54,w*.9);x.fillStyle=brand.green
    x.beginPath();x.roundRect(4,word+4,w-8,tag-8,tag*.22);x.fill()
    x.fillStyle=brand.ink;x.font='800 '+Math.round(tag*.6)+'px DM, Arial';x.fillText(brand.name,w/2,word+tag*.54,w*.8)
  }
  draw()
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  // Made before the game's font has come (the hidden mark below): drawn again with it.
  document.fonts?.load('800 80px DM').then(()=>{draw();map.needsUpdate=true},()=>{})
  return new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.55,polygonOffset:true,polygonOffsetUnits:-4})
}
// Plates (bolt-rules.js) in one geometry; v of each part: the wordmark on top of the picture, the sticker below, then the
// wordmark in white for the dark cars.
function plateGeometry(list){
  const parts=[[1-word/high,1],[word/high,1-word/high],[0,word/high]],at=[],uv=[],normal=[]
  for(const [m,u,v,part] of list){
    const n=new T.Vector3(...u).cross(new T.Vector3(...v)).normalize()
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      at.push(...m.map((c,i)=>c+s*u[i]+t*v[i]));normal.push(n.x,n.y,n.z);uv.push((s+1)/2,parts[part][t<0?0:1])
    }
  }
  const geo=new T.BufferGeometry()
  for(const [k,list,size] of [['position',at,3],['normal',normal,3],['uv',uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(list,size))
  return geo
}
export function decalGeometry(dark=false){
  if(!shapes.has(dark))shapes.set(dark,plateGeometry(platesOf(dark)))
  return shapes.get(dark)
}
// B1616: the wordmark on a front door leaf that swings open (acts.js door()), shared like the rest.
export function leafDecal(leaf,d,side,color){
  const dark=isDark(color),key=side*(dark?2:1)
  if(!leaves.has(key))leaves.set(key,plateGeometry([doorDecal(d,side,dark).plate]))
  const m=new T.Mesh(leaves.get(key),look??=picture());m.receiveShadow=true;leaf.add(m);return m
}
// One mark, never seen, for the scene: with it the marks' program is made at the loading screen (unseen.js,
// precompile.js), not when the first such car drives up.
export function hiddenMark(){
  const m=new T.Mesh(decalGeometry(),look??=picture());m.receiveShadow=true;m.visible=false;m.name='B1616 mark';return m
}
// The ride-hailing taxi in its paint (bolt-rules.js fleet), facing -z like every vehicle.
export function hailCar(g,color,wear=0,tyres=0,crush){
  const o=vehicle(g,'Car',color,wear,0,bodyOf(color)||'Touring',crush)
  const m=new T.Mesh(decalGeometry(isDark(color)),look??=picture());m.receiveShadow=true;o.add(m);dentTrim(o)
  return tyres?flats(o,'Car',tyres):o
}
