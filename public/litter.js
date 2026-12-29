// B1267: fallen leaves on the ground (leaves-rules.js underTrees, alongKerbs): under the trees, in the gutters and along
// the pavement's edge, from the tile's own data, so every player sees the same. One mesh and one draw call a tile, flat
// leaves on the leaf atlas painted here (leaves.js draws the falling ones on it too). Lit (Lambert) like the ground they
// lie on, darker while the streets are wet (wet.js), faded out from LITTER.fade.near to .far metres from the camera;
// further away a tile's litter is not drawn at all. Each tile also keeps how many lie in each 4 m cell, so a car or a
// runner going through kicks some of them up (leaves.js).
import {T} from './art.js'
import {onFrame,camera} from './game.js'
import {kerbs} from './streets.js'
import {distance} from './shapes.js'
import {waysBy} from './squares-rules.js'
import {decal} from './road-layers.js'
import {wet} from './wet.js'
import {now} from './season.js'
import {hanger} from './hung.js'
import {late} from './build-steps.js'
import {underTrees,alongKerbs,litterShare,wetDark,cellOf,LITTER,sheds} from './leaves-rules.js'

// --- the atlas: four leaf shapes in a 2 × 2 grid, white with grey veins, the tip up. Tinted by vertex or instance colour.
const SHAPES=[
  // 0 a birch's: an oval with a point, finely toothed
  c=>{c.moveTo(0,-26);c.bezierCurveTo(17,-18,15,8,0,27);c.bezierCurveTo(-15,8,-17,-18,0,-26)},
  // 1 a maple's: five pointed lobes
  c=>{const p=[[0,28],[5,14],[16,20],[13,7],[27,6],[19,-3],[22,-12],[9,-9],[4,-20],[0,-17],[-4,-20],[-9,-9],[-22,-12],[-19,-3],[-27,6],[-13,7],[-16,20],[-5,14]]
    c.moveTo(...p[0]);for(const q of p.slice(1))c.lineTo(...q);c.closePath()},
  // 2 an oak's: long, with rounded lobes down both sides
  c=>{c.moveTo(0,28);for(const s of [1,-1]){c.moveTo(0,28);for(let i=0;i<4;i++){const y0=22-i*12,y1=y0-12;c.quadraticCurveTo(s*(17-i*1.5),y0-2,s*(9-i),y0-6);c.quadraticCurveTo(s*(18-i*2),y1+3,0+s*(i===3?0:5-i),y1)}}},
  // 3 a linden's: a heart with a drawn-out tip
  c=>{c.moveTo(0,28);c.bezierCurveTo(8,14,25,6,22,-10);c.bezierCurveTo(19,-24,4,-24,0,-15);c.bezierCurveTo(-4,-24,-19,-24,-22,-10);c.bezierCurveTo(-25,6,-8,14,0,28)}
]
let atlas=null
export function leafAtlas(){
  if(atlas)return atlas
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const c=canvas.getContext('2d')
  SHAPES.forEach((draw,i)=>{
    c.save();c.translate(32+64*(i%2),32+64*Math.floor(i/2));c.scale(1,-1) // the tip up, as the texture shows it
    c.beginPath();draw(c);c.fillStyle='#f4f4f4';c.fill();c.lineWidth=1.2;c.strokeStyle='#c8c8c8';c.stroke()
    // The midrib and stalk, and the side veins.
    c.strokeStyle='#a9a9a9';c.lineWidth=1.4;c.beginPath();c.moveTo(0,-30);c.lineTo(0,24);c.stroke()
    c.lineWidth=.9;c.beginPath()
    for(let y=-12;y<20;y+=7)for(const s of [1,-1]){c.moveTo(0,y);c.lineTo(s*(i===1?14:10),y+(i===1?4:7))}
    c.stroke();c.restore()
  })
  atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4
  return atlas
}
// The atlas cell of a shape: [u0, v0] of its quarter.
export const cellUv=k=>[(k%2)*.5,(1-Math.floor(k/2))*.5]
// The darkening of a wet leaf in GLSL, as wetDark() has it.
export const wetGlsl=`diffuseColor.rgb*=1.-${(1-wetDark(1)).toFixed(3)}*clamp(uWet.x,0.,1.);`

