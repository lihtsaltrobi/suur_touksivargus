// B2004: draws the famous big buildings of Tallinn: one mesh with one material a building, one draw call, all from one
// atlas made here once. Where the walls and roofs stand is measured (landmark-models-rules.js, the Land Board's 3D
// buildings); what they are made of and where the windows, doors and names are is dressed on by hand (landmark-mesh-rules.js).
// Lennusadam's shells are worked out as curves. Snow, wet and wear come from the shaders every house has. After dark
// some of the windows are lit boxes, which go with the tile's own batch. Far off: tools/skyline-landmarks.mjs.
import {late} from './build-steps.js'
import {T,group,sign,lit} from './art.js'
import {snowy,cover} from './winter.js'
import {wetted} from './wet.js'
import {varied} from './material-variety.js'
import {ROOM,LAMP,SIGN} from './lit-rules.js'
import {snap} from './landmark-rules.js'
import {hangar} from './landmark-models-rules.js'
import {W,H,BAND,landmarkMesh,wallsOf,doorsOf,signsOf,floorOf} from './landmark-mesh-rules.js'
import {landmark as meshWork} from './tile-pool.js'

const DATUM=14.8
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
let material=null
// B1982: in steps: all at once it held one picture up for 40 ms on a console.
function* atlas(){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const g=canvas.getContext('2d'),rnd=seeded(2004),rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const grey=(v,a=1)=>`rgba(${v|0},${v|0},${v|0},${a})`
  const speckle=(y,h,n,a=.07)=>{for(let i=0;i<n;i++)rect(rnd()*W,y+rnd()*h,1+rnd()*2,1+rnd()*2,rnd()<.5?`rgba(30,30,28,${a})`:`rgba(255,255,255,${a})`)}
  const streaks=(y,h,n)=>{for(let i=0;i<n;i++){const x=rnd()*W,l=h*(.2+rnd()*.8),s=g.createLinearGradient(0,y,0,y+l);s.addColorStop(0,'rgba(50,50,46,.13)');s.addColorStop(1,'rgba(50,50,46,0)');rect(x,y,2+rnd()*10,l,s)}}
  // Glass that mirrors the sky at the top and the street below, each pane a little its own.
  const pane=(x,y,w,h,k=1)=>{const v=rnd()*16-8,s=g.createLinearGradient(0,y,0,y+h);s.addColorStop(0,`rgb(${(150+v)*k|0},${(172+v)*k|0},${(186+v)*k|0})`);s.addColorStop(.5,`rgb(${(88+v)*k|0},${(108+v)*k|0},${(122+v)*k|0})`);s.addColorStop(1,`rgb(${(54+v)*k|0},${(66+v)*k|0},${(76+v)*k|0})`);rect(x,y,w,h,s)}
  const base=(name,v)=>{const [y,h]=BAND[name];rect(0,y,W,h,grey(v));return [y,h]}
  if(late())yield
  {const [y,h]=base('plain',238);speckle(y,h,260,.05)}
  if(late())yield
  {const [y,h]=base('lime',150);for(let j=0;j<4;j++){let x=-rnd()*60;while(x<W){const w=60+rnd()*90,v=212+rnd()*34;rect(x+1,y+j*h/4+1,w-2,h/4-2,`rgb(${v|0},${v-3|0},${v-9|0})`);x+=w}}speckle(y,h,1500,.08)}
  // A tall window of 1913: a stone surround with a keystone, a cross of glazing bars, a sill.
  if(late())yield
  {const [y,h]=base('tall',238);speckle(y,h,700,.05);for(let k=0;k<4;k++){const x=k*256+70,w=116,t=y+h*.22,b=h*.64
    rect(x-13,t-14,w+26,b+26,grey(252));rect(x+w/2-10,t-26,20,30,grey(255));rect(x-18,t+b+6,w+36,9,grey(214));pane(x,t,w,b)
    for(const u of [0,w/2-2.5,w-5])rect(x+u,t,5,b,grey(232));for(const q of [0,b*.3,b*.65,b-5])rect(x,t+q,w,5,grey(232))}}
  if(late())yield
  {const [y,h]=base('small',238);speckle(y,h,500,.05);for(let k=0;k<4;k++){const x=k*256+83,w=90,t=y+h*.25,b=h*.48;rect(x-8,t-8,w+16,b+16,grey(250));pane(x,t,w,b);rect(x+w/2-2,t,4,b,grey(226));rect(x,t+b*.32,w,4,grey(226));rect(x-11,t+b+6,w+22,7,grey(206))}}
  if(late())yield
  {const [y,h]=base('ribbon',236);speckle(y,h,400,.05);for(let k=0;k<4;k++){for(let i=0;i<2;i++)pane(k*256+3+i*128,y+h*.25,122,h*.45);rect(k*256,y,2,h,grey(196))}rect(0,y+h*.25-4,W,4,grey(120));rect(0,y+h*.7,W,4,grey(120))}
  if(late())yield
  {const [y,h]=base('curtain',128);const w=W/10;for(let k=0;k<10;k++){pane(k*w+3,y+h*.3,w-6,h*.62);rect(k*w+3,y+3,w-6,h*.27,`rgb(${104+rnd()*16|0},${124+rnd()*16|0},${134+rnd()*16|0})`);rect(k*w-2,y,4,h,grey(168));rect(k*w+3,y+h*.62,w-6,3,grey(112))}rect(0,y+h*.92,W,h*.08,grey(150));rect(0,y+h*.29,W,3,grey(168))}
  // Hotel Viru: a grid of light concrete, a pair of windows and a brown panel under them in every square.
  if(late())yield
  {const [y,h]=base('hotel',232);const w=W/5;for(let k=0;k<5;k++){rect(k*w+12,y+20,w-24,h-30,'#8d8279');pane(k*w+16,y+h*.2,w-32,h*.5,.9);rect(k*w+w/2-3,y+h*.2,6,h*.5,grey(214));rect(k*w+12,y+h*.7,w-24,5,grey(206))}speckle(y,h,500,.06);streaks(y,h,24)}
  if(late())yield
  {const [y,h]=base('copper',226);for(let k=0;k<32;k++){rect(k*32,y,32,h,grey(214+rnd()*30));rect(k*32,y,2.5,h,grey(150));rect(k*32+2.5,y,2,h,grey(250))}rect(0,y,W,2,grey(170));streaks(y,h,60);speckle(y,h,900,.07)}
  if(late())yield
  {const [y,h]=base('panel',234);for(let k=0;k<8;k++)for(let j=0;j<2;j++){rect(k*128,y+j*h/2,128,h/2,grey(228+rnd()*14));rect(k*128,y+j*h/2,2,h/2,grey(170));rect(k*128,y+j*h/2,128,2,grey(178))}speckle(y,h,300,.04)}
  if(late())yield
  {const [y,h]=base('concrete',200);for(let j=0;j<16;j++)rect(0,y+j*8,W,8,grey(192+rnd()*26));for(let k=0;k<9;k++){const x=rnd()*W,r=30+rnd()*60,s=g.createRadialGradient(x,y+h/2,0,x,y+h/2,r);s.addColorStop(0,'rgba(80,78,70,.17)');s.addColorStop(1,'rgba(80,78,70,0)');rect(x-r,y,2*r,h,s)}streaks(y,h,60);speckle(y,h,2200,.09)}
  // Roofs are read along one line only: standing seams, and rolls of felt.
  if(late())yield
  {const [y,h]=base('seam',224);for(let k=0;k<32;k++){rect(k*32,y,32,h,grey(218+rnd()*18));rect(k*32,y,3,h,grey(158));rect(k*32+3,y,2,h,grey(248))}}
  if(late())yield
  {const [y,h]=base('felt',226);for(let k=0;k<16;k++){rect(k*64,y,64,h,grey(216+rnd()*22));rect(k*64,y,2,h,grey(186))}}
  if(late())yield
  {const [y,h]=base('shop',216);for(let k=0;k<4;k++){const x=k*256;for(let i=0;i<2;i++)pane(x+8+i*122,y+h*.26,118,h*.68);rect(x,y,8,h,grey(150));rect(x,y+h*.24,256,5,grey(120));rect(x,y+h*.94,256,h*.06,grey(110));rect(x+8,y+6,240,h*.16,grey(196))}}
  // The hangars' windows: steel bars, many small panes, some of them renewed.
  if(late())yield
  {const [y,h]=base('hangar',120);for(let k=0;k<4;k++)for(let i=0;i<6;i++)for(let j=0;j<5;j++)pane(k*256+14+i*39,y+10+j*(h-20)/5,35,(h-20)/5-4,.8+rnd()*.5);for(let k=0;k<4;k++)rect(k*256,y,12,h,grey(196))}
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=8
  return map
}
// Made the way Linnahall's is, so the graphics card has its program already. (A node test has no canvas.)
function* painting(){
  if(material)return
  const map=typeof document==='undefined'?null:yield* atlas()
  material??=varied(wetted(snowy(new T.MeshStandardMaterial({map,vertexColors:true,roughness:.94}),'roof'),'building'),'building')
}

