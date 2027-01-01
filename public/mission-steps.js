// B2011: the kinds of work a mission's step is made of. Pure: the server's engine (server/mission.mjs) runs them and is the
// only judge, the page draws them (mission.js, mission-art.js). A new kind is one entry here, one in mission-art.js and one in
// mission.js (does). In a kind d is the part as the mission file has it, s its state (plain data), q a player:
//   {m: their number in the party, id, x,y,z, room, ride, …, up: on their feet, near: at the mission}
//   faults(d)                 what is missing in a definition
//   danger(d)                 where opponents are, kept away from checkpoints
//   begin(d, {players, now, ground, ease, chose, lead})  the state; chose: what was chosen before, lead: the number of who alone decides, or 0 (B2109); ease (B2014): how often this step was lost or begun again; players sets how many opponents and places, never how tough one is
//   act(s, d, q, o, now)      a page asks: 'ok' or a word of mission-rules.js words. o.do, o.i, o.k are the page's own words
//   tick(s, d, list, now, dt, env) four times a second (dt in seconds). Out: nothing, or {news: true, done: true, shots: [{to: m, i, dmg, how?}]}
//                             env: {ground, say(i, text)} (mind-rules.js); B2014: quip(key), line(path, line): said by a character (server/mission.mjs)
//                             B2014: {lost: 'words'}: this step begins again
//   left(s, d, q)             q is down or gone; true when something changed
//   places(s, d)              where to go: [{x,z,r?}]; foes(s, d, now) where opponents are now
//   view(s, d)                what the pages hear
//   cast(s, d)                B2012: where the opponents are and what they do, a row each (mind-rules.js row), four times a second
//   help(s, d, q, now)        B2012: what a companion could do: {to: {x,z}, near: metres, act?, every?: ms}, or null
// Companions are in the list too, with q.ai: they hold, carry and work like a player; nobody aims at them or waits for them.
import {gap,onFoot,pace} from './crew-job-common.js'
import {J} from './crew-job-rules.js'
import {fight,sneak,chase,count,aimed} from './mission-foes.js'
import {aisle} from './tram-fight.js' // B2014
import {polite} from './mission-polite.js'
import {roll,watch} from './mission-snow.js'
import {ambush,tail} from './mission-firm.js' // B2109
import {guard,gust,sweep} from './mission-clean.js' // B2111
import {doubt,beam} from './mission-isle.js' // B2394
import {salvage} from './mission-sea.js'
import {cellar} from './mission-cellar.js'
import {wake} from './mission-wake.js'
import {flock,flood} from './mission-flock.js'
import {mask,sheets} from './mission-mask.js'
import {rist} from './mission-rist.js'
import {lights} from './mission-lights.js'
import {swap as change,blink,stray,haul,hide,answer} from './mission-tricks.js' // B2014
const slack=2.5,r1=n=>Math.round(n*10)/10
const at=q=>Number.isFinite(q?.x)&&Number.isFinite(q?.z)
const spotsBad=(list,n)=>!Array.isArray(list)||!list.every(at)?'places':list.length<count(n,6)?'places for six: '+list.length+' of '+count(n,6):''
const some=(...l)=>l.filter(Boolean)
const swap=(s,k,v)=>s[k]===v||JSON.stringify(s[k])===JSON.stringify(v)?false:(s[k]=v,true)

