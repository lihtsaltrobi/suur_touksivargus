// B2100, B2103: what one watches with the binoculars, birds (birds.js) and beasts (beasts.js) alike: a book's animals stand where its rules
// and the town's clock put them, the same for everybody; who comes too close sends them off; each calls now and then; in the glasses
// (boats.js) one held still a moment is seen: the page says so and the server judges (server/nature.mjs).
// A book gives {book, rules (kinds, places, about, count, fright, gone), loaded, load, voices, tip, hold (the ring's words), mid(kind) (how
// high over its place its middle is), aim (the same for what may stand in between), arrive(o) (fills o.list and o.seat), leave(o),
// settle(o) (the ground came anew), place(o,t), lights (it fears lamps in the dark), noise (and a shot or a horn from k.hears metres), behind(o,m,eye) (whether its own lodge or trunk hides one)}.
import {T} from './art.js'
import {look,inGlass} from './watch-rules.js'
import {nowAt} from './fish-rules.js'
import {now as calendar} from './season.js'
import {shared as climate} from './climate.js'
import {daylightAt} from './clock.js'
import {G,p,w,net,town,camera,distance,everybody,onFrame,onSetup,seldom} from './game.js'
import {toast} from './hud.js'
import {over} from './screen.js'
import {blip} from './sound.js'
import {lineOfSight} from './police.js'
import {surface} from './boat-rules.js'
import {iced} from './streets.js'
import {has} from './nature-book.js'
import {callAt} from './ambience.js'
import {callDue} from './ambience-rules.js'
import {heard} from './animal-fear.js'
import {louds} from './animal-fear-rules.js'