// By the tile that holds its middle (landmark.js).
// B1982: a tile worker makes its mesh (landmark-mesh-rules.js), some 60 ms of the page's on a console; without one the page does, in
// steps. Nothing of it hangs anywhere until it has come: a tile given up meanwhile leaves only an answer nobody reads.
export function* landmarkModel(t,e){
  if(!e.shape&&e.model!=='lennusadam')return
  const at0=e.model==='lennusadam'?hangar.at:e.shape.at,base=e.model==='lennusadam'?hangar.base:e.shape.base,fl=floorOf(e),y0=t.grid?base-DATUM:-fl
  const doors=[]
  for(const d of doorsOf(e)){
    if(late())yield
    const s=snap(e.outline,d.at);if(!s||s.e>8)continue
    doors.push([s,d,t.grid?d.foot??Math.max(0,Math.min(22,t.height(s.x+s.nx,s.z+s.nz)-y0)):fl])
  }
  const job={e:{model:e.model,outline:e.outline},raw:e.shape,at0,snow:cover.snow.value,doors},work=yield* meshWork(job)
  yield* painting()
  while(!work.done&&performance.now()<work.late)yield 'wait'
  const made=work.data||(yield* landmarkMesh(job)),g=group(t.g,at0[0],y0,at0[1]);g.name=e.name
  for(const [s,d,foot] of doors){
    if(late())yield
    const a=Math.atan2(s.nx,s.nz),w=d.w+2.4
    if(d.canopy)(t.covers??=[]).push({x:s.x+s.nx*d.canopy/2,z:s.z+s.nz*d.canopy/2,w,d:d.canopy,h:y0+foot+d.h+.58,a,c:Math.cos(a),s:Math.sin(a)})
    lit(g,0xfff0d0,LAMP,s.x+s.nx*(d.canopy?d.canopy/2:.35)-at0[0],foot+d.h+(d.canopy?.26:.05),s.z+s.nz*(d.canopy?d.canopy/2:.35)-at0[1],d.w*.8,.06,.3).rotation.y=a
  }
  yield
  const geo=new T.BufferGeometry(),{lists,ball}=made
  for(const [name,size] of [['position',3],['normal',3],['uv',2],['color',3]])geo.setAttribute(name,new T.BufferAttribute(lists[name],size))
  geo.boundingSphere=new T.Sphere(new T.Vector3(ball[0],ball[1],ball[2]),ball[3])
  const o=new T.Mesh(geo,material);o.name=e.name;o.userData.tileGeometry=true;o.castShadow=o.receiveShadow=true;g.add(o)
  yield
  for(const [x,y,z,w,h,a] of made.lights){if(late())yield;lit(g,0x5d7180,ROOM,x,y,z,w,h,.05).rotation.y=a}
  for(const s of signsOf(e)){
    if(late())yield
    const q=snap(e.outline,s.at);if(!q)continue
    const a=Math.atan2(q.nx,q.nz),w=Math.min(s.w||s.size*.78*s.text.length+1.6,q.len-.5),y=(s.top?s.y??11.6:s.y)+fl,x=q.x-at0[0],z=q.z-at0[1]
    if(s.top)for(const u of [-w/3,0,w/3])lit(g,0x50585e,SIGN,x+q.tx*u,y-1.6,z+q.tz*u,.2,1.6,.2)
    sign(g,s.text,x+q.nx*.32,y,z+q.nz*.32,w,s.size,s.bg,s.fg).rotation.y=a
  }
  yield
  const {solids,lids}=wallsOf(e,e.shape,y0,at0);t.solids.push(...solids);(t.lids??=[]).push(...lids)
  if(late())yield
}