// Somebody (or with all: everybody at the mission) gets to a place. B2394: `up` of `at` here and of `to` of a carry: no lower than that (a tower). {at:{x,z}, r, all?, ride?: in this vehicle (B2014)}
const reach={
  faults:d=>some(!at(d.at)&&'at',!(d.r>=3)&&'r'),
  begin:()=>({in:[]}),
  tick(s,d,list){
    const up=list.filter(q=>q.up&&!q.ai),there=up.filter(q=>gap(q,d.at)<=d.r&&(!d.at.up||q.y>=d.at.up)&&(!d.ride||q.ride===d.ride)).map(q=>q.m),news=swap(s,'in',there)
    return {news,done:there.length>0&&(!d.all||up.filter(q=>q.near&&!q.away).every(q=>there.includes(q.m)))}
  },
  places:(s,d)=>[{...d.at,r:d.r}],view:s=>({in:s.in})
}
// Things picked up and brought to a place; without `to` picking up is all. {items:[{x,z}], n?, to?:{x,z,r}, thing, name}
// B2109: load: how heavy, the pace left of a walk (0 to 1); gentle: metres a second it stands: whoever runs with it finds it back where it was
const carry={
  faults:d=>some(spotsBad(d.items,d.n),d.to&&!(at(d.to)&&d.to.r>=3)&&'to',!d.name&&'name'),
  begin:(d,{players})=>({items:d.items.slice(0,count(d.n,players)).map(({x,z})=>({x,z,by:0,home:false}))}),
  act(s,d,q,o){
    const mine=s.items.find(t=>t.by===q.m)
    if(o.do==='drop'){if(!mine)return 'none';lay(mine,q);return 'ok'}
    if(o.do!=='take')return 'none'
    const t=Number.isInteger(o.i)?s.items[o.i]:null
    if(!t||t.home||mine)return 'none'
    if(t.by)return 'taken'
    if(!onFoot(q))return 'foot'
    if(gap(q,t)>J.lift+slack)return 'far'
    if(d.to){t.by=q.m;t.x=q.x;t.z=q.z}else t.home=true
    return 'ok'
  },
  tick(s,d,list,now,dt,env){
    let news=false
    s.items.forEach((t,i)=>{
      if(!t.by){t.v=0;return}
      const q=list.find(q=>q.m===t.by)
      if(!q?.up||q.heli||q.glide||q.swimming){lay(t,q&&!q.swimming?q:d.items[i]);news=true;return}
      // Carried away from the mission it is back where it was, so that nobody can take it from the others.
      if(!q.near){lay(t,d.items[i]);news=true;return}
      if(d.gentle&&dt){t.v=(t.v||0)*.7+Math.min(12,gap(q,t)/dt)*.3;if(t.v>d.gentle){lay(t,d.items[i]);t.v=0;s.bad=(s.bad||0)+1;news=true;env?.quip?.('drop');return}}
      t.x=q.x;t.z=q.z
      if(gap(q,d.to)<=d.to.r&&(!d.to.up||q.y>=d.to.up)){t.by=0;t.home=true;news=true}
    })
    return {news,done:s.items.every(t=>t.home)}
  },
  left(s,d,q){const t=s.items.find(t=>t.by===q.m);if(!t)return false;lay(t,q);return true},
  help(s,d,q){
    if(s.items.some(t=>t.by===q.m))return {to:d.to,near:Math.min(1,d.to.r*.4)}
    const i=near(s.items.map(t=>t.home||t.by?null:t),q);return i<0?null:{to:s.items[i],near:1.6,act:{do:'take',i}}
  },
  // Where the ones that lie about are; when all are carried, where they go.
  places:(s,d)=>{const l=s.items.filter(t=>!t.home&&!t.by);return l.length?l.map(({x,z})=>({x,z})):d.to?[{...d.to}]:[]},
  view:s=>({items:s.items.map(t=>[r1(t.x),r1(t.z),t.by,t.home?1:0]),...s.bad&&{bad:s.bad}})
}
// The nearest of a list to q that is there; B2012.
function near(list,q){let best=-1,l=Infinity;list.forEach((o,i)=>{if(o&&gap(o,q)<l){l=gap(o,q);best=i}});return best}
function lay(t,q){t.by=0;t.x=q.x;t.z=q.z}
// Places held for a time, counted here; one that nobody stands on waits. {spots:[{x,z}], n?, r, secs}
// B2109: ride: only at a standstill in this vehicle; quips done0, done1 …: said when that place is done
const hold={
  faults:d=>some(spotsBad(d.spots,d.n),!(d.r>=3)&&'r',!(d.secs>=3&&d.secs<=240)&&'secs'),
  begin:(d,{players})=>({ms:Array(count(d.n,players)).fill(0),on:Array(count(d.n,players)).fill(0),at:0}),
  tick(s,d,list,now,dt,env){
    const full=d.secs*1000,free=list.filter(q=>q.up&&(!d.ride||q.ride===d.ride&&Math.abs(q.speed||0)<1.5)),on=s.ms.map((ms,i)=>{
      const k=ms>=full?-1:free.findIndex(q=>gap(q,d.spots[i])<=d.r)
      return k<0?0:free.splice(k,1)[0].m // one player holds one place
    })
    let news=swap(s,'on',on)
    s.ms=s.ms.map((ms,i)=>{const n=on[i]?Math.min(full,ms+dt*1000):ms;if(n>=full&&ms<full){news=true;env?.quip?.('done'+i)}return n})
    s.at=now // the page counts on from here
    return {news,done:s.ms.every(ms=>ms>=full)}
  },
  // The one furthest from the players: they take the near ones.
  help(s,d,q,now,people){
    const own=s.on.indexOf(q.m);if(own>=0)return {to:d.spots[own],near:.8}
    let best=-1,l=-1;s.ms.forEach((ms,i)=>{if(ms<d.secs*1000&&!s.on[i]){const m=Math.min(...people.map(o=>gap(o,d.spots[i])));if(m>l){l=m;best=i}}})
    return best<0||l<=d.r?null:{to:d.spots[best],near:.8}
  },
  places:(s,d)=>s.ms.map((ms,i)=>ms<d.secs*1000&&{...d.spots[i],r:d.r}).filter(Boolean),
  view:(s,d)=>({ms:s.ms.map(Math.round),on:s.on,at:s.at,full:d.secs*1000})
}
// Opponents who guard a place, as in the gangs' job "Kast tagasi": more of them for more players. {at:{x,z}, n, name?}
export const wave={
  faults:d=>some(!at(d.at)&&'at',!(count(d.n,6)<=14)&&'n'),
  danger:d=>[d.at],
  begin:(d,{players,now})=>({hp:Array(count(d.n,players)).fill(J.hp),t0:now,fires:now+J.fire.gap,last:{}}),
  act(s,d,q,o,now){
    if(o.do!=='hit')return 'none'
    const k=Object.hasOwn(J.kinds,o.k)?J.kinds[o.k]:null
    if(!k||!Number.isInteger(o.i)||!(s.hp[o.i]>0))return 'none'
    if(q.chill)return 'calm'
    if(gap(q,wave.place(s,d,o.i,now))>k.range+(o.k==='shot'?15:4))return 'far'
    const tag=o.k+'#'+q.m
    if(now-(s.last[tag]??-Infinity)<k.gap*.85)return 'wait'
    s.last[tag]=now;s.hp[o.i]=Math.max(0,s.hp[o.i]-k.dmg)
    return 'ok'
  },
  tick(s,d,list,now){
    if(s.hp.every(h=>h<=0))return {news:true,done:true}
    if(now<s.fires)return {}
    s.fires=now+J.fire.gap
    const shots=[],hit=new Set()
    s.hp.forEach((h,i)=>{
      if(!(h>0)||shots.length>=J.fire.max)return
      const o=wave.place(s,d,i,now),q=list.filter(q=>aimed(q,now)&&!hit.has(q.m)&&gap(q,o)<J.fire.range).sort((a,b)=>gap(a,o)-gap(b,o))[0]
      if(q){hit.add(q.m);shots.push({to:q.m,i,dmg:J.fire.dmg})}
    })
    return {shots}
  },
  place:(s,d,i,now)=>pace(d.at,i,s.hp.length,Math.max(0,now-s.t0)/1000),
  places:(s,d)=>[{x:d.at.x,z:d.at.z}],
  foes:(s,d,now)=>s.hp.map((h,i)=>h>0&&wave.place(s,d,i,now)).filter(Boolean),
  view:s=>({hp:s.hp,t0:s.t0})
}
// Pursuers who run after the players, along the way these went, so never through a house. Over when nobody of them has been
// within `gap` m of anybody for `secs`, or everybody is at `to`. They tire, so it ends. {from:{x,z}, n, speed?, gap?, secs?, to?:{x,z,r}}
const E={speed:6.3,gap:38,least:8e3,secs:4,touch:1.9,dmg:9,every:1400,tire:25,step:1}
const escape={
  faults:d=>some(!at(d.from)&&'from',!(count(d.n,6)<=10)&&'n',!((d.speed??E.speed)<8)&&'speed',d.to&&!(at(d.to)&&d.to.r>=3)&&'to'),
  danger:d=>[d.from],
  begin:(d,{players,now})=>({t0:now,free:0,tell:0,ways:{},foes:Array.from({length:count(d.n,players)},(_,i)=>({x:d.from.x+(i%4)*1.3,z:d.from.z+Math.floor(i/4)*1.3,m:0,k:0,hit:0}))}),
  tick(s,d,list,now,dt){
    const up=list.filter(q=>q.up&&q.near&&!q.ai),tired=Math.max(0,(now-s.t0)/1000-E.tire),speed=(d.speed??E.speed)*Math.max(.3,1-tired*.02),shots=[]
    for(const m in s.ways)if(!up.some(q=>q.m===+m))delete s.ways[m]
    for(const q of up){ // the last hundred steps of each, k0: how many were let go of before them
      const w=s.ways[q.m]??={k0:0,at:[]},e=w.at.at(-1)
      if(!e||Math.hypot(e[0]-q.x,e[1]-q.z)>=E.step)w.at.push([q.x,q.z])
      while(w.at.length>100){w.at.shift();w.k0++}
    }
    for(const [i,f] of s.foes.entries()){
      let q=up.find(q=>q.m===f.m)
      if(!q){
        q=[...up].sort((a,b)=>gap(a,f)-gap(b,f))[i%Math.max(1,up.length)]
        if(!q){f.m=0;continue}
        const w=s.ways[q.m];let best=Infinity
        w.at.forEach(([x,z],k)=>{const g=Math.hypot(x-f.x,z-f.z);if(g<best){best=g;f.k=w.k0+k}})
        f.m=q.m
      }
      const w=s.ways[q.m];let left=speed*(1-i*.03)*dt
      while(left>0&&gap(f,q)>E.touch*.7){
        f.k=Math.max(f.k,w.k0)
        const [x,z]=w.at[f.k-w.k0]||[q.x,q.z],g=Math.hypot(x-f.x,z-f.z)
        if(g>left){f.x+=(x-f.x)/g*left;f.z+=(z-f.z)/g*left;break}
        f.x=x;f.z=z;left-=g
        if(f.k-w.k0>=w.at.length)break
        f.k++
      }
      if(gap(f,q)<=E.touch&&now-f.hit>=E.every&&aimed(q,now)){f.hit=now;shots.push({to:q.m,i,dmg:E.dmg})}
    }
    const clear=up.length>0&&up.every(q=>s.foes.every(f=>gap(f,q)>(d.gap??E.gap)))
    const was=s.free;s.free=clear?s.free||now:0
    const news=now>=s.tell||!was!==!s.free;if(news)s.tell=now+500
    return {news,shots,done:clear&&now-s.t0>=E.least&&now-s.free>=(d.secs??E.secs)*1000||!!d.to&&up.length>0&&up.every(q=>gap(q,d.to)<=d.to.r)}
  },
  places:(s,d)=>d.to?[{...d.to}]:[],
  foes:s=>s.foes.map(({x,z})=>({x,z})),
  view:(s,d)=>({foes:s.foes.map(f=>[r1(f.x),r1(f.z)]),free:s.free,secs:d.secs??E.secs,gap:d.gap??E.gap})
}
// Things one works at: E, then staying there for a while. {spots:[{x,z}], n?, r?, secs, verb, name}
const use={
  faults:d=>some(spotsBad(d.spots,d.n),!(d.secs>=0&&d.secs<=60)&&'secs',!d.verb&&'verb'),
  begin:(d,{players})=>({spots:Array.from({length:count(d.n,players)},()=>({by:0,at:0,done:false}))}),
  act(s,d,q,o,now){
    const t=Number.isInteger(o.i)?s.spots[o.i]:null
    if(o.do!=='use'||!t||t.done||s.spots.some(t=>t.by===q.m))return 'none'
    if(t.by)return 'taken'
    if(!onFoot(q))return 'foot'
    if(gap(q,d.spots[o.i])>(d.r??2.5)+slack)return 'far'
    t.by=q.m;t.at=now
    return 'ok'
  },
  tick(s,d,list,now,dt,env){
    let news=false
    s.spots.forEach((t,i)=>{
      if(!t.by)return
      const q=list.find(q=>q.m===t.by)
      if(!q?.up||!onFoot(q)||gap(q,d.spots[i])>(d.r??2.5)+slack){t.by=0;news=true}
      else if(now-t.at>=d.secs*1000){t.by=0;t.done=true;news=true;env?.quip?.('done'+i)} // B2111: as `hold`
    })
    return {news,done:s.spots.every(t=>t.done)}
  },
  left(s,d,q){const t=s.spots.find(t=>t.by===q.m);if(!t)return false;t.by=0;return true},
  help(s,d,q){
    const own=s.spots.findIndex(t=>t.by===q.m);if(own>=0)return {to:d.spots[own],near:1}
    const i=near(s.spots.map((t,i)=>t.done||t.by?null:d.spots[i]),q);return i<0?null:{to:d.spots[i],near:1.2,act:{do:'use',i}}
  },
  places:(s,d)=>s.spots.map((t,i)=>!t.done&&{x:d.spots[i].x,z:d.spots[i].z}).filter(Boolean),
  view:s=>({spots:s.spots.map(t=>[t.by,t.at,t.done?1:0])})
}
// Everybody says one; most voices win, between equals the one chosen first. The first voice starts the clock. The answer is
// in chose under the part's id. {id, options:[{id,text,when?}], secs?}. B2109: with a lead (a mission of somebody's own story) their voice
// alone counts and the others see it; an option with when(chose) is offered only then.
const choose={
  faults:d=>some(!d.id&&'id',!(d.options?.length>=2&&d.options.length<=4&&d.options.every(o=>o.id&&o.text))&&'options'),
  begin:(d,{chose={},lead=0})=>({votes:{},until:0,order:[],lead,no:d.options.flatMap((o,i)=>o.when&&!o.when(chose)?[i]:[])}),
  act(s,d,q,o,now){
    if(o.do!=='choose'||!Number.isInteger(o.i)||!d.options[o.i]||s.no.includes(o.i)||!q.near)return 'none'
    if(s.lead&&q.m!==s.lead)return 'owner'
    if(s.votes[q.m]===o.i)return 'none'
    s.votes[q.m]=o.i;if(!s.order.includes(o.i))s.order.push(o.i)
    s.until||=now+(d.secs??20)*1000
    return 'ok'
  },
  tick(s,d,list,now){
    const here=list.filter(q=>q.near&&!q.ai&&(!s.lead||q.m===s.lead)).map(q=>String(q.m)),said=Object.keys(s.votes)
    if(!said.length||!(now>=s.until||here.length&&here.every(m=>said.includes(m))))return {}
    const n=i=>Object.values(s.votes).filter(v=>v===i).length
    return {news:true,done:true,pick:d.options[[...s.order].sort((a,b)=>n(b)-n(a)||s.order.indexOf(a)-s.order.indexOf(b))[0]].id}
  },
  left(s,d,q){if(!(q.m in s.votes))return false;delete s.votes[q.m];return true},
  places:()=>[],view:s=>({votes:s.votes,until:s.until,...s.lead&&{lead:s.lead},...s.no.length&&{no:s.no}})
}
export const kinds={reach,carry,hold,wave,escape,use,choose,fight,sneak,chase,swap:change,blink,stray,haul,hide,answer,polite,roll,watch,aisle,ambush,tail,guard,gust,sweep,doubt,beam,salvage,flock,flood,mask,sheets,rist,lights,cellar,wake}
