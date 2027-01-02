// B2411: a picture of a known place (sight-rules.js). When the phone's camera takes one (snaps.js), the places that are really in it are told to the
// server, which pays once for each; the picture itself stays in this browser. The first time one comes to a place its name is said, as a town's is
// (hud.js announce). The book is sight-book.js, the marks on the map sight-mark.js. docs/sights.md.
import * as R from './sight-rules.js'
import {G,p,w,net,ui,town,camera,floor,phoneApp,onSetup,onFrame,testApi,seldom,inTime} from './game.js'
import {T} from './art.js'
import {toast,announce,naming} from './hud.js'
import {ping} from './sound.js'
import {onSnap} from './snaps.js'
import {own as ownBadge} from './explorer.js'
import {views as natureViews} from './nature-book.js'
import {books} from './nature-rules.js'

const has=new Set(),rare=new Set(),drawing=new Set() // ids had; 'id:kind' of the rare ones; who draws again when something is new
let known=false,worn=''
export const state=()=>({known,has,rare,worn,n:has.size,of:R.total})
export const onSight=fn=>{drawing.add(fn)}
const redraw=()=>{for(const fn of drawing)fn()}
export const ask=()=>net.send?.({nature:{o:'sights'}})
export const wear=county=>net.send({nature:{o:'wear',county}})
export function lead(s){w.trip?.load();w.trip?.choose({kind:'sight',name:s.name,x:s.x,z:s.z});toast(s.name+' on kaardil')}

// ---- The own pictures: small ones in this browser's own database, the oldest dropped past KEPT.
const KEPT=120,W=320,H=240,BASE='vaated',memory=new Map()
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open(BASE,1);r.onupgradeneeded=()=>r.result.createObjectStore('pildid');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
let loaded=null
// All of them, once: {url, at} by the place's id.
export const pictures=()=>loaded||=(async()=>{
  try{
    const db=await open();await new Promise((ok,no)=>{const r=db.transaction('pildid').objectStore('pildid').openCursor();r.onsuccess=()=>{const c=r.result;if(!c)return ok();if(!memory.has(c.key))memory.set(c.key,c.value);c.continue()};r.onerror=()=>no(r.error)});db.close()
  }catch{} // no room or a private window: they last as long as the page
  return memory
})()
export const pictureOf=id=>has.has(id)?memory.get(id)?.url:undefined
async function keep(id,url){
  await pictures();memory.set(id,{url,at:Date.now()})
  const old=[...memory].sort((a,b)=>b[1].at-a[1].at).slice(KEPT).map(([k])=>k);for(const k of old)memory.delete(k)
  redraw()
  try{const db=await open(),s=db.transaction('pildid','readwrite').objectStore('pildid');s.put(memory.get(id),id);for(const k of old)s.delete(k);s.transaction.oncomplete=()=>db.close()}catch{}
}
// The part of the whole picture with the place in its middle: x,y from 0 to 1, high: how much of the height the place takes.
function crop({shot,x,y,high},done){
  const img=new Image();img.onload=()=>{
    const h=Math.min(img.height,img.width*H/W,img.height*Math.max(.5,high*1.35)),q=h*W/H,a=Math.max(0,Math.min(img.width-q,x*img.width-q/2)),b=Math.max(0,Math.min(img.height-h,y*img.height-h/2))
    const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(img,a,b,q,h,0,0,W,H);done(c.toDataURL('image/jpeg',.72))
  };img.src=shot
}

