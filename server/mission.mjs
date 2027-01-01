// B2011: runs the missions (public/missions.js, what one is: public/mission-rules.js, the kinds of work: mission-steps.js).
// One run a party, in party.run. The server has the only word: who takes part and where, the step, the clocks, who lies and
// who is helped up, the result. Everything is judged by its own copy of the players; a page only asks. A place counts only
// for somebody who can have come there: a jump costs the time the way would have taken (track), whoever granted it.
// B2012: the companions (minds.mjs) and the opponents (public/mission-foes.js) move by it too, over the ground of
// mind-ground.mjs; cast() is what the pages hear of them each round.
// On disk is the step a run is at (pack), never its inside: after a restart that step begins again at its checkpoint.
import {randomBytes} from 'node:crypto'
import {M,cpOf,nextPart,offWay,bandOf,reachOf} from '../public/mission-rules.js'
import {kinds} from '../public/mission-steps.js'
import {gap,onFoot} from '../public/crew-job-common.js'
import {missionOf as known} from '../public/missions.js'
import * as film from './mission-film.mjs' // B2013
import {lineOf,lineMs,T} from '../public/scene-rules.js' // B2014
import {specialLine} from './geo.mjs' // B2014
import {idOf} from '../public/special-tram.js'
import {start as startOf,parseId} from '../public/transit.js'
import {minds,note} from './minds.mjs'
import {openGround,refill} from './mind-ground.mjs'

