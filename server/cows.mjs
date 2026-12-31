// B2206: pushing sleeping cows over (public/cow-tip-rules.js), judged here so that everybody sees the same. A cow is one of a herd of the
// fields, '12:-4/3' (tile and number; public/herd-rules.js puts it there and says how deep it sleeps), of a herd of a fixed place, or
// one of Lapitalu's, 'talu/0/2/<when bought>' (server/farm.mjs). The page says which cow it means and where that stands; here it is
// looked at whether there can be such a cow, whether the player is on foot beside her, and how fast they came. The herd's own ground
// (land cover, roads) is not known here, so a page could name a place of the rules where no herd got room: it would push a cow nobody
// sees, for nothing but a line in its own book. In memory only; no money.
// near() and push() are asked by server/msg/cows.mjs, tick() four times a second; all give a list of what to say:
// {all:act} | {near:{x,z},act} | {to:player,…}.
import * as R from '../public/cow-tip-rules.js'
import {animal,sleep,herdKnown} from '../public/herd-rules.js'
import {herds as fixed} from '../public/vargamae-place.js'
import {middle} from '../public/farm-rules.js'
import {paddock,evening} from '../public/farm-animals-rules.js'
import {daylightAt,cityMinutes} from '../public/clock.js'

export const most=40 // cows at one time that are over, woken or being pushed
const FAR=18         // how far a cow may be from her own place, when something frightened her
const num=Number.isFinite,field=/^(-?\d{1,4}):(-?\d{1,4})\/(\d{1,2})$/,named=/^([a-z]{3,20})\/(\d{1,2})$/,tame=/^talu\/([0-3])\/(\d)\/(\d{10,16})$/
const farmGround={x0:middle.x+paddock.x0+.15,x1:middle.x+paddock.x1-.15,z0:middle.z+paddock.z0+1,z1:middle.z+paddock.z1-.15,x:middle.x+(paddock.x0+paddock.x1)/2,z:middle.z+(paddock.z0+paddock.z1)/2}

