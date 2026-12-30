// B2100: the birds of birds-rules.js in the city: they walk, swim, sit and circle where the town's clock puts them, the same for
// everybody; who comes running or drives up sends them off. In the binoculars (boats.js) one bird held still a moment is seen: the page
// says so and the server judges (server/nature.mjs).
import {T,group,dispose} from './art.js'
import * as A from './birds-art.js'
import * as B from './birds-rules.js'
import {nowAt} from './fish-rules.js'
import {now as calendar} from './season.js'
import {shared as climate} from './climate.js'
import {G,p,w,net,town,outside,camera,scene,distance,everybody,onFrame,onSetup,testApi,seldom} from './game.js'
import {setExtras,post} from './props-rules.js'
import {toast} from './hud.js'
import {over} from './screen.js'
import {blip} from './sound.js'
import {lineOfSight} from './police.js'
import {has} from './nature-book.js'
import {callAt} from './ambience.js'
import {voices} from './bird-voices.js'
import './nature-room.js'

const near=B.look.far+80,here=new Map(),seconds=()=>net.now()/1000%1e7
let pinned=null // the checks' hour and season, as {nature:{o:'wish'}} on the server
export const nowThere=()=>pinned||nowAt(net.now(),{season:calendar.season,...climate()},net.epoch)
const dry=(x,z)=>!town.water(x,z),wet=(x,z)=>town.water(x,z)
// The height of what a bird of this place stands or swims on.
function level(q,x,z){
  if(B.kinds[q.kind].mode!=='swim')return town.height(x,z)
  const y=town.waterAt?.(x,z)??null,ice=calendar.season==='winter';return (y??town.height(x,z))+(ice?.09:0)
}
const ready=q=>!!town.current?.(q.x,q.z)||town.tiles.has?.(Math.round(q.x/300)+','+Math.round(q.z/300))
// The ground comes later than the tile, and finer when one is near: the seat and the birds go with it.
function grounded(o){
  const y=town.height(o.q.x,o.q.z);if(Math.abs(y-o.y)<.03)return
  o.y=y;for(const m of o.birds)m.userData.mem={}
  if(o.seat){o.seat.position.y=y;const s=A.seats[o.k.seat];if(s.r)setExtras('bird:'+o.q.id,[post(o.q.x,o.q.z,s.r,y+s.top)])}
}
function arrive(q){
  const k=B.kinds[q.kind],o={q,k,birds:[],seat:null,fled:0,y:town.height(q.x,q.z)}
  if(k.seat){
    o.seat=A.seat(outside,k.seat,calendar.season==='winter');o.seat.position.set(q.x,o.y,q.z)
    const s=A.seats[k.seat];if(s.r)setExtras('bird:'+q.id,[post(q.x,q.z,s.r,o.y+s.top)])
  }
  for(let i=0;i<B.count(q);i++){const m=A.bird(outside,q.kind);m.userData.mem={};m.userData.i=i;o.birds.push(m)}
  here.set(q.id,o)
}
function leave(o){for(const m of o.birds)m.removeFromParent();if(o.seat){dispose(o.seat);setExtras('bird:'+o.q.id,[])}here.delete(o.q.id)}
let check=9,told=false
function around(){
  const now=nowThere();let any=false
  for(const q of B.places){
    const o=here.get(q.id),d=distance(q),is=p.room==='city'&&!w.game&&d<near+(o?40:0)&&B.about(q.kind,now)&&ready(q)
    if(is&&!o){any=true;if(A.loaded())arrive(q);else A.load()}
    else if(o&&!is)leave(o)
    else if(o)grounded(o)
  }
  // Once a visit to the game: that there is something to look at here.
  if(!told&&!any&&!G.bino&&!p.ride)for(const o of here.values())if(distance(o.q)<45&&!o.fled){told=true;toast('Siin on linde. Vaata neid kiikriga · 8');break}
}
const v=new T.Vector3(),f=new T.Vector3()
let last=new WeakMap()
// Somebody too close: the flock goes. By everybody's place, so all who stand there see it.
function scared(o){
  if(o.k.mode==='soar')return null
  for(const q of everybody()){
    if(q.room&&q.room!=='city')continue
    const d=Math.hypot(q.x-o.q.x,q.z-o.q.z);if(d>o.q.r+o.k.shy*2.5+4)continue
    const m=last.get(q),pace=m&&G.elapsed>m.t?m.v:0
    for(const b of o.birds)if(B.fright(o.q.kind,Math.hypot(q.x-b.position.x,q.z-b.position.z),pace,!!q.ride))return q
  }
  return null
}
// How fast everybody goes; who came by a jump (a fast trip, out of a door) did not run at anything.
function paces(){
  for(const q of everybody()){
    const m=last.get(q);if(!m){last.set(q,{x:q.x,z:q.z,t:G.elapsed,v:0});continue}
    const dt=G.elapsed-m.t;if(dt<.25)continue
    const v=Math.hypot(q.x-m.x,q.z-m.z)/dt;m.v=v>90?0:v;m.x=q.x;m.z=q.z;m.t=G.elapsed
  }
}
const away=9
function place(o,t){
  const {q,k}=o,gone=o.fled?G.elapsed-o.fled:-1
  for(const m of o.birds){
    const u=m.userData,s=B.where(q,u.i,t,k.mode==='swim'?wet:dry,u.mem)
    if(gone>=0&&gone<away){
      // Off, away from who came, climbing; each its own way a little.
      const c=u.from,a=u.away,run=gone*(5+gone*.6);m.position.set(c.x-Math.sin(a)*run,c.y+gone*2.2+(k.seat?0:.6),c.z-Math.cos(a)*run)
      m.rotation.set(0,a,0);u.pose('fly',t+u.i*.13,k.beat||2.6);m.visible=true
    }else if(gone>=away)m.visible=false
    else{
      m.visible=true;const top=k.seat==='bush'?2.24:k.seat==='thicket'?1.66:k.seat?A.seats[k.seat].top:0
      if(k.mode==='soar'){m.position.set(s.x,o.y+s.y,s.z);m.rotation.set(0,s.a,.18);u.pose('soar')}
      else if(s.flies){m.position.set(s.x,o.y+s.y,s.z);m.rotation.set(0,s.a,Math.sin(t*1.7+u.i)*.35);if(Math.sin(t*2.1+u.i*3)>-.2)u.pose('fly',t+u.i*.13,k.beat);else u.pose('soar')}
      else{
        m.position.set(s.x,k.seat?o.y+top:level(q,s.x,s.z),s.z)
        // Steps bob, a swimmer rocks, one that stands dips its head now and then.
        const dip=k.mode==='walk'&&!s.moves&&Math.sin(t*.9+u.i*2)>.55?-.5:0;u.dip=(u.dip||0)+(dip-(u.dip||0))*.12
        const turn=u.turn??s.a;u.turn=turn+Math.atan2(Math.sin(s.a-turn),Math.cos(s.a-turn))*.08
        m.rotation.set(u.dip+(k.mode==='swim'?Math.sin(t*1.3+u.i)*.02:0),u.turn,0);if(s.moves&&k.mode==='walk')m.position.y+=Math.abs(Math.sin(t*7+u.i))*.012;u.pose('stand')
      }
    }
  }
}
// Each flock calls now and then, from one of its birds; those that have flown off scold once and are quiet. A kind's distance is how far
// it carries: 1/(1+d/15) of ambience.js is brought up for the loud ones, so that a crane is heard over a field.
function sing(o,dt){
  const v=voices[o.q.kind];if(!v||o.fled||(o.quiet=(o.quiet??Math.random()*v.every)-dt)>0)return
  o.quiet=v.every*(.6+Math.random()*.8);const m=o.birds[Math.floor(Math.random()*o.birds.length)],d=Math.hypot(m.position.x-p.x,m.position.z-p.z);if(d>v.far)return
  callAt(m.position.x,m.position.z,(ctx,out,noise,t,r)=>{const g=ctx.createGain();g.gain.value=(v.loud||1)*(1-d/v.far)*(1+d/15)/(1+d/(v.far*.35));g.connect(out);const end=v.play(ctx,g,noise,t,r);setTimeout(()=>g.disconnect(),(end-ctx.currentTime+1)*1000);return end},'watched')
}
// ---- Looking: the bird nearest the middle of the glasses, held a moment.
let ring=null,held=null,wait=new Map()
onSetup(()=>{
  ring=document.createElement('div');ring.id='birdRing';ring.hidden=true;ring.lang='et'
  ring.innerHTML='<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26"/><circle class="go" cx="30" cy="30" r="26" pathLength="1"/></svg><b></b>';over(ring)
})
const lengths=Object.fromEntries(B.names.map(n=>[n,B.kinds[n].len||.5]))
// Something between the eye and the bird: a wall or a trunk near the ground, a house or a hill at any height. Asked four times a second.
function hidden(m){
  const u=m.userData;if(G.elapsed-(u.asked??-9)<.25)return u.hid
  u.asked=G.elapsed;return u.hid=covered(camera.position,m.position)
}
function covered(from,to){
  const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz),end=Math.max(0,1-1.2/d),n=Math.min(90,Math.ceil(d/2))
  if(to.y<from.y+1.5){const a={x:from.x,y:from.y-1,z:from.z},b={x:from.x+dx*end,z:from.z+dz*end};if(!lineOfSight(a,b,G.walls)||!lineOfSight(a,b,G.props))return true}
  for(let i=1;i<n;i++){
    const u=i/n*end,x=from.x+dx*u,z=from.z+dz*u,y=from.y+(to.y+.15-from.y)*u,t=town.current?.(x,z)
    if(town.height(x,z)>y+.05)return true
    if(t)for(const s of t.solids)if(s.line&&y<s.h&&x>s.minX&&x<s.maxX&&z>s.minZ&&z<s.maxZ&&within(s.line,x,z))return true
  }
  return false
}
function within(l,x,z){let c=false;for(let i=0,j=l.length-1;i<l.length;j=i++){const [a,b]=l[i],[e,g]=l[j];if((b>z)!==(g>z)&&x<(e-a)*(z-b)/(g-b)+a)c=!c}return c}
function gaze(dt){
  if(!G.bino||p.room!=='city'){if(held){held=null;ring.hidden=true}return}
  camera.getWorldDirection(f);let best=null,least=9
  for(const o of here.values())for(const m of o.birds){
    if(!m.visible)continue
    v.subVectors(m.position,camera.position);v.y+=lengths[o.q.kind]*.3
    if(!B.inGlass(v,f,lengths[o.q.kind])||hidden(m))continue
    const a=1-v.dot(f)/v.length();if(a<least){least=a;best=o}
  }
  if(!best){if(held&&(held.lost=(held.lost||0)+dt)>.35){held=null;ring.hidden=true}return}
  if(held?.o!==best)held={o:best,t:0,done:wait.get(best.q.kind)>G.elapsed}
  held.lost=0;const first=!has('bird',best.q.kind)
  if(!held.done&&(held.t+=dt)>=B.look.hold){
    held.done=true;wait.set(best.q.kind,G.elapsed+25);net.send({nature:{o:'see',book:'bird',kind:best.q.kind,at:best.q.id}});blip()
  }
  ring.hidden=false;ring.classList.toggle('done',held.done);ring.style.setProperty('--go',held.done?1:Math.min(1,held.t/B.look.hold))
  const text=held.done?B.kinds[best.q.kind].name:first?'Hoia lindu pildis':B.kinds[best.q.kind].name;if(ring.lastChild.textContent!==text)ring.lastChild.textContent=text
}
onFrame(493.8,dt=>{
  if((check+=dt)>.7){check=0;around()}
  if(!here.size){if(held)gaze(dt);return seldom}
  paces();const t=seconds()
  for(const o of here.values()){
    if(o.fled){if(G.elapsed-o.fled>B.gone&&!scared(o))o.fled=0}
    else{
      const by=scared(o)
      if(by){o.fled=G.elapsed||.001;for(const m of o.birds){m.userData.from=m.position.clone();m.userData.away=Math.atan2(by.x-m.position.x,by.z-m.position.z)+(m.userData.i%3-1)*.35}}
    }
    place(o,t);sing(o,dt)
  }
  gaze(dt)
})
// Whether there is something to raise the binoculars for: the touch screen's button (touch.js).
export const birdsNear=()=>{for(const o of here.values())if(!o.fled&&distance(o.q)<160+o.q.r)return true;return false}
G.birdsNear=birdsNear
testApi({birds:{here,pin(h,season){pinned={h,season};net.send({nature:{o:'wish',h,season}})},places:B.places,kinds:B.kinds,now:nowThere,near:birdsNear,get held(){return held&&{id:held.o.q.id,t:held.t,done:held.done}},
  hid:id=>here.get(id)?.birds.map(m=>covered(camera.position,m.position)),spots:id=>here.get(id)?.birds.map(m=>({x:m.position.x,y:m.position.y,z:m.position.z,visible:m.visible}))}})