const books=[],near=look.far+80,seconds=()=>net.now()/1000%1e7
let pinned=null // the checks' hour and season, as {nature:{o:'wish'}} on the server
export const nowThere=()=>pinned||nowAt(net.now(),{season:calendar.season,...climate()},net.epoch)
const pin=(h,season)=>{pinned={h,season};net.send({nature:{o:'wish',h,season}})}
export const dry=(x,z)=>!town.water(x,z),wet=(x,z)=>town.water(x,z)
// The height of what one that swims there lies on: the water, or the ice of the few ponds that freeze. The sea lies over its bed (boats.js deckAt).
export function level(x,z){const y=town.waterAt?.(x,z)??null;return y===null?town.height(x,z)+(town.water(x,z)?surface:0):y+(iced(x,z)?.09:0)}
const ready=q=>!!town.current?.(q.x,q.z)||town.tiles.has?.(Math.round(q.x/300)+','+Math.round(q.z/300))
// The ground comes later than the tile, and finer when one is near: the seat and the animals go with it.
function grounded(b,o){
  const y=town.height(o.q.x,o.q.z);if(Math.abs(y-o.y)<.03)return
  o.y=y;for(const m of o.list)m.userData.mem={}
  b.settle(o)
}
function arrive(b,q){
  const o={q,k:b.rules.kinds[q.kind],list:[],seat:null,fled:0,y:town.height(q.x,q.z)};b.arrive(o)
  o.list.forEach((m,i)=>{m.userData.mem={};m.userData.i=i});b.here.set(q.id,o)
}
function leave(b,o){for(const m of o.list)m.removeFromParent();b.leave(o);b.here.delete(o.q.id)}
let check=9
function around(){
  const now=nowThere(),city=p.room==='city'&&!w.game
  for(const b of books){
    let any=false
    for(const q of b.rules.places){
      const o=b.here.get(q.id),d=distance(q),is=city&&d<near+(o?40:0)&&b.rules.about(q.kind,now)&&ready(q)
      if(is&&!o){any=true;if(b.loaded())arrive(b,q);else b.load()}
      else if(o&&!is)leave(b,o)
      else if(o)grounded(b,o)
    }
    // Once a visit to the game: that there is something to look at here.
    if(!b.told&&!any&&!G.bino&&!p.ride)for(const o of b.here.values())if(distance(o.q)<(b.tipAt||45)&&!o.fled){b.told=true;toast(b.tip);break}
  }
}
const v=new T.Vector3(),f=new T.Vector3()
let last=new WeakMap()
// Somebody too close: they go, all of them. By everybody's place, so all who stand there see it.
function scared(b,o,dark){
  if(!o.k.shy)return null
  for(const q of everybody()){
    if(q.room&&q.room!=='city')continue
    const d=Math.hypot(q.x-o.q.x,q.z-o.q.z);if(d>o.q.r+o.k.shy*(dark?3.5:2.5)+4)continue
    const m=last.get(q),pace=m&&G.elapsed>m.t?m.v:0
    for(const a of o.list)if(b.rules.fright(o.q.kind,Math.hypot(q.x-a.position.x,q.z-a.position.z),pace,!!q.ride,dark))return q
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
function flee(b,o,by){
  o.fled=G.elapsed||.001
  for(const m of o.list){const u=m.userData;u.from=m.position.clone();u.away=Math.atan2(by.x-m.position.x,by.z-m.position.z)+(u.i%3-1)*.35}
  const a=b.voices[o.q.kind];if(a?.alarm)call(o,{...a,play:a.alarm,far:a.far*1.3})
}
heard.add((x,z,kind)=>{for(const b of books)if(b.noise)for(const o of b.here.values())if(!o.fled&&o.k.hears&&Math.hypot(o.q.x-x,o.q.z-z)<o.k.hears*(louds[kind]||0))flee(b,o,{x,z})})
// Each flock or family calls now and then, from one of its own; those that have run or flown off scold once and are quiet. A kind's distance is
// how far it carries: 1/(1+d/15) of ambience.js is brought up for the loud ones, so that a crane is heard over a field.
function call(o,v){
  const m=o.list[Math.floor(Math.random()*o.list.length)],d=Math.hypot(m.position.x-p.x,m.position.z-p.z);if(d>v.far)return false
  return callAt(m.position.x,m.position.z,(ctx,out,noise,t,r)=>{const g=ctx.createGain();g.gain.value=(v.loud||1)*(1-d/v.far)*(1+d/15)/(1+d/(v.far*.35));g.connect(out);const end=v.play(ctx,g,noise,t,r);setTimeout(()=>g.disconnect(),(end-ctx.currentTime+1)*1000);return end},'watched')
}
let spoke=-99 // when one was last heard (B2315)
function sing(b,o,dt){
  const v=b.voices[o.q.kind];if(!v||o.fled||!callDue(o,v.every,dt,G.elapsed-spoke))return
  if(call(o,v))spoke=G.elapsed
}
// ---- Looking: the one nearest the middle of the glasses, held a moment.
let ring=null,held=null;const wait=new Map()
onSetup(()=>{
  ring=document.createElement('div');ring.id='watchRing';ring.hidden=true;ring.lang='et'
  ring.innerHTML='<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26"/><circle class="go" cx="30" cy="30" r="26" pathLength="1"/></svg><b></b>';over(ring)
})
// Something between the eye and the animal: a wall or a trunk near the ground, a house or a hill at any height. Asked four times a second.
function hidden(b,o,m){
  const u=m.userData;if(G.elapsed-(u.asked??-9)<.25)return u.hid
  u.asked=G.elapsed;return u.hid=!!b.behind?.(o,m,camera.position)||covered(camera.position,m.position,b.aim(o.q.kind))
}
function covered(from,to,up){
  const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz),end=Math.max(0,1-1.2/d),n=Math.min(90,Math.ceil(d/2))
  if(to.y<from.y+1.5){const a={x:from.x,y:from.y-1,z:from.z},b={x:from.x+dx*end,z:from.z+dz*end};if(!lineOfSight(a,b,G.walls)||!lineOfSight(a,b,G.props))return true}
  for(let i=1;i<n;i++){
    const u=i/n*end,x=from.x+dx*u,z=from.z+dz*u,y=from.y+(to.y+up-from.y)*u,t=town.current?.(x,z)
    if(town.height(x,z)>y+.05)return true
    if(t)for(const s of t.solids)if(s.line&&y<s.h&&x>s.minX&&x<s.maxX&&z>s.minZ&&z<s.maxZ&&within(s.line,x,z))return true
  }
  return false
}
function within(l,x,z){let c=false;for(let i=0,j=l.length-1;i<l.length;j=i++){const [a,b]=l[i],[e,g]=l[j];if((b>z)!==(g>z)&&x<(e-a)*(z-b)/(g-b)+a)c=!c}return c}
const size=(b,kind)=>b.rules.kinds[kind].len||.5
function gaze(dt){
  if(!G.bino||p.room!=='city'){if(held){held=null;ring.hidden=true}return}
  camera.getWorldDirection(f);let best=null,of=null,least=9
  for(const b of books)for(const o of b.here.values()){
    const long=size(b,o.q.kind),mid=b.mid(o.q.kind)
    for(const m of o.list){
      if(!m.visible)continue
      v.subVectors(m.position,camera.position);v.y+=mid
      if(!inGlass(v,f,long)||hidden(b,o,m))continue
      const a=1-v.dot(f)/v.length();if(a<least){least=a;best=o;of=b}
    }
  }
  if(!best){if(held&&(held.lost=(held.lost||0)+dt)>.35){held=null;ring.hidden=true}return}
  const {kind,id}=best.q
  if(held?.o!==best)held={o:best,b:of,t:0,done:wait.get(kind)>G.elapsed}
  held.lost=0;const first=!has(of.book,kind)
  if(!held.done&&(held.t+=dt)>=look.hold){held.done=true;wait.set(kind,G.elapsed+25);net.send({nature:{o:'see',book:of.book,kind,at:id}});blip()}
  ring.hidden=false;ring.classList.toggle('done',held.done);ring.style.setProperty('--go',held.done?1:Math.min(1,held.t/look.hold))
  const text=held.done||!first?of.rules.kinds[kind].name:of.hold;if(ring.lastChild.textContent!==text)ring.lastChild.textContent=text
}
onFrame(493.8,dt=>{
  if((check+=dt)>.7){check=0;around()}
  let some=false;for(const b of books)if(b.here.size)some=true
  if(!some){if(held)gaze(dt);return seldom}
  paces();const t=seconds(),dark=daylightAt((pinned?.h??nowThere().h)*60)<.35
  for(const b of books)for(const o of b.here.values()){
    const by=o.fled&&G.elapsed-o.fled<=b.rules.gone?null:scared(b,o,!!b.lights&&dark)
    if(o.fled){if(G.elapsed-o.fled>b.rules.gone&&!by){o.fled=0;for(const m of o.list)m.userData.ran=null}}
    else if(by)flee(b,o,by)
    b.place(o,t,dt);sing(b,o,dt)
  }
  gaze(dt)
})
// Whether there is something to raise the binoculars for: the touch screen's button (touch.js).
export const nearby=()=>{for(const b of books)for(const o of b.here.values())if(!o.fled&&distance(o.q)<160+o.q.r)return true;return false}
G.birdsNear=nearby
// A book comes to the town. Gives what the checks ask it by (test.birds, test.beasts).
export function watch(b){
  b.here=new Map();books.push(b);const {here,rules}=b
  return {here,pin,places:rules.places,kinds:rules.kinds,now:nowThere,near:nearby,get held(){return held?.b===b?{id:held.o.q.id,t:held.t,done:held.done}:null},
    hid:id=>here.get(id)?.list.map(m=>!!b.behind?.(here.get(id),m,camera.position)||covered(camera.position,m.position,b.aim(here.get(id).q.kind))),spots:id=>here.get(id)?.list.map(m=>({x:m.position.x,y:m.position.y,z:m.position.z,visible:m.visible}))}
}