export function cowDesk({farm=null,random=Math.random,open=false}={}){
  const acts=new Map(),stirs=new Map(),watchers=new Map(),scolded=new Map(),paces=new Map()
  let wish={}
  const night=t=>wish.night??daylightAt(cityMinutes(t*1000))<.35
  const out={},here=p=>p.room==='city'&&!p.seat&&!p.venue&&num(p.x)&&num(p.z)
  // The cow a page means, as she is at `now`: {id,x,z,a,depth,ground,dark,owner,set,herd} or null.
  function find(o,now){
    if(!o||typeof o.id!=='string'||o.id.length>40||![o.x,o.z,o.a].every(num))return null
    const t=now/1000;let c=null,m
    if(m=tame.exec(o.id)){
      const q=farm?.cow(+m[1],+m[2],+m[3],now)
      if(q)c={x:middle.x+q.x,z:middle.z+q.z,depth:q.depth,ground:farmGround,dark:q.night,owner:q.who,set:+m[1],herd:'talu'}
    }else{
      const f=field.exec(o.id),n=f?+f[3]:+(m=named.exec(o.id))?.[2]
      const h=f?Array.isArray(o.h)?herdKnown(+f[1],+f[2],o.h[0],o.h[1]):null:m?fixed.find(h=>h.id===m[1]):null
      if(h?.kind==='lehm'&&n<h.n){animal(h,n,t,night,out);c={x:out.x,z:out.z,depth:sleep(h,n,t,night),ground:R.ground(h),dark:night(t),herd:h.id}}
    }
    if(!c)return null
    const off=Math.hypot(o.x-c.x,o.z-c.z);if(off>FAR||!R.within({...c.ground,...c.ground.r!==undefined?{r:c.ground.r+13}:{x0:-1e9,x1:1e9,z0:-1e9,z1:1e9}},o.x,o.z))return null
    // Away from her own place she has been frightened, or is still on her way: awake.
    if(off>(c.set===undefined?.7:1.2))c.depth=0
    if(wish.depth!==undefined)c.depth=wish.depth
    const a=acts.get(o.id);if(a&&now<a.until)c.depth=0
    return Object.assign(c,{id:o.id,x:o.x,z:o.z,a:Math.atan2(Math.sin(o.a),Math.cos(o.a))})
  }
  const stirOf=(id,now)=>{const q=stirs.get(id);return q?Math.max(0,q.v-R.fades*(now-q.at)/1000):0}
  const busy=(id,now)=>{const o=acts.get(id);return !!o&&now<o.at+R.length(o)*1000}
  const put=(o,now)=>{o.until=Math.round(now+(R.length(o)+R.wary)*1000);acts.set(o.id,o);return o}
  // What everybody is told of an act; the server's own notes on it (note()) stay here.
  const told=o=>JSON.parse(JSON.stringify(o)),note=(o,k,value)=>Object.defineProperty(o,k,{value,writable:true})
  // A page says beside which sleeping cow its player is; from then on their steps are listened to.
  function near(p,o,now){
    if(!here(p))return
    const c=find(o,now);if(!c||Math.hypot(p.x-c.x,p.z-c.z)>R.hears+3)return
    const w=watchers.get(p);watchers.set(p,{o:{id:o.id,x:o.x,z:o.z,a:o.a,h:o.h},at:now,x:w?.x??p.x,z:w?.z??p.z,t:w?.t??now,since:w?.o.id===o.id?w.since:now})
  }
  function push(p,o,now){
    if(!here(p)||p.ride||p.carry||p.swimming)return [{to:p,error:'far'}]
    const c=find(o,now);if(!c)return [{to:p,error:'far'}]
    if(Math.hypot(p.x-c.x,p.z-c.z)>R.reach+.4)return [{to:p,error:'far'}]
    const was=acts.get(c.id)
    // Somebody is pushing her already: together.
    if(was?.k==='push'&&now<was.at+R.together*1000){
      if(was.by.includes(p.id)||was.by.length>=4)return []
      was.by.push(p.id);was.hands.push(p);return [{all:told(was)}]
    }
    if(busy(c.id,now))return [{to:p,error:'busy'}]
    if(!acts.has(c.id)&&acts.size>=most)return [{to:p,error:'busy'}]
    const side=R.sideOf(c,p.x,p.z)
    if(!(c.depth>0))return [{all:told(put({id:c.id,k:'nudge',at:now,x:c.x,z:c.z,a:c.a,by:[p.id],how:'awake'},now))},{seen:[p],kind:'nudge'}]
    // Who was never heard coming ran, or came by a jump.
    const w=watchers.get(p),noise=stirOf(c.id,now)+(w?.o.id===c.id&&now-w.since>700?0:.55)
    const act=put({id:c.id,k:'push',at:now,x:c.x,z:c.z,a:c.a,by:[p.id],s:sideFor(c,[p])},now);note(act,'hands',[p]);note(act,'cow',{...c,noise,side})
    return [{all:told(act)}]
  }
  const sideFor=(c,ps)=>{const r=ps.reduce((n,p)=>n+R.rightOf(c,p.x,p.z),0);return Math.abs(r)<.2?random()<.5?-1:1:r>0?-1:1}
  function resolve(o,now){
    const c=o.cow,hands=o.hands.filter(p=>here(p)&&!p.ride&&Math.hypot(p.x-c.x,p.z-c.z)<=R.reach+1)
    if(!hands.length){acts.delete(o.id);return [{all:{id:o.id,k:'none'}}]}
    const lucky=(wish.luck??random())<R.chance({depth:c.depth,noise:c.noise,side:c.side,helpers:hands.length,night:c.dark}),by=hands.map(p=>p.id),x=o.x,z=o.z,a=o.a
    if(!lucky)return [{all:told(put({id:o.id,k:'nudge',at:now,x,z,a,by,how:'held'},now))},{seen:hands,kind:'nudge'}]
    const s=sideFor(c,hands),act={id:o.id,at:now,by,...R.plan({x,z,a},s,hands[0],random,c.ground)},own=c.owner&&hands.some(p=>p.uid===c.owner)
    if(own)act.own=true
    // The farmer comes once in a while; not to somebody at their own cow, and not where he has just been.
    if(!own&&now-(scolded.get(c.herd)??-1e15)>R.farmer.again*1000){scolded.set(c.herd,now);act.farmer=Math.floor(random()*1000)}
    put(act,now);note(act,'ground',c.ground);note(act,'target',hands[Math.floor(random()*hands.length)])
    act.whom=act.target.id
    if(c.set!==undefined&&!own&&c.owner)farm.tell?.(c.set,R.words.owner(String(hands[0].name||'Keegi').slice(0,24)),now)
    return [{all:told(act)},{seen:hands,kind:'over'},...hands.length>1?[{seen:hands,kind:'both'}]:[]]
  }
  // One step of a cow that runs after who pushed her.
  function chase(o,now){
    const t=(now-o.at)/1000-R.offAt(o);if(t<0||o.end)return []
    const pos=o.pos||note(o,'pos',{x:o.up[0],z:o.up[1],a:o.a,t:0}).pos
    const q=o.target,dt=Math.min(.5,t-pos.t),free=here(q)&&!q.ride&&Math.hypot(q.x-pos.x,q.z-pos.z)<22
    const to=free&&t<R.parts.most?R.hunt(pos,q,dt,o.ground):null,d=to?Math.hypot(q.x-to.x,q.z-to.z):99
    if(to){Object.assign(pos,to,{t})}
    const round=v=>Math.round(v*100)/100,go=[round(pos.x),round(pos.z),round(pos.a),Math.round(now)]
    if(!to||d<1.75){o.end=go;o.butt=d<1.75;o.until=Math.round(now+R.wary*1000);return [{all:told(o)}]}
    o.go=go;return [{near:pos,act:{id:o.id,go}}]
  }
  function tick(now){
    const say=[]
    for(const [p,w] of watchers){
      const c=now-w.at<4500&&here(p)?find(w.o,now):null
      if(!c||Math.hypot(p.x-c.x,p.z-c.z)>R.hears+3){watchers.delete(p);continue}
      // Over most of a second: positions come ten times a second and in bunches, and one more or less must not make a sneaker a walker.
      const dt=(now-w.t)/1000;if(dt<.7)continue
      const v=Math.hypot(p.x-w.x,p.z-w.z)/dt;w.x=p.x;w.z=p.z;w.t=now
      if(!(c.depth>0)||busy(c.id,now)||v>(p.ride?60:12))continue // faster is a jump of the map, not steps
      const more=R.noise(v,Math.hypot(p.x-c.x,p.z-c.z),R.sideOf(c,p.x,p.z),!!p.ride)*Math.min(dt,1.2);if(!more)continue
      const sum=stirOf(c.id,now)+more;stirs.set(c.id,{v:sum,at:now})
      if(sum>=R.wakes(c.depth)&&acts.size<most){stirs.delete(c.id);say.push({all:told(put({id:c.id,k:'wake',at:now,x:c.x,z:c.z,a:c.a,by:[p.id]},now))})}
    }
    for(const [id,o] of acts){
      if(o.k==='push'&&now>=o.at+R.together*1000)say.push(...resolve(o,now))
      else if(o.k==='over'&&o.then==='chase'&&!o.end)say.push(...chase(o,now))
      else if(now>=o.until)acts.delete(id)
    }
    if(stirs.size>200)for(const id of stirs.keys())if(!stirOf(id,now))stirs.delete(id)
    if(scolded.size>200)for(const [k,at] of scolded)if(now-at>R.farmer.again*1000)scolded.delete(k)
    return say
  }
  return {near,push,tick,find,
    gone(p){watchers.delete(p)},
    // For who comes later: a lying cow lies there for them too.
    view:now=>[...acts.values()].filter(o=>now<o.until).map(told),
    // On an open server only: {night, luck, depth} for the checks; null takes one back.
    wish(o){if(!open)return false;for(const k of ['night','luck','depth'])if(k in o){if(o[k]===null)delete wish[k];else if(typeof o[k]===(k==='night'?'boolean':'number'))wish[k]=o[k]};scolded.clear();return true},
    get busy(){return acts.size+watchers.size}
  }
}