let material=null
function paint(){
  if(material)return material
  material=new T.MeshLambertMaterial({map:leafAtlas(),vertexColors:true,alphaTest:.35,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:decal})
  const {near,far}=LITTER.fade
  material.onBeforeCompile=s=>{
    s.uniforms.uWet=wet.state
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vLitterFade;')
      .replace('#include <project_vertex>',`#include <project_vertex>
      vLitterFade=clamp((${far.toFixed(1)}-distance((modelMatrix*vec4(transformed,1.)).xyz,cameraPosition))/${(far-near).toFixed(1)},0.,1.);`)
    // Faded by leaving out a growing share of the leaves' pixels, so they need no sorting.
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec2 uWet;varying float vLitterFade;')
      .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
      if(vLitterFade<fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;
      ${wetGlsl}`)
  }
  material.customProgramCacheKey=()=>'b1267litter'
  return material
}

// The loaded tiles' litter, hidden while the camera is further than LITTER.fade.far from all of it.
const shown=new Set(),box=new T.Box3(),here=new T.Vector3()
let enabled=true
export function showLitter(on=true){enabled=!!on;for(const m of shown)m.visible=enabled}
export const litterMeshes=()=>[...shown]
onFrame(510,()=>{
  if(!camera||!shown.size)return
  camera.getWorldPosition(here)
  for(const m of shown){
    if(!m.parent?.parent){shown.delete(m);continue}
    box.copy(m.geometry.boundingBox).translate(m.position)
    m.visible=enabled&&box.distanceToPoint(here)<LITTER.fade.far
  }
},{turn:true})

const hang=hanger('litter',(t,geo)=>{
  const m=new T.Mesh(geo,paint())
  m.name='Langenud lehed';m.position.set(t.x,0,t.z);m.userData.tileGeometry=true
  m.receiveShadow=true;m.castShadow=false;m.renderOrder=1
  t.g.add(m);shown.add(m);m.visible=enabled;return m
},function*(){paint();yield})
// A tile's litter, built with the rest of its street furniture (road-art.js); t.leafCells counts it by cell.
// One leaf, the i-th, into the lists of its tile (at X, Z), y high. B1982: of the module, for a function made anew for each tile
// starts as code not yet compiled, with an object for every fraction.
const c=new T.Color()
function lay(s,i,y,X,Z,pos,nor,uv,col,index){
  const ca=Math.cos(s.a)*s.size/2,sa=Math.sin(s.a)*s.size/2,at=cellUv(s.cell)
  c.setHex(s.colour).multiplyScalar(s.bright)
  for(let j=0;j<4;j++){
    const u=j&1?1:-1,v=j&2?1:-1,p=i*12+j*3,q=i*16+j*4,w=i*8+j*2
    pos[p]=s.x-X+u*ca-v*sa;pos[p+1]=y;pos[p+2]=s.z-Z+u*sa+v*ca;nor[q+1]=127
    col[q]=Math.min(255,Math.round(c.r*255));col[q+1]=Math.min(255,Math.round(c.g*255));col[q+2]=Math.min(255,Math.round(c.b*255));col[q+3]=255
    uv[w]=j&1?at[0]+.5:at[0];uv[w+1]=j&2?at[1]+.5:at[1]
  }
  const m=i*4,k=i*6;index[k]=m;index[k+1]=m+2;index[k+2]=m+1;index[k+3]=m+1;index[k+4]=m+2;index[k+5]=m+3
}
export function* litter(t){
  const season=now.season
  if(!litterShare[season]||!t.g)return
  const own=(x,z)=>Math.max(Math.abs(x-t.x),Math.abs(z-t.z))<150
  const trees=(t.g.userData.trunks||[]).filter(q=>own(q[0],q[1]))
  // The trees within 14 m of a point of the kerb, from a grid of 14 m squares.
  const grid=new Map(),key=(i,j)=>i*1e6+j
  for(const q of trees){if(!sheds(q[3]))continue;const k=key(Math.floor(q[0]/14),Math.floor(q[1]/14));(grid.get(k)||grid.set(k,[]).get(k)).push(q)}
  // B1982: those of a square and the eight round it in one list, made when it is first asked for.
  const about=new Map(),around=(i,j)=>{const l=[];for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){const q=grid.get(key(a,b));if(q)l.push(...q)}return l}
  const near=(x,z)=>{
    const i=Math.floor(x/14),j=Math.floor(z/14),k=key(i,j);let l=about.get(k),n=0
    if(!l)about.set(k,l=around(i,j))
    for(let k=0;k<l.length;k++){const dx=l[k][0]-x,dz=l[k][1]-z;if(dx*dx+dz*dz<196)n++}
    return n
  }
  const carriageways=(t.ways||[]).filter(w=>w.width>=3&&!w.bridge&&w.line?.length>1),k=kerbs(t)
  // Not in the middle of a crossing street, where traffic sweeps it away.
  const clear=(x,z,own)=>!waysBy(carriageways,x,z).some(v=>v!==own&&distance(v.line,x,z,v.width/2)<v.width/2-.6)
  const spots=[]
  // B1837: a piece of the street at a time, a whole long one took up to 7 ms.
  for(const w of carriageways){
    const wide=k.width(w)||0,how={walk:()=>wide,near,ok:(x,z)=>own(x,z)&&clear(x,z,w)}
    for(let i=1;i<w.line.length;i++){
      if(late())yield
      for(const s of alongKerbs([{width:w.width,line:[w.line[i-1],w.line[i]]}],season,{...how,most:LITTER.most-spots.length}))spots.push(s)
    }
  }
  yield
  for(const s of underTrees(trees,season,own,LITTER.most-spots.length))spots.push(s)
  yield
  if(!spots.length)return
  const n=spots.length,pos=new Float32Array(n*12),nor=new Int8Array(n*16),uv=new Float32Array(n*8),col=new Uint8Array(n*16),index=new (n*4>65535?Uint32Array:Uint16Array)(n*6)
  const cells=new Map()
  for(let i=0;i<n;i++){const s=spots[i];lay(s,i,t.height(s.x,s.z)+LITTER.lift,t.x,t.z,pos,nor,uv,col,index);const ck=cellOf(s.x,s.z);cells.set(ck,(cells.get(ck)||0)+1);if(i%16===15&&late())yield}
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  // Bytes in fours, never in threes: WebGPU has no such vertex format (B1673), nor has Direct3D, where a driver may turn
  // the whole buffer into another one at every draw (B1837: 7 ms of a frame's GPU time under Mesa's D3D12).
  for(const [k,a] of [['normal',nor],['color',col]])geo.setAttribute(k,new T.BufferAttribute(a,4,true))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setIndex(new T.BufferAttribute(index,1))
  geo.computeBoundingSphere();geo.computeBoundingBox()
  yield* hang(t,geo)
  t.leafCells=cells;t.litter=n
}