const near0=(q,o,r)=>q.room==='city'&&gap(q,o)<=r
// keep(uid, id, {step, seen, chose}, now): a player's own checkpoint; times(uid, id): how often they did a mission;
// answers(uid, part, pick, chose) (B2110): what else is known once this was decided, {key: value} or null;
// helpBy(uid): how much faster than others they help somebody up (the perk „Viimane reisija“).
export function missionEngine({missionOf=known,keep=()=>{},batch=fn=>fn(),helpBy=()=>1,answers=()=>null,ground=openGround()}={}){
  const band=minds()
  const defOf=run=>missionOf(run.id),partOf=run=>defOf(run).steps[run.i].do[run.k],kindOf=run=>kinds[partOf(run).kind]
  const rec=(run,uid,m)=>{let r=run.who.get(uid);if(!r)run.who.set(uid,r={uid,m,in:false,seen:new Set(),conn:0,x:0,z:0,t:0,bank:2,late:0,down:0,upAt:0,help:null,hop:null,hopAt:0,from:null});r.m=m;return r}
  // Where the work is: what decides who is at the mission.
  // B2014: a step with `tram` is played aboard one that runs for them alone (special-tram.js): a new one for each try, the same
  // for the steps after it; run.off is one that they leave.
  function aboard(run,now){
    const line=defOf(run).steps[run.i].tram,on=run.tram
    if(on&&on.index===line&&on.try===run.try)return
    if(on)run.off=on.id
    if(!line){run.tram=null;return}
    const id=idOf(line,now),r=specialLine(line);run.tram={id,index:line,try:run.try,r,at:startOf(r,parseId(id).k)}
  }
  const tramOf=(run,now)=>run.tram&&{r:run.tram.r,t:now/1000-run.tram.at}
  const points=run=>{if(!run.s)return [cpOf(defOf(run),run.i)];const d=partOf(run),l=[...kindOf(run).places(run.s,d)];for(const k of ['at','to','from'])if(d[k])l.push(d[k]);return l.length?l:[cpOf(defOf(run),run.i)]}
  // Near enough to help up. Aboard the mission's tram it is the way along the aisle that counts: the places sent are of
  // a moment ago, and the tram has moved since.
  const tramMates=(run,p,q)=>!!run.tram&&p?.bus===run.tram.id&&q?.bus===run.tram.id&&!!p.stand&&!!q.stand
  const beside=(run,p,q,a,b)=>(tramMates(run,p,q)?Math.abs(p.stand.z-q.stand.z):gap(a,b))<=M.arm+M.slack
  const foes=(run,now)=>run.s?kindOf(run).foes?.(run.s,partOf(run),now)||[]:[]
  function isNear(run,q,now){
    const cp=cpOf(defOf(run),run.i);if(run.tram&&q.bus===run.tram.id)return true
    const reach=reachOf(partOf(run));return points(run).some(o=>offWay(q,cp,o)<=reach)||foes(run,now).some(o=>gap(q,o)<=M.reach)
  }
  // This player's place, by time: true when they have just jumped further than anything drives.
  function track(run,r,p,now){
    r.conn=p.id
    if(p.room!=='city')return false
    if(run.tram&&p.bus===run.tram.id){r.hop=null;r.on=p.bus;Object.assign(r,{x:p.x,z:p.z,t:now,bank:0,late:0});return false}
    if(r.hop){
      if(gap(p,r.hop)<=15||now>r.hop.until){r.hop=null;Object.assign(r,{x:p.x,z:p.z,t:now,bank:0,late:0});return false}
      if(gap(p,r)<=M.room)return false // not there yet
    }
    if(!r.t){Object.assign(r,{x:p.x,z:p.z,t:now});return false}
    const dt=Math.max(0,now-r.t)/1000,cost=gap(p,r)/M.fast
    r.bank=Math.min(Math.max(2,dt),r.bank+dt);r.t=now
    if(run.free||cost<=r.bank+M.room/M.fast){r.bank=Math.max(-M.room/M.fast,r.bank-cost);r.x=p.x;r.z=p.z;return false}
    kindOf(run).left?.(run.s,partOf(run),{m:r.m,x:r.x,z:r.z}) // what they held stays where they were
    r.late=Math.max(r.late,now)+cost*1000;r.bank=0;r.x=p.x;r.z=p.z
    return true
  }
  // The player as the kinds see them.
  const seen=(run,r,p,now)=>{
    const q={m:r.m,uid:r.uid,id:p.id,x:r.x,y:p.y,z:r.z,a:p.a,room:p.room,ride:p.ride,seat:p.seat,bus:p.bus,stand:p.stand,heli:p.heli,boat:p.boat,glide:p.glide,swimming:p.swimming,speed:p.speed,carry:p.carry,chill:p.chill,safe:p.safe,away:p.away,r}
    q.up=!r.down&&p.room==='city'&&now>=r.late&&!(p.dead>r.upAt)
    q.near=p.room==='city'&&now>=r.late&&isNear(run,q,now)
    return q
  }
  const team=(party,run,peers,now)=>{const out=[];for(const r of run.who.values())if(r.in){const p=peers.get(r.uid);if(p&&party.members.has(r.uid))out.push(seen(run,r,p,now))}return out}
  function begin(run,now,list){
    aboard(run,now)
    // B2013: the step's scene first; the step begins when it is over (tick).
    if(film.open(run,defOf(run),(list.length?list.filter(q=>q.near||q.r.down):[...run.who.values()].filter(r=>r.in).map(r=>({m:r.m}))).map(q=>q.m),now)){run.s=null;run.key=(run.key||0)+1;band.still(run);run.rev++;return}
    film.speak(run,defOf(run),now)
    run.players=Math.max(1,Math.min(6,list.filter(q=>q.near).length||run.players||1))
    run.s=opened(run,now);run.rev++
  }
  // B2014: something a character says because of what just happened. Not into other words, and not all the time; ms it takes.
  function line(run,n,q,now){
    const ms=lineMs(q.text)
    run.spoken=[...(run.spoken||[]).filter(l=>l.at<=now&&l.to>now).map(l=>({...l,to:now})),{i:run.i,k:run.k,n,at:now+100,to:now+100+ms}];run.rev++
    return ms+500
  }
  // B2352: a warning waits for the line in the air to end and goes before those that wait, which keep their turn. When it is said, is what comes back.
  function warn(run,n,q,now){
    const air=(run.spoken||[]).filter(l=>l.to>now),on=air.filter(l=>l.at<=now),at=Math.max(now,...on.map(l=>l.to+T.gap-100))+100,to=at+lineMs(q.text)
    const late=Math.max(0,to+T.gap-Math.min(...air.filter(l=>l.at>now).map(l=>l.at)))
    run.spoken=[...on,{i:run.i,k:run.k,n,at,to},...air.filter(l=>l.at>now).map(l=>({...l,at:l.at+late,to:l.to+late}))];run.rev++;return at
  }
  // who: one of theirs, when they have any.
  function quip(run,key,now,who,first=false){
    const l=partOf(run).quips?.[key];if(!l?.length||!first&&run.spoken?.some(q=>q.to>now-900))return
    const was=(run.quips??={}),may=l.map((q,n)=>!q.when||q.when(run.chose)?n:-1).filter(n=>n>=0),mine=who?may.filter(n=>l[n].who===who):[],of=mine.length?mine:may,id=run.i+'/'+run.k+'/'+key+'/'+(mine.length?who:''),n=of[(was[id]=(was[id]??-1)+1)%of.length]
    if(n===undefined)return // B2111: none for what was decided
    return (first?warn:line)(run,'quip:'+key+':'+n,l[n],now)
  }
  // The part that is on, from its beginning.
  function opened(run,now){
    const d=partOf(run)
    run.ground??=ground(defOf(run).solid,defOf(run).bare);run.since=now;run.key=(run.key||0)+1
    if(!run.k||run.try!==run.lifted){run.lifted=run.try;band.fresh(run)}
    return kinds[d.kind].begin(d,{players:run.players,now,ground:run.ground,chose:run.chose,lead:run.own?run.lead:0,...run.tram&&{tram:tramOf(run,now)},...run.fails?.i===run.i&&{ease:run.fails.n,...run.k===run.fails.k&&{kept:run.fails.keep}}})
  }
  // r is on their feet again: where they lie, or at the checkpoint.
  function raise(run,r,p,hp,now,to){
    r.down=0;r.help=null;r.upAt=now;run.rev++ // a death from before now is one the page has not heard the end of
    if(to)r.hop={x:to.x,z:to.z,until:now+10e3}
    return {to:r.uid,conn:p?.id,up:{hp,...to&&{x:to.x,z:to.z,a:to.a||0}}}
  }
  const stop=(run,result,now)=>{run.result=result;run.over=now;run.s=null;run.rev++}
  const own=(run,r)=>({step:run.i,seen:[...r.seen],chose:run.chose})
  // B2109: a mission of somebody's own story (def.owner) is kept for them alone, and is over when they leave it.
  const keeps=(run,r)=>!run.own||run.own===r.uid
  const letGo=(run,r)=>{if(run.s&&!run.result&&kindOf(run).left?.(run.s,partOf(run),{m:r.m,x:r.x,z:r.z}))run.rev++}
  const me={
    missionOf,
    // A run in party for uid; peers: uid -> player. The run, or a word why not. open: from anywhere and any mission (DEBUG).
    // kept: the starter's own checkpoint of it, to go on from. B2109: chose: what their story knows already; worker: who helps them, {name, look, profile}.
    start(party,uid,id,peers,now,{open=false,kept=null,chose={},worker=null}={}){
      const def=missionOf(id),p=peers.get(uid)
      if(!def||def.debug&&!open||!p)return 'none'
      if(party.run&&!party.run.result)return 'on'
      if(!open&&!near0(p,def.start,M.start+M.slack))return 'start'
      if(p.dead>0)return 'down'
      const all=kept?{...chose,...kept.chose}:{...chose},from=kept&&nextPart(def,kept.step,0,all),[i,k]=from||nextPart(def,0,0,chose)
      const run=party.run={run:randomBytes(9).toString('base64url'),id,i,k,try:0,start:now,t:now,players:1,s:null,who:new Map(),chose:from?all:{...chose},rev:1,result:'',over:0,again:0,lone:now,free:false,filmed:-1,...def.owner&&{own:uid},...worker&&{worker}}
      const m=party.members.get(uid).m
      for(const [who,q] of party.members){
        const o=peers.get(who)
        if(who===uid||o&&near0(o,p,M.near)&&!(o.dead>0)){const r=rec(run,who,q.m);r.in=true;track(run,r,o,now)}
      }
      if(from)for(const s of kept.seen)run.who.get(uid).seen.add(s)
      run.players=[...run.who.values()].filter(r=>r.in).length;run.lead=m
      begin(run,now,[])
      return run
    },
    // B2014: a mission that goes on from a later step: whoever is on foot and far from its checkpoint is brought there.
    bring(party,peers,now){
      const run=party.run,out=[];if(!run||run.result||run.tram)return out
      const cp=cpOf(defOf(run),run.i)
      for(const r of run.who.values()){const p=r.in&&peers.get(r.uid);if(p&&p.room==='city'&&!p.ride&&!p.seat&&!p.heli&&!p.boat&&!r.down&&gap(p,cp)>M.near)out.push(raise(run,r,p,0,now,cp))}
      return out
    },
    // A page asks for something of the part that is on.
    act(party,uid,o,peers,now){
      const run=party.run,r=run?.who.get(uid),p=peers.get(uid)
      if(!run||run.result||!run.s||run.again||!r?.in||!p)return 'none'
      if(o.run!==run.run||o.step!==run.i||o.part!==run.k)return 'step'
      const jumped=track(run,r,p,now),q=seen(run,r,p,now)
      if(jumped||now<r.late)return 'far'
      if(o.help!==undefined){
        const other=[...run.who.values()].find(x=>x.m===o.help&&x.down&&x!==r)
        if(!other||r.down)return 'none'
        if(other.help)return 'taken'
        if(!onFoot(q)&&!tramMates(run,p,peers.get(other.uid)))return 'foot'
        if(!beside(run,p,peers.get(other.uid),r,other))return 'far'
        other.help={by:r.m,at:now};run.rev++
        return 'ok'
      }
      if(!q.up)return 'down'
      const why=kindOf(run).act?.(run.s,partOf(run),q,o,now,{quip:(key,who,first)=>quip(run,key,now,who,first)})||'none'
      if(why==='ok')run.rev++
      return why
    },
    // p lies there just now (dead in its snapshot). True: it is the mission's business: no bag, no hospital, no fee.
    fell(party,uid,p,now){
      const run=party?.run,r=run?.who.get(uid)
      if(!run||run.result||!r?.in)return false
      if(r.down||p.dead<=r.upAt)return true // lies already, or has not heard yet that it is up
      if(!run.s&&!run.film||!isNear(run,{...r,bus:p.bus},now)||p.room!=='city')return false
      r.down=now;r.help=null
      for(const o of run.who.values())if(o.help?.by===r.m)o.help=null
      letGo(run,r);run.rev++
      return true
    },
    // „Mine brigaadi juurde“: into the mission, and to its checkpoint when they are not there already. {why} or {up?}.
    join(party,uid,p,now){
      const run=party.run
      if(!run||run.result)return {why:'none'}
      const r=rec(run,uid,party.members.get(uid).m),cp=cpOf(defOf(run),run.i)
      if(r.down||p.dead>0)return {why:'down'}
      if(p.room!=='city'||p.ride||p.seat||p.bus||p.heli||p.boat||p.glide||p.swimming||p.carry)return {why:'busy'}
      const close=run.s?isNear(run,p,now):gap(p,cp)<=M.reach
      if(close&&!(r.late>now)){
        if(r.in)return {why:'here'}
        r.in=true;track(run,r,p,now);run.rev++
        return {}
      }
      if(p.stars>0)return {why:'police'}
      if(now-r.hopAt<M.hop&&r.hopAt)return {why:'hop'}
      if(!defOf(run).gentle&&foes(run,now).some(o=>gap(o,cp)<M.safe))return {why:'fight'}
      r.from={x:p.x,z:p.z,a:p.a||0};r.in=true
      Object.assign(r,{x:p.x,z:p.z,t:now,hopAt:now})
      return raise(run,r,p,0,now,cp)
    },
    // Out of the mission (out), or of the party (the member is gone from it by then). Who was only brought here goes back.
    out(party,uid,p,now){
      const run=party?.run,r=run?.who.get(uid)
      if(!r)return null
      if(r.in&&!run.result){letGo(run,r);if(r.seen.size&&keeps(run,r))keep(uid,run.id,own(run,r),now)}
      const lay=r.down,from=r.from
      if(lay)r.upAt=now
      film.drop(run,r.m)
      r.in=false;r.down=0;r.help=null;r.from=null;run.rev++
      if(!party.members.has(uid))run.who.delete(uid)
      if(run.own===uid&&!run.result)stop(run,'left',now)
      if(!p||p.room!=='city')return null
      if(from)return {to:uid,conn:p.id,up:{hp:lay?M.hp.back:0,...from}}
      return lay?{to:uid,conn:p.id,up:{hp:M.hp.back}}:null
    },
    // The connection is gone; the place is kept, what they held is not.
    away(party,uid,now){const run=party?.run,r=run?.who.get(uid);if(!r?.in||run.result)return;film.drop(run,r.m);letGo(run,r);r.help=null;for(const o of run.who.values())if(o.help?.by===r.m)o.help=null;run.rev++},
    end(party,now){if(party.run&&!party.run.result)stop(party.run,'left',now)},
    // Four times a second. Out: [{to, up} | {shot} | {won: run} | {step: true} (to be saved)]; run.rev tells of news.
    tick(party,peers,now){
      const run=party.run,out=[]
      if(!run)return out
      if(run.result){if(now-run.over>M.show){party.run=null;out.push({over:true})}return out}
      const dt=Math.min(1,Math.max(0,now-run.t)/1000);run.t=now
      if(run.off){ // B2014: out of the tram that is no more, unless the next one waits
        if(!run.tram)for(const r of run.who.values()){const p=r.in&&peers.get(r.uid);if(p&&(p.bus===run.off||r.on===run.off))out.push(raise(run,r,p,0,now,cpOf(defOf(run),run.i)))}
        run.off=''
      }
      if(run.film){ // B2013: nobody lies there while it runs, and no clock but its own
        run.lone=now
        for(const r of run.who.values())if(r.in&&peers.has(r.uid)){track0(r,peers.get(r.uid),now);if(r.down)out.push(raise(run,r,peers.get(r.uid),M.hp.help,now))}
        if(film.done(run,now))begin(run,now,team(party,run,peers,now))
        return out
      }
      if(run.s)for(const r of run.who.values())if(r.in&&peers.has(r.uid)&&track(run,r,peers.get(r.uid),now))run.rev++
      if(!run.s){ // after a restart: the step begins when one of them is back
        const back=[...run.who.values()].filter(r=>r.in&&peers.has(r.uid))
        if(!back.length)return out
        for(const r of back)track0(r,peers.get(r.uid),now)
        run.players=back.length;run.lone=now;aboard(run,now);run.s=opened(run,now);run.rev++
      }
      const def=defOf(run),cp=cpOf(def,run.i),list=team(party,run,peers,now)
      // The characters: what they may use, whom they are with (the one who began, else whoever is there), who could see them.
      const env={now,dt,...run.tram&&{tram:tramOf(run,now)},ground:run.ground,say:(id,text)=>out.push({say:[id,text]}),quip:(key,who,first)=>quip(run,key,now,who,first),line:(n,q)=>line(run,n,q,now),rest:()=>Math.max(0,...(run.spoken||[]).map(q=>q.to-now))}
      const lead=(q=>q&&peers.get(q.uid))(list.find(q=>q.m===run.lead)||list.find(q=>q.near)||list[0])||null
      const eyes=list.map(q=>peers.get(q.uid)).filter(Boolean),ctx={run,now,dt,env,eyes,lead,peers,list,kind:kindOf(run),s:run.s,d:partOf(run)}
      if(bandOf(def).length&&lead){
        for(const p of eyes)note(band.trailOf(p),p)
        band.band(run,def,ctx);if(band.tick(ctx))run.rev++
      }
      const ai=band.seen(run)
      if(list.some(q=>q.near||q.r.down))run.lone=now
      if(now-run.lone>M.gone||now-run.start>M.long){
        batch(()=>{for(const r of run.who.values())if(r.seen.size&&keeps(run,r))keep(r.uid,run.id,own(run,r),now)})
        stop(run,'gone',now);return out
      }
      // Down: helped up, back at the checkpoint, or everybody and the step again.
      for(const q of list){
        const r=q.r,p=peers.get(r.uid)
        if(!r.down){
          if(r.from&&now-r.hopAt>5000&&now>=r.late&&q.room==='city'&&!r.hop&&!run.tram&&!points(run).some(o=>offWay(q,cp,o)<=M.back)&&!foes(run,now).some(o=>gap(q,o)<=M.back)){const u=me.out(party,r.uid,p,now);if(u)out.push({...u,sent:true})}
          continue
        }
        if(r.help){
          const h=list.find(o=>o.m===r.help.by)||ai.find(o=>o.m===r.help.by)
          if(!h?.up||!(onFoot(h)||tramMates(run,h,p))||!beside(run,h,p,h,r)){r.help=null;run.rev++}
          else if(now-r.help.at>=M.help/(h.ai?1:helpBy(h.uid))){out.push(raise(run,r,p,M.hp.help,now));continue}
        }
        if(!run.again&&!r.help&&now-r.down>=M.down)out.push(raise(run,r,p,M.hp.back,now,cp))
      }
      const here=list.filter(q=>q.near||q.r.down)
      if(!run.again&&here.length&&here.every(q=>q.r.down)&&!here.some(q=>q.r.help||band.helper(run,q))){run.again=now+M.lie;run.why='';run.rev++}
      if(run.again){
        if(now<run.again)return out
        run.again=0;run.try++;run.fails={i:run.i,k:run.k,keep:run.keep,n:run.fails?.i===run.i?run.fails.n+1:1};run.keep=undefined
        // B2014: a step that was lost: whoever is on foot and far, also one the police let go across the town, is
        // brought back to its checkpoint; not with the police behind them.
        for(const q of list)if(q.r.down||run.why&&onFoot(q)&&!(peers.get(q.uid)?.stars>0)&&gap(q,cp)>M.home)out.push(raise(run,q.r,peers.get(q.uid),q.r.down?M.hp.back:0,now,cp))
        ;[,run.k]=nextPart(def,run.i,0,run.chose);begin(run,now,here.map(q=>({...q,near:true})))
        return out
      }
      const d=partOf(run),t=kindOf(run).tick(run.s,d,[...list,...ai],now,dt,env)||{}
      for(const s of t.shots||[])out.push({shot:{i:s.i,dmg:s.dmg,...s.how&&{how:s.how},to:list.find(q=>q.m===s.to)?.id}})
      if(t.news)run.rev++
      for(const b of t.bring||[]){const q=list.find(q=>q.m===b.m&&!q.r.down);if(q)out.push(raise(run,q.r,peers.get(q.uid),0,now,b.to))} // B2394
      if(t.lost){run.again=now+M.lie+1500;run.why=t.lost;run.keep=t.keep;run.rev++;return out} // B2014
      if(!t.done)return out
      if(t.pick){run.chose[d.id]=t.pick;if(run.own)Object.assign(run.chose,answers(run.own,d.id,t.pick,run.chose))}
      const next=nextPart(def,run.i,run.k+1,run.chose)
      if(!next||next[0]!==run.i){
        for(const q of list){
          if((q.near||q.r.down)&&!q.away){q.r.seen.add(run.i);q.r.from=null}
          if(q.r.down)out.push(raise(run,q.r,peers.get(q.uid),M.hp.help,now))
        }
        if(!next){stop(run,'won',now);out.push({won:run});return out}
        ;[run.i,run.k]=next
        batch(()=>{for(const r of run.who.values())if(r.in&&r.seen.size&&keeps(run,r))keep(r.uid,run.id,own(run,r),now)})
        out.push({step:true})
        // B2109: a step at another hour and place: whoever is on foot is there at once.
        if(def.steps[run.i].bring)for(const q of list)if(onFoot(q)&&q.near)out.push(raise(run,q.r,peers.get(q.uid),0,now,cpOf(def,run.i)))
      }else [run.i,run.k]=next
      begin(run,now,list)
      return out
    },
    // B2013: a page's word about the scene; whether this player is in one just now (nobody may hurt them).
    film(party,uid,o,now){const run=party.run,r=run?.who.get(uid);return !!r?.in&&!run.result&&film.word(run,r.m,o,now)},
    filming(party,uid){const run=party?.run,r=run?.film&&run.who.get(uid);return !!r?.in&&run.film.who.includes(r.m)},
    // How many steps the mission had as it was played.
    of:run=>defOf(run).steps.filter(s=>!s.when||s.when(run.chose)).length,
    // B2012: where everybody is that is not a player, for the pages: only the rows that changed, all of them every two seconds.
    cast(party,now){
      const run=party.run
      if(!run||run.result||!run.s&&!run.film)return null
      const rows=[...band.cast(run),...run.s&&kindOf(run).cast?.(run.s,partOf(run))||[]] // a scene: the companions alone, standing
      if(!rows.length&&!run.told?.size)return null
      if(run.toldKey!==run.key){run.toldKey=run.key;run.round=0}
      const all=run.round++%8===0,was=run.told||new Map(),next=new Map(),c=[]
      for(const l of rows){const t=JSON.stringify(l);next.set(l[0],t);if(all||was.get(l[0])!==t)c.push(l)}
      run.told=next
      return !c.length&&!all?null:{k:run.run+'/'+run.key,t:now,c,...all&&{all:1}}
    },
    // Whom to send it to: who takes part.
    inside:party=>[...party.run?.who.values()||[]].filter(r=>r.in).map(r=>r.uid),
    // Every step of a player, for the companions' way (server/msg/position.mjs).
    stepped:p=>band.stepped(p),
    refill,
    // What the pages of the party hear.
    view(party,now=party.run?.t){
      const run=party.run
      if(!run)return null
      const d=!run.result&&run.s?partOf(run):null
      return {run:run.run,id:run.id,step:run.i,part:run.k,try:run.try,start:run.start,players:run.players,chose:run.chose,...run.own&&{lead:run.lead},...run.worker&&{worker:run.worker},result:run.result,over:run.over,again:run.again,...run.again&&run.why&&{why:run.why},...!run.result&&run.tram&&{tram:run.tram.id},
        ...run.film&&!run.result&&{film:film.filmView(run.film,now)},...!run.result&&run.spoken?.length&&{talk:film.talkView(run,now)},
        ...d&&{s:kindOf(run).view(run.s,d),go:kindOf(run).places(run.s,d).map(({x,z,r})=>[Math.round(x*10)/10,Math.round(z*10)/10,r||0])},
        who:[...run.who.values()].filter(r=>party.members.has(r.uid)).map(r=>({m:r.m,in:r.in,...r.down&&{down:r.down},...r.help&&{help:r.help}}))}
    },
    pack(party){
      const run=party.run
      return run&&!run.result?{run:run.run,id:run.id,i:run.i,start:run.start,chose:run.chose,film:run.filmed,...run.own&&{own:run.own},...run.worker&&{worker:run.worker},who:[...run.who.values()].map(r=>({uid:r.uid,in:r.in,seen:[...r.seen]}))}:null
    },
    unpack(o,party,now){
      const def=o&&missionOf(o.id),at=def&&Number.isInteger(o.i)&&nextPart(def,o.i,0,o.chose||{})
      if(!at)return null
      const run={run:o.run,id:o.id,i:at[0],k:at[1],try:0,start:o.start,t:now,players:1,s:null,who:new Map(),chose:o.chose||{},rev:1,result:'',over:0,again:0,lone:now,free:false,filmed:o.film??at[0],...o.own&&{own:o.own,lead:party.members.get(o.own)?.m||0},...o.worker&&{worker:o.worker}}
      for(const q of o.who||[]){const m=party.members.get(q.uid);if(m){const r=rec(run,q.uid,m.m);r.in=!!q.in;r.seen=new Set(q.seen)}}
      return run
    },
    // A DEBUG server only (dev/mission.mjs, the phone's list): another step, no opponents, no clock on the way.
    test(party,o,peers,now){
      const run=party.run
      if(!run||run.result)return
      const list=team(party,run,peers,now)
      if(o.free!==undefined)run.free=o.free===true
      if(Number.isInteger(o.step)){const at=nextPart(defOf(run),o.step,0,run.chose);if(at){[run.i,run.k]=at;run.film=null;run.filmed=-1;begin(run,now,list)}}
      if(o.clear===true&&run.s?.hp?.length)run.s.hp=run.s.hp.map(()=>0)
      if(Number.isInteger(o.part)&&defOf(run).steps[run.i].do[o.part]){run.k=o.part;run.film=null;begin(run,now,list)}
    }
  }
  const track0=(r,p,now)=>Object.assign(r,{conn:p.id,x:p.room==='city'?p.x:r.x,z:p.room==='city'?p.z:r.z,t:now,bank:0,late:0})
  return me
}
