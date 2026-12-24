// B1798: what a player's own Vilks clip is made of. Eight times a second the last seven seconds of what they did go into a
// ring of whole numbers of a fixed size (vilks-rules.js cols: where they are, how they stand, what they ride), over the
// oldest: no picture, no sound, nothing of anybody else, and it leaves the page only when they post it. After a trick, a
// crash, a chase shaken off or a robbery the ring is copied once and offered: "Postita klipp" in the app.
import {R,cols,wide,col,bound,scale,kinds} from './vilks-rules.js'
import {names as poseNames} from './vilks-poses.js'
import {crimes} from './chase.js'
import {skiing} from './ski.js'
import {onHorse} from './riding-rules.js'
import {toast} from './hud.js'
import {G,onSetup,onFrame,testApi,p,w,phoneApp,copter,floor} from './game.js'

const ring=new Int32Array(R.most*wide),rides=Array(R.most).fill(''),paints=new Int32Array(R.most),hip=.91
let fell=false,head=0,kept=0,due=0,air=0,chased=0,caught=-1e9,pending=null,told=-1e9
export const tape={draft:null,held:false,offered:0} // held: the app shows the draft, no other takes its place
export const listeners=[] // fn(draft): vilks.js shows it
// Numbers by their column, held within what the server takes. Angles come back into one turn.
function set(o,i,v){
  if(!Number.isFinite(v))v=0
  if(bound[i]===640)v=Math.atan2(Math.sin(v),Math.cos(v))
  const n=Math.round(v*scale[i]);ring[o+i]=n>bound[i]?bound[i]:n<-bound[i]?-bound[i]:n
}
const from={x:0,y:0,z:0}
const pose0=col[poseNames[0]]
function write(me){
  const o=head*wide,{position:at,rotation:r}=me,b=me.body,j=b?.userData.joints
  if(!kept){from.x=at.x;from.y=at.y;from.z=at.z}
  ring[o]=Math.round((at.x-from.x)*100);ring[o+1]=Math.round((at.y-from.y)*100);ring[o+2]=Math.round((at.z-from.z)*100)
  set(o,3,r.y);set(o,4,r.x);set(o,5,r.z);set(o,6,me.bike?me.bike.rotation.z:0)
  ring[o+col.g]=Math.round((floor(at.x,at.z,at.y+.3)-from.y)*100)
  if(j){
    set(o,col.px,b.position.x);set(o,col.py,b.position.y+j.legs[0].position.y-hip);set(o,col.pz,b.position.z)
    set(o,col.prx,b.rotation.x);set(o,col.pry,b.rotation.y);set(o,col.prz,b.rotation.z)
    const {body,head:h,arms,forearms:f,legs:l,shins:s}=j,q=o+pose0
    angle(q,0,body.rotation.x);angle(q,1,body.rotation.y);angle(q,2,body.rotation.z);ring[q+3]=0
    angle(q,4,h?h.rotation.x:0);angle(q,5,h?h.rotation.y:0)
    angle(q,6,arms[0].rotation.x);angle(q,7,-arms[0].rotation.z);angle(q,8,arms[1].rotation.x);angle(q,9,arms[1].rotation.z)
    angle(q,10,f[0].rotation.x);angle(q,11,f[1].rotation.x);angle(q,12,-f[0].rotation.z);angle(q,13,f[1].rotation.z)
    angle(q,14,l[0].rotation.x);angle(q,15,l[1].rotation.x);angle(q,16,s[0].rotation.x);angle(q,17,s[1].rotation.x)
    angle(q,18,-l[0].rotation.z);angle(q,19,l[1].rotation.z)
  }else for(let i=col.px;i<col.on;i++)ring[o+i]=0
  ring[o+col.on]=p.ride?1:0;rides[head]=p.ride||'';paints[head]=Number.isInteger(p.color)?p.color:-1
  head=(head+1)%R.most;if(kept<R.most)kept++
}
function angle(q,i,v){const n=Math.round(Math.atan2(Math.sin(v),Math.cos(v))*100);ring[q+i]=Number.isFinite(n)?n:0}
const aloft=()=>!!(G.heli||G.boat||G.cabin||G.passenger||G.rescue||copter.flying||p.seat||p.bus||p.bench||p.hang||p.climb||p.swimming||p.glide!=null)
export function clear(){kept=0;head=0;air=0;pending=null}
// Something worth showing happened now. A crash just after a trick is a crash.
export function mark(kind){
  if(!kinds[kind]||!kept||pending&&!(pending.kind==='trick'&&kind==='crash'))return false
  pending={kind,left:Math.round(R.after*R.rate),back:0};return true
}
// The ring from its oldest sample on, moved so that the first one is the start.
function cut(){
  const {kind,back}=pending;pending=null
  const n=kept,hit=n-1-back
  if(n<R.least||hit<1||kind==='chase'&&G.elapsed-caught<9)return null
  const f=Array(n*wide),start=(head-n+R.most)%R.most,at=[0,1,2,col.g].map(i=>ring[start*wide+i]);let ride='',color=null
  for(let k=0;k<n;k++){
    const s=(start+k)%R.most
    for(let i=0;i<wide;i++)f[k*wide+i]=ring[s*wide+i]
    f[k*wide]-=at[0];f[k*wide+1]-=at[1];f[k*wide+2]-=at[2];f[k*wide+col.g]-=at[1]
    if(rides[s]){ride=rides[s];color=paints[s]<0?null:paints[s]}
  }
  if(onHorse(ride))return null // the stage has no horse yet
  return {kind,n,hit,ride,color,f,look:p.look&3,profile:p.profile?{...p.profile}:{},at:Date.now()}
}
function offer(){
  const d=cut();if(!d||tape.held)return
  tape.draft=d;tape.offered++;phoneApp?.mark('vilks',1);for(const fn of listeners)fn(d)
  if(G.elapsed-told>75){told=G.elapsed;toast('Klipp valmis: '+kinds[d.kind].name+'. Postita klipp: telefon (O), äpp Vilks')}
}
onFrame(598.4,dt=>{
  if((due-=dt)>0)return
  due=due<-.5?1/R.rate:due+1/R.rate
  const me=G.actors.get('me')
  if(!me||w.game||p.room!=='city'||aloft()){if(kept)clear();return}
  if(kept){const l=((head-1+R.most)%R.most)*wide;if(Math.hypot(ring[l]/100+from.x-me.position.x,ring[l+2]/100+from.z-me.position.z)>10)clear()} // put somewhere else
  if(kept&&Math.hypot(me.position.x-from.x,me.position.z-from.z)>600)rebase(me)
  write(me)
  const l=((head-1+R.most)%R.most)*wide,up=ring[l+1]-ring[l+col.g]
  if(up>(skiing(p.ride)?45:80)&&!G.grounded)air+=1/R.rate
  else{if(air>=(skiing(p.ride)?.5:p.ride?.7:1.1)&&!p.fall)mark('trick');air=0}
  if(!!p.fall!==fell){fell=!fell;if(fell&&skiing(rides[(head+R.most-3)%R.most]))mark('crash')} // off the skis
  if(w.wanted>0)chased+=1/R.rate
  else{if(chased>8)mark('chase');chased=0}
  if(pending){if(pending.left--<=0)offer();else if(pending.left<R.after*R.rate-1)pending.back++}
})
// Far from where the ring began the numbers would leave their bounds: all of it is counted from here on.
function rebase(me){
  const dx=Math.round((me.position.x-from.x)*100),dy=Math.round((me.position.y-from.y)*100),dz=Math.round((me.position.z-from.z)*100)
  for(let k=0;k<R.most;k++){const o=k*wide;ring[o]-=dx;ring[o+1]-=dy;ring[o+2]-=dz;ring[o+col.g]-=dy}
  from.x+=dx/100;from.y+=dy/100;from.z+=dz/100
}
onSetup(()=>w.events?.addEventListener('deed',({detail:d})=>{
  if(d.kind==='crash'||d.kind==='wreck')mark('crash')
  else if(d.kind==='arrest'||d.kind==='down')caught=G.elapsed
  else if(d.kind==='crime'&&d.crime===crimes.robbery)mark('rob')
}))
testApi({vilksTape:{mark,clear,get draft(){return tape.draft},get kept(){return kept},get pending(){return pending},ring,cols,wide,get offered(){return tape.offered}}})
