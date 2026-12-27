// B1519: Valga's neighbours from Valka on the street. Who they are is decided when a tile's walkers are made
// (road-art.js, valka-rules.js); here, only while the player walks about Valga, a local who meets one may call
// "Tere, naaber!" and hear "Sveiki!" back, one passing the player may say "Labdien!", and the first talk with or
// bump into one of them brings a toast, once a session. The pairs from Valka on the pavements say their lines in
// the same bubbles (chats.js). Walkers are looked at only within a few dozen metres, three times a second.
import {sign,dispose} from './art.js'
import {toast} from './hud.js'
import {gather} from './jostle-rules.js'
import {inValga,share,say,notice,line,greets,hash,spell} from './valka-rules.js'
import {onFrame,testApi,p,w,net,town,talk,seldom} from './game.js'

const REACH=28,MEET=3.2,PASS=2.6,EVERY=.33,MOST=4,LAST=2.4
const bubbles=[],later=[],log=[],hailed=new Set(),seen=new Set(),found=[]
let next=0,told=false
// Whether an object still hangs in a scene (a disposed figure is cut loose from it).
const attached=o=>{while(o.parent)o=o.parent;return !!o.isScene}
// A bubble over someone's head for a couple of seconds; at most MOST at once.
export function bubble(actor,text,now=net.now()/1000){
  if(bubbles.length>=MOST||!actor?.visible)return false
  const mesh=sign(actor,text,0,2.35,0,Math.min(3.4,.17*text.length+.6),.38,'#ffffff','#172537',true)
  bubbles.push({mesh,actor,until:now+LAST})
  log.push({text,at:now});if(log.length>12)log.shift()
  return true
}
// The first talk with or bump into someone from Valka: the toast, once a session.
export function met(){
  if(told)return
  told=true;toast(notice)
}
function fade(now){
  for(let i=bubbles.length-1;i>=0;i--){
    const b=bubbles[i]
    if(now<b.until&&b.actor.visible&&!w.game)continue
    if(attached(b.actor))dispose(b.mesh)
    bubbles.splice(i,1)
  }
  for(let i=later.length-1;i>=0;i--)if(now>=later[i].at){const q=later.splice(i,1)[0];bubble(q.actor,q.text,now)}
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// A local (e) and one from Valka (v) meet: the greeting and, a second later, the answer.
function greet(e,v,now,force=false){
  const g=greets(e.id,v.id,now)||(force?{greet:say.et.greet[0],reply:say.lv.reply[0]}:null)
  if(!g)return false
  if(!bubble(e.actor,g.greet,now))return false
  later.push({actor:v.actor,text:g.reply,at:now+1})
  return true
}
function look(now){
  const all=gather(town.tiles.values(),p.x,p.z,REACH,found),free=o=>!o.talking&&!o.mount&&!o.officer
  const from=all.filter(o=>o.lang==='lv'&&free(o)),locals=all.filter(o=>!o.lang&&free(o))
  for(const v of from){
    const at=v.actor.position
    // Passing the player, every other one says hello, once.
    if(!hailed.has(v.id)&&gap(at,p)<PASS){hailed.add(v.id);if(hash(v.id)%2===0)bubble(v.actor,line(say.lv.hello,hash(v.id)>>>3),now)}
    for(const e of locals){
      if(gap(e.actor.position,at)>MEET)continue
      const key=e.id+'|'+v.id+'|'+Math.floor(now/spell)
      if(seen.has(key))continue
      seen.add(key);if(seen.size>400)seen.clear()
      greet(e,v,now)
      break
    }
  }
}
onFrame(345,()=>{
  const now=net.now()/1000
  if(bubbles.length||later.length)fade(now)
  if(p.room!=='city'||w.game||!inValga(p.x,p.z))return bubbles.length||later.length?undefined:seldom
  if(talk?.chat?.person?.lang==='lv')met()
  const clock=performance.now()/1000
  if(clock<next)return
  next=clock+EVERY
  look(now)
})
testApi({valka:{get said(){return log.slice()},get told(){return told},share:(x,z)=>share(x,z),
  // The walkers about the player: all, and those from Valka.
  get walkers(){const all=gather(town.tiles.values(),p.x,p.z,150,[]);return {all:all.length,lv:all.filter(o=>o.lang==='lv').length}},
  // For a look: the nearest local and Valka walker greet each other now, whatever the clock says.
  greet(){
    const all=gather(town.tiles.values(),p.x,p.z,40,[]).filter(o=>!o.mount&&!o.officer).sort((a,b)=>gap(a.actor.position,p)-gap(b.actor.position,p))
    const v=all.find(o=>o.lang==='lv'),e=v&&all.find(o=>!o.lang)
    return !!(v&&e&&greet(e,v,net.now()/1000,true))
  }}})
