// B1695: driving past a fixed speed camera (speed-camera-art.js) 20 km/h or more over the limit, in the direction it
// measures: a flash, and a fine by post that the server takes (fines.js). No star. speeding.js calls step() with the limit
// its own sign shows, so the sign and the camera agree. Only near a camera is anything worked out each frame.
import {T} from './art.js'
import {G,p,net,town,outside,testApi} from './game.js'
import {fineFor,snapped,took,words,CAMERA} from './speed-checks-rules.js'
import {HIGH} from './speed-camera-art.js'
import {fines} from './fines.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {over} from './screen.js'

const near=[],taken=new Map(),FLASH=.14
let next=0,seen=false,px=0,pz=0,lamp=null,lit=0,veil=null
export const shots={count:0,last:null}
function look(){
  near.length=0
  for(const t of town.tiles.values())if(t.cams)for(const c of t.cams)if(Math.hypot(c.x-p.x,c.z-p.z)<CAMERA.near)near.push(c)
}
// Every frame of driving a motor vehicle: kmh, and the limit here (null off the road).
export function step(kmh,limit){
  if(lit&&G.elapsed>=lit){lit=0;lamp.visible=false}
  if(G.elapsed>=next){next=G.elapsed+.5;look()}
  const x=px,z=pz,was=seen
  px=p.x;pz=p.z;seen=near.length>0
  if(!was||!seen||Math.hypot(px-x,pz-z)>15||p.chill)return // a warp is no drive past
  const c=snapped(near,x,z,px,pz,taken,G.elapsed),most=limit??(c?.limit||null)
  if(!c||c.thing.was||Math.abs(p.y-c.y)>CAMERA.high||!fineFor(Math.round(kmh)-most)||most==null)return
  took(taken,c.i,G.elapsed)
  shots.count++;shots.last={i:c.i,kmh,limit:most,at:G.elapsed}
  flash(c)
  fines.pay('camera',kmh,most,c.i,r=>{shots.last.took=r.took;toast(words.camera(r.over,r.took))})
}
export function rest(){seen=false;if(lit){lit=0;lamp.visible=false}}
// The lamp under the lens for a moment, and a short pale veil over the picture; not a strong one, for eyes that mind.
function flash(c){
  if(!lamp){lamp=new T.Mesh(new T.PlaneGeometry(1.1,.75),new T.MeshBasicMaterial({color:0xffffff}));lamp.name='speed camera flash';outside.add(lamp)}
  // Towards the player: a box for both ways has a lamp on either side.
  const s=(p.x-c.x)*Math.sin(c.a)+(p.z-c.z)*Math.cos(c.a)<0&&c.both?-1:1
  lamp.position.set(c.x+Math.sin(c.a)*.3*s,c.y+HIGH-.1,c.z+Math.cos(c.a)*.3*s);lamp.rotation.y=c.a+(s<0?Math.PI:0)
  lamp.visible=true;lit=G.elapsed+FLASH
  if(!veil){veil=document.createElement('div');veil.style.cssText='position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:4';over(veil)}
  veil.animate([{opacity:.38},{opacity:0}],{duration:260,easing:'ease-out'})
  sound.tick(true)
}
testApi({speedCameras:{shots,step,near:()=>near.map(c=>({i:c.i,x:c.x,z:c.z,a:c.a,heads:c.heads,both:c.both,reach:c.reach,limit:c.limit})),
  all:()=>[...town.tiles.values()].flatMap(t=>(t.cams||[]).map(c=>({i:c.i,x:c.x,y:c.y,z:c.z,a:c.a,heads:c.heads,both:c.both}))),again(){taken.clear();taken.last=undefined}}})
