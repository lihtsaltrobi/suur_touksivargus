// B2379: the sea ice of the game, one for everybody: when it lies, how thick it is, its cracks and holes, and whether the road over it is
// open. The page only draws what is said here and hears how far its own ice has bent. What a driver does to the ice is worked out from the
// server's own copy of where they are, four times a second, so nobody can say that it held. The rules: public/ice-rules.js (any ice) and
// public/ice-road-rules.js (the road Rohuküla–Heltermaa). Kept in memory: after a restart the ice is whole again and as thick as its winter is old.
import {lay,lies,within,bend,burden,stageOf,steps,holeOf,bears,LAST} from '../public/ice-rules.js'
import * as R from '../public/ice-road-rules.js'
import {shownSeason,dateAt,seasonMs} from '../public/calendar-rules.js'
import {holdSeason} from '../public/weather-station-rules.js'
import {vehicles} from '../public/motion.js'
import {seatOf} from '../public/seats.js'

const TOP=70 // cracks that are kept, and as many holes as a third of it
// When the winter that is now began and when it is known to end, by the climate (server/climate.mjs); null when it is none.
export function winterOf(climate,now){
  if(shownSeason(climate,now)!=='winter')return null
  const own=climate?.chosen?.season==='winter'&&climate.chosen.until>now?climate.chosen:null,date=dateAt(now)
  const since=date.season==='winter'?date.next-seasonMs:own.until-holdSeason
  const until=date.season==='winter'?date.next:dateAt(own.until).season==='winter'?dateAt(own.until).next:own.until
  return {since,until}
}
// players(): of the city; rides(): the room's entries; sea(x,z): open water in summer; sink(id,v): one on the bottom; all(o), near(x,z,r,o), to(p,o): who is told.
export function iceKeeper({climate,players,rides=()=>({}),sea=()=>true,sink=()=>{},all=()=>{},near=()=>{},to=()=>{}}){
  const s=lay({...R.sheet}),ice={since:0,until:0},who=new Map(),left=new Map()
  let road={open:false,why:'suvi',next:0,limit:0,cm:0},gone=0,serial=1,second=0,slow=0,wish=null
  const crackView=c=>({i:c.i,x:c.x,z:c.z,a:c.a,step:c.step}),holeView=h=>({i:h.i,x:h.x,z:h.z,r:h.r,at:h.at})
  const view=()=>({sheet:s.id,on:s.on,cracks:s.cracks.map(crackView),holes:s.holes.map(holeView),road})
  const round=v=>Math.round(v*100)/100
  function crack(x,z,a,step,now){
    // One that is there already goes on growing.
    let c=s.cracks.find(c=>Math.hypot(c.x-x,c.z-z)<5)
    if(c){if(c.step>=step){c.at=now;return c}c.step=step;c.at=now}
    else{c={i:serial++,x:round(x),z:round(z),a:round(a),step,at:now};s.cracks.push(c);if(s.cracks.length>TOP)drop([s.cracks.shift().i])}
    s.changes++;all({sheet:s.id,crack:crackView(c)});return c
  }
  const drop=list=>{if(list.length){s.changes++;all({sheet:s.id,gone:list})}}
  function hole(x,z,t,now){
    if(s.holes.length>TOP/3)drop([s.holes.shift().i])
    const h={i:serial++,x:round(x),z:round(z),r:round(holeOf(t)),at:now};s.holes.push(h);s.changes++;all({sheet:s.id,hole:holeView(h)});return h
  }
  function clear(){for(const p of players())if(who.has(p.id))off(p.id,p)
    s.cracks=[];s.holes=[];who.clear();left.clear();s.changes++}

  // The winter comes and goes by the climate; a sudden end still leaves the ice for `thaw`.
  function weather(now){
    const w=wish?.winter!==undefined?wish.winter:winterOf(climate(now),now)
    if(w){if(!ice.since)ice.since=Math.max(w.since,gone);ice.until=w.until}
    else if(ice.since&&ice.until>now)ice.until=now
    if(ice.since&&now>=ice.until+R.thaw){
      // What still stands there goes down with it: whoever was on it has been told for the whole of that time.
      if(s.on)for(const [id,v] of standing())sink(id,{...v,sank:now})
      ice.since=0;gone=now;clear()
    }
    const on=!!ice.since&&now-ice.since>=R.freeze
    const cm=on?Math.round(R.thickness(Math.min(now,ice.until)-ice.since)):0,sick=now>ice.until||s.cracks.filter(c=>c.step>1).length>=6
    const o={...R.opening(now,ice,climate(now)?.weather),cm,limit:on?bears(cm,sick):0,...wish?.road}
    const fresh=on!==s.on||['open','why','limit','cm'].some(k=>o[k]!==road[k])||Math.abs(o.next-road.next)>15e3
    s.on=on;s.thick=cm
    if(fresh){road=o;all(view())}
  }
  function* standing(){
    const here=new Set(),values=rides();for(const p of players())here.add(p.id)
    for(const key in values){
      if(!key.startsWith('ride:'))continue
      const v=values[key],id=key.slice(5)
      if(!v||v.sank||v.deck||here.has(v.owner)||!vehicles[v.type]||!within(s,v.x,v.z)||!lies(v.x,v.z))continue
      if(sea(v.x,v.z))yield [id,v]
    }
  }
  // One that somebody left on the ice: it groans, cracks and goes down, in some two and a half minutes.
  function alone(now){
    const there=new Set()
    for(const [id,v] of standing()){
      const t=R.tonnes(v.type,vehicles);if(t<.5)continue
      there.add(id);const since=left.get(id)??(left.set(id,now),now),age=(now-since)/1000,heavy=t>road.limit?4:1
      if(age*heavy>150){hole(v.x,v.z,t,now);left.delete(id);sink(id,{...v,sank:now})}
      else if(age*heavy>45)crack(v.x,v.z,v.a||0,age*heavy>125?3:age*heavy>85?2:1,now)
    }
    for(const id of left.keys())if(!there.has(id))left.delete(id)
  }
  const cause={rate:0,cap:1,why:''}
  function drive(p,r,now,dt){
    const t=r.t,q=R.locate(p.x,p.z,r.q),moved=Math.hypot(p.x-r.x,p.z-r.z)
    r.hold+=dt
    if(r.hold>=.5){
      const v=moved/r.hold*3.6
      if(v>420)return off(p.id,p) // put somewhere else
      // The heading along the way, and the seams it came over.
      const s0=r.s;r.v=v;if(Math.abs(q.s-s0)>1)r.dir=Math.sign(q.s-s0)
      for(const m of R.seams)if((m.s-s0)*(m.s-q.s)<0&&Math.abs(Math.abs(q.d)-R.off(q.s))<R.LANE.half+4){
        const hit=R.jolt(v,t);if(!hit)continue
        r.strain=Math.min(Math.max(.95,r.strain),r.strain+hit);r.why='pragu';if(hit>.5)crack(p.x,p.z,p.a||0,1,now)
      }
      for(const c of s.cracks)if(c.step>1&&Math.hypot(c.x-p.x,c.z-p.z)<9&&!r.met.has(c.i)){r.met.add(c.i);r.strain=Math.min(Math.max(.9,r.strain),r.strain+.05*c.step*burden(t));r.why=r.why||'auk'}
      r.x=p.x;r.z=p.z;r.s=q.s;r.hold=0;if(r.from===undefined)r.from=q.s<600?0:q.s>R.length-600?1:null,r.at=now
      if(r.from!==null&&(r.from?q.s<90:q.s>R.length-90)&&q.far<60){const took=(now-r.at)/1000;to(p,{crossed:{to:r.from?0:1,took:Math.round(took),kmh:Math.round((R.length-700)/took*3.6)}});r.from=null}
      else if(r.from===null&&(q.s<90||q.s>R.length-90))r.from=q.s<90?0:1,r.at=now
      else if(r.from!==null&&(r.from?q.s>R.length-120:q.s<120))r.at=now
    }
    r.still=r.v<3?r.still+dt:0
    r.gap=Infinity
    for(const o of who.values())if(o!==r&&o.t>=.5&&o.dir===r.dir&&Math.abs(o.q.d-q.d)<14){const g=(o.s-r.s)*r.dir;if(g>0&&g<r.gap)r.gap=g}
    r.d=q.d;r.far=q.far;R.causes(r,road.limit,cause)
    if(cause.rate>0)r.why=cause.why
    const was=r.stage
    if(r.due){
      if(now<r.due.at)return
      hole(r.due.x,r.due.z,t,now);r.due=null;r.strain=.72;r.stage=2;r.breaks++
      return tell(p,r,now)
    }
    r.strain=bend(r.strain,cause.rate,dt,cause.cap);if(!r.strain){r.why='';r.breaks=0}
    r.stage=stageOf(r.strain)
    const a=p.a||0
    if(r.stage>was){
      if(r.stage===1)near(p.x,p.z,500,{groan:{x:round(p.x),z:round(p.z)}})
      if(r.stage===2)crack(p.x,p.z,a,1,now)
      if(r.stage===3){
        // The first time the ice gives there is time to be gone; whoever goes on as before meets the next holes before them.
        const open=steps.open*(r.breaks>1?.35:r.breaks?.65:1),on=r.breaks>1?r.v/3.6*open:0
        const x=p.x-Math.sin(a)*on,z=p.z-Math.cos(a)*on
        crack(x,z,a,3,now);r.due={x,z,at:now+open*1000}
      }
    }else if(r.stage===2&&r.strain>.8&&!r.grown){r.grown=true;crack(p.x,p.z,a,2,now)}
    if(r.strain<steps.crack)r.grown=false
    if(r.stage!==was||now-r.told>700&&(r.strain>.02||r.shown))tell(p,r,now)
  }
  // Out of the car, or ashore: the page hears that nothing bends under it any more.
  function off(id,p){const r=who.get(id);who.delete(id);if(p&&r?.shown)to(p,{me:{strain:0,stage:0,why:'',gap:0}})}
  function tell(p,r,now){r.told=now;r.shown=r.strain>.02;to(p,{me:{strain:round(r.strain),stage:r.stage,why:r.why,gap:r.gap<R.law.apart?Math.round(r.gap):0}})}
  function tick(now,dt=.25){
    if(now-second>=1000){second=now;weather(now)}
    if(!s.on)return
    const here=new Set()
    for(const p of players()){
      if(!p.ride||seatOf(p)||!within(s,p.x,p.z)||p.y>s.level+1.4||!vehicles[p.ride])continue
      let r=who.get(p.id)
      if(!lies(p.x,p.z)||!sea(p.x,p.z)){if(r&&!r.due)off(p.id,p);else if(r)here.add(p.id);if(!r?.due)continue}
      if(!r||r.type!==p.ride){r={type:p.ride,t:R.tonnes(p.ride,vehicles),x:p.x,z:p.z,s:0,d:0,q:{s:0,d:0,far:0},v:0,still:0,hold:0,dir:0,gap:Infinity,strain:0,stage:0,why:'',told:0,breaks:0,met:new Set(),due:null,from:undefined};r.s=R.locate(p.x,p.z,r.q).s;who.set(p.id,r)}
      here.add(p.id);drive(p,r,now,dt)
    }
    for(const [id,r] of who)if(!here.has(id)){if(r.due){hole(r.due.x,r.due.z,r.t,now)}let q=null;for(const p of players())if(p.id===id)q=p;off(id,q)}
    if(now-slow>=2000){
      slow=now;alone(now)
      const out=[]
      s.cracks=s.cracks.filter(c=>{if(now-c.at<LAST.crack)return true;out.push(c.i);return false})
      // No hole freezes over the head of somebody in it.
      s.holes=s.holes.filter(h=>{if(now-h.at<LAST.hole)return true;for(const p of players())if(Math.hypot(p.x-h.x,p.z-h.z)<h.r+2)return true;out.push(h.i);return false})
      drop(out)
    }
  }
  return {tick,view,get road(){return road},get ice(){return ice},sheet:s,who,crack,hole,
    // For tests and the checks in dev/: {winter: {since, until} or null, road: {…}, clear, crack: [x,z,step], hole: [x,z,t]}.
    wish(o,now){
      if(o.winter!==undefined||o.road!==undefined)wish={...wish,...'winter' in o&&{winter:o.winter||null},...'road' in o&&{road:o.road||undefined}}
      if(o.off)wish=null
      if(o.winter){gone=0;ice.since=0} // laid anew, as old as it is said to be
      if(o.clear)clear()
      if(Array.isArray(o.crack))crack(+o.crack[0],+o.crack[1],+o.crack[3]||0,o.crack[2]|0||1,now)
      if(Array.isArray(o.hole))hole(+o.hole[0],+o.hole[1],+o.hole[2]||1.5,now)
      if(o.gone){ice.until=now-R.thaw-1;weather(now)}
      weather(now);if(o.clear)all(view())
    }}
}
