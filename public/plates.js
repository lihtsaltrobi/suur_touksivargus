// B2223: the number plates of the cars about the camera (plates-rules.js): one mesh, one small picture of all the letters, one draw. A car's models have
// empty white plates at both ends; within reach the numbers are laid on them, wherever the car goes. Farther off the empty ones look the same.
import {T} from './art.js'
import {lettered} from './paper.js'
import {sendUsed} from './effect-view.js'
import {G,scene,camera,onFrame,onSetup,testApi,inTime,seldom} from './game.js'
import {onGone} from './sport-model.js'
import {nearCars,untilNext,bodyOf,shapeOf,bent,real,there,shown,standsAs,standingShape,standingPlace,nowhere} from './near-cars.js'
import {atlas,band,letters,packed,plateOf,platesIn,size,slots,small,smallReads,smallSize,smallSlots,textOf} from './plates-rules.js'

// Numbers the server gave to cars in the game of plates (plate-hunt.js): {car: number}.
export const given={}
const most=120,lift=.004,fade=[30,38],far=()=>G.bino?150:fade[1]
let mesh=null,canvas=null,code=null
// The letters as they are stamped: upright, even in width, a little narrow.
function paint(c){
  const [w,h]=atlas.cell;c.width=w*atlas.cols;c.height=h*atlas.rows
  const g=c.getContext('2d');g.fillStyle='#f7f8f4';g.fillRect(0,0,c.width,c.height)
  const put=(i,fn)=>{g.save();g.translate(i%atlas.cols*w,Math.floor(i/atlas.cols)*h);g.beginPath();g.rect(0,0,w,h);g.clip();fn();g.restore()}
  g.textAlign='center';g.textBaseline='alphabetic'
  ;[...'0123456789'+letters].forEach((q,i)=>put(i,()=>{
    g.fillStyle='#14161a';g.font='700 84px "Arial Narrow", DM, Arial, sans-serif'
    const m=g.measureText(q),wide=(m.actualBoundingBoxRight||30)+(m.actualBoundingBoxLeft||30),tall=(m.actualBoundingBoxAscent||60)+(m.actualBoundingBoxDescent||0)
    // Every one as high as the next, and as wide, save for the 1, the I and the J.
    const sx=Math.min(1.25,w*(q==='1'?.46:q==='J'?.62:.8)/wide),sy=h*.7/tall
    g.translate(w/2,h*.85);g.scale(sx,sy);g.fillText(q,((m.actualBoundingBoxLeft||0)-(m.actualBoundingBoxRight||0))/2,-(m.actualBoundingBoxDescent||0))
  }))
  put(band,()=>{
    g.fillStyle='#1d4fa3';g.fillRect(0,0,w,h);g.fillStyle='#ffd21f'
    for(let i=0;i<12;i++){const a=i*Math.PI/6;g.beginPath();g.arc(w/2+Math.sin(a)*15,h*.34-Math.cos(a)*15*1.05,2.3,0,7);g.fill()}
    g.fillStyle='#fff';g.font='800 21px DM, Arial';g.fillText('EST',w/2,h*.86,w*.86)
  })
  return c
}
// A plate as strips side by side, each with its place among the seven. B2362: two: where the same strips lie on a motorcycle's plate.
function strips(){
  const at=[],uv=[],normal=[],slot=[],two=[],index=[],[W,H]=smallSize
  for(const [i,[from,to,which]] of slots.entries()){
    const [l,r,low,top]=smallSlots[i];two.push(l-W/2,low-H/2,r-W/2,low-H/2,r-W/2,top-H/2,l-W/2,top-H/2)
    const n=at.length/3,a=from-size[0]/2,b=to-size[0]/2,h=size[1]/2
    at.push(a,-h,0,b,-h,0,b,h,0,a,h,0);uv.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++){normal.push(0,0,1);slot.push(which)}
    index.push(n,n+1,n+2,n,n+2,n+3)
  }
  const geo=new T.BufferGeometry().setIndex(index)
  for(const [k,list,n] of [['position',at,3],['normal',normal,3],['uv',uv,2],['slot',slot,1],['two',two,2]])geo.setAttribute(k,new T.Float32BufferAttribute(list,n))
  return geo
}
onSetup(()=>{
  canvas=paint(document.createElement('canvas'))
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  lettered(()=>{paint(canvas);map.needsUpdate=true})
  const material=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aPlate;attribute float slot;attribute vec2 two;varying float vFade;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nif(aPlate.x>999.5)transformed.xy=two;')
      .replace('#include <uv_vertex>',`#include <uv_vertex>
float plateCell=slot<.5?${band}.:slot>6.5?${band+1}.:slot<3.5?mod(floor(aPlate.x/pow(10.,3.-slot)+.001),10.):mod(floor(aPlate.y/pow(64.,6.-slot)+.0001),64.);
vMapUv=vec2((mod(plateCell,${atlas.cols}.)+.02+uv.x*.96)/${atlas.cols}.,1.-(floor(plateCell/${atlas.cols}.)+.98-uv.y*.96)/${atlas.rows}.);vFade=aPlate.z;`)
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFade;')
      .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vFade;')
  }
  material.customProgramCacheKey=()=>'b2362'
  const geo=strips();code=new T.InstancedBufferAttribute(new Float32Array(most*3),3).setUsage(T.DynamicDrawUsage);geo.setAttribute('aPlate',code)
  mesh=new T.InstancedMesh(geo,material,most);mesh.name='Numbrimärgid';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.userData.byBox=true;mesh.receiveShadow=true;mesh.renderOrder=1;mesh.raycast=()=>{}
  scene.add(mesh)
})
// The places on a body, looked for once; those of a type whose file is let go (B2127) go with it.
const spots=new Map()
onGone(type=>{for(const k of spots.keys())if(k.endsWith(':'+type)||k.endsWith(':'+type+'~'))spots.delete(k)})
const right=new T.Vector3(),up=new T.Vector3(),out=new T.Vector3()
function spotsOf(key,geometry,two=false){
  let had=spots.get(key)
  if(!had){
    const g=geometry();if(!g?.attributes.color)return []
    had=platesIn(g.attributes.position.array,g.attributes.color.array,g.index?.array,two).map(q=>{
      up.set(0,1,q.lean).normalize();out.set(0,-q.lean,1).multiplyScalar(q.way).normalize();right.crossVectors(up,out)
      const [W,H]=two?smallSize:size,tall=q.h*Math.hypot(1,q.lean)/H,s=two?Math.min(1.1,q.w/W,tall):Math.min(1,q.w/(W-.012))
      return {way:q.way,w:(two?smallReads:W)*s,m:new T.Matrix4().makeBasis(right,up,out).scale(new T.Vector3(s,two?s:Math.min(1,tall),1)).setPosition(q.x+out.x*lift,q.y+out.y*lift,q.z+out.z*lift)}
    })
    spots.set(key,had)
  }
  return had
}
const m=new T.Matrix4(),ahead=new T.Vector3()
let eye=null
// What is drawn now, for whoever reads a number (plate-hunt.js): {id, n, l, x, y, z, d, face: how squarely it is seen, w: its width}.
export const inView=[]
let used=0
function put(id,list,world,two,crush){
  const q=plateOf(id,given),[a,b]=packed(q,two),limit=far()
  for(const s of list){
    if(mesh.count>=most||crush?.[s.way<0?0:1]>0)continue
    m.multiplyMatrices(world,s.m);const e=m.elements,dx=eye[12]-e[12],dy=eye[13]-e[13],dz=eye[14]-e[14]
    // From behind, or behind the camera: nobody sees it. B2362: it fades by how far it is itself: a trailer's is twelve metres behind its pin.
    const n=Math.hypot(e[8],e[9],e[10])||1,r=Math.hypot(dx,dy,dz)||1,v=G.bino?1:Math.min(1,(limit-r)/(fade[1]-fade[0])),face=(dx*e[8]+dy*e[9]+dz*e[10])/n/r
    if(r>=limit||face<=.02||dx*ahead.x+dy*ahead.y+dz*ahead.z>1)continue
    const i=mesh.count++;mesh.setMatrixAt(i,m);code.setXYZ(i,a,b,v)
    const o=inView[used++]??={};o.id=id;o.n=q.n;o.l=q.l;o.x=e[12];o.y=e[13];o.z=e[14];o.d=r;o.face=face;o.w=s.w
  }
}
onFrame(585.1,()=>{
  if(!mesh)return
  mesh.count=used=0
  if(nowhere()){mesh.visible=false;inView.length=0;return seldom}
  eye=camera.matrixWorld.elements;camera.getWorldDirection(ahead)
  const list=nearCars(),limit=far(),away=(x,y,z)=>Math.hypot(x-eye[12],y-eye[13],z-eye[14])
  for(const n of list){
    if(n.q){
      const {q}=n,d=away(q.x,q.y,q.z);if(d>=limit+5)continue
      const as=standsAs(q);if(!as)continue
      const on=spotsOf((as==='whole'?'w:':'p:')+q.type+there(q.type),()=>standingShape(q,as));if(on.length)put(q.id,on,standingPlace(q),false)
      continue
    }
    const {car}=n,o=car?car.actor:n.o,type=(car||n).type,two=small.has(type),d=away(o.position.x,o.position.y,o.position.z)
    if(d>=limit+(n.long||5)||(car?car.stolen||car.off||car.on===false:n.wear>=3)||!shown(o))continue
    const body=bodyOf(o);if(!body||n.long&&!shown(body))continue // from inside a bus its body is not drawn
    const geo=shapeOf(body),on=spotsOf('d:'+(geo.userData.key||geo.uuid)+':'+type+real(geo),()=>geo,two);if(!on.length)continue
    body.updateWorldMatrix(true,false);put(car?car.id:n.id,on,body.matrixWorld,two,bent(body))
  }
  inView.length=used
  mesh.visible=mesh.count>0
  if(!list.length)return inTime(untilNext())
  if(mesh.count)sendUsed(mesh.count,mesh.instanceMatrix,code)
})
testApi({plates:{list:()=>inView.map(q=>({...q,text:textOf(q)})),atlas:()=>canvas?.toDataURL(),spots,of:id=>textOf(plateOf(id))}})