// ---- The shutter.
const look=new T.Vector3(),mid=new T.Vector3()
export function eye(){camera.getWorldDirection(look);const c=camera.position;return {x:c.x,y:c.y,z:c.z,fx:look.x,fy:look.y,fz:look.z,fov:camera.fov,aspect:camera.aspect}}
const ground=(x,z)=>town.height(x,z)
// What the picture of this moment has: [[place, why not]…], the nearest first; null is in it.
export const judged=(cam=eye())=>p.room!=='city'||w.game?[]:R.around(p.x,p.z,R.sights,1.5).map(s=>[s,R.missed(s,cam,floor(s.x,s.z)||0,G.walls,ground)])
// Whether it was what one aimed at: near the middle of the picture, so that nobody hears of a tower behind the cat.
const meant=s=>{mid.set(s.x,(floor(s.x,s.z)||0)+(s.h+(s.low||0))/2,s.z).project(camera);return Math.abs(mid.x)<.5&&Math.abs(mid.y)<.5}
let turn=0
const waiting=new Map() // id: what to cut its picture from, until the server has said yes
onSnap.add(shot=>{
  if(!shot)return
  const all=judged(),got=all.filter(([,no])=>!no).slice(0,4)
  if(!got.length){const miss=all.find(([s,no])=>no!=='out'&&!has.has(s.id)&&meant(s));return miss&&miss[0].name+': '+R.why[miss[1]].toLowerCase()+'.'}
  waiting.clear()
  // One's picture of a place is replaced only by one that was aimed at it, not by its being somewhere behind another.
  const keeps=s=>!has.has(s.id)||!memory.has(s.id)||meant(s)
  for(const [s] of got)if(keeps(s)){
    const y=(floor(s.x,s.z)||0)+(s.h+(s.low||0))/2;mid.set(s.x,y,s.z);const d=mid.distanceTo(camera.position);mid.project(camera)
    waiting.set(s.id,{shot,x:mid.x*.5+.5,y:.5-mid.y*.5,high:Math.min(1,R.sizeOf(s)/(2*d*Math.tan(camera.fov*Math.PI/360)))})
  }
  // Just after a jump (a taxi, a hospital) the server holds one's position for a moment and does not answer (leap.mjs): once more then.
  const send=()=>net.send({nature:{o:'snap',ids:got.map(([s])=>s.id)}}),mine=++turn;send();setTimeout(()=>{if(waiting.size&&mine===turn)send()},3000)
  return got.map(([s])=>s.name).join(', ')+(got.every(([s])=>has.has(s.id))&&got.some(([s])=>keeps(s))?' · uus pilt kogusse':'')
})
function hear(m){
  if(m.sights){
    known=true;has.clear();rare.clear();for(const id of m.sights.have||[])has.add(id);for(const k of m.sights.rare||[])rare.add(k)
    worn=w.sightTitle=m.sights.worn||'';ownBadge()
  }
  if(m.snap){
    const {got,step,counties,n}=m.snap
    for(const [id,o] of waiting)crop(o,url=>keep(id,url))
    waiting.clear()
    if(got.length){
      ping();const pay=got.reduce((a,g)=>a+g.pay,0),names=got.map(g=>R.sightOf(g.id).name+(g.rare?' '+R.rare[g.rare]:'')).join(', ')
      toast(names+(pay?' · +€'+pay:'')+(got.some(g=>g.first)?' · '+n+'/'+R.total:''))
    }
    if(step)toast(step.n+' paika pildil! Auhind +€'+step.pay)
    for(const c of counties)toast((c==='Tallinn'?'Terve Tallinn':'Kogu '+c)+' on pildil! Tiitel „Piltnik · '+c+'“ ootab pildikogus')
  }
  if(m.sights||m.snap)redraw()
}

// ---- The name of a place on first coming to it, a second or two after one has come.
const SEEN='vaadeldud',NEAR=45
let met=new Set(),at=0,here=null
try{met=new Set(JSON.parse(localStorage.getItem(SEEN))||[])}catch{}
onFrame(493.83,()=>{
  if(G.elapsed<at)return inTime(at-G.elapsed)
  at=G.elapsed+1
  // Asked until it is told, after the books, so that they do not crowd each other out (server/msg/nature.mjs).
  if(!known&&net.online&&Object.keys(books).every(b=>natureViews.has(b)))ask()
  if(p.room!=='city'||w.game||ui.still)return here=null
  const s=R.sights.find(s=>!met.has(s.id)&&Math.abs(s.x-p.x)<s.r+NEAR&&Math.abs(s.z-p.z)<s.r+NEAR&&Math.hypot(s.x-p.x,s.z-p.z)<s.r+NEAR)
  if(!s||s!==here)return here=s||null
  if(naming())return
  met.add(s.id);here=null
  try{localStorage.setItem(SEEN,JSON.stringify([...met]))}catch{}
  announce({title:s.name,plain:true})
})
onSetup(()=>{
  const was=net.onNature;net.onNature=m=>{was?.(m);hear(m)}
  w.photos={has:id=>has.has(id)}
  pictures()
})
testApi({sights:{state,judged:()=>judged().map(([s,no])=>[s.id,no]),eye,ask,wear,pictures,list:R.sights,met}})
