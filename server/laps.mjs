// B1631 (docs/architecture-review.md step 12, part 3): the race's lap time measured by the server. Before this the shared
// board took the browser's lap ({scores:{put:{game:'race-<track>',value}}}, plugins/race/index.js) as long as it was within
// the game's bounds (scores-rules.js: 3 s to 10 min), so any page could post a 3-second lap.
//
// The server follows every racer's own positions in the race room (the ones the leap guard let through, position.mjs) with
// the race's own gate rules (plugins/race/laps.js progress: the eight gates in order, facing the right way round) and the
// room's race (values.start, track, round). A lap is the time between two crossings of the start line, the first one from
// the start signal, on the server's clock.
//
// LAPS_SERVER (modeOf):
//   shadow (default)  the board takes the page's lap as before; the server compares it with its own lap of that track (the
//                     newest one not yet used, measured in the last LATE ms) and logs the difference (lap-diff, one line a
//                     minute per kind: none = no such lap, fast = the page's lap shorter than the server's by more than the
//                     slack, slow = longer); lap-shadow summary every 10 minutes and at shutdown.
//   on                a race lap goes on the board only as the server's own lap: the page's value is replaced by it, and a
//                     put with no lap of the server's is refused. Pages need no change (older pages too).
//   off               as before.
// B1633: a racer's finish (its last lap done) is told once per race to onFinish(p, values, now): server/minigames.mjs takes
// the race's places and prizes from it.
import {track,progress,fresh,gateCount,finished} from '../public/plugins/race/laps.js'
import {log,throttle} from './log.mjs'

export const modeOf=env=>env==='on'||env==='off'?env:'shadow'
export const LATE=15000,KEEP=6
// How far a page's lap may be from the server's and still agree: the positions' pace and the network's delay.
export const slack=v=>Math.max(400,v*.03)
const RACE='race'

export function lapKeeper({mode='shadow',diffLog=throttle(60000),onFinish=()=>{}}={}){
  const recs=new WeakMap()
  const counts={mode,laps:0,finishes:0,puts:0,used:0,refused:0,shadow:{puts:0,agree:0,diffs:{}},errors:0}
  let reported=''
  const me={
    counts,mode,
    // A position of p (position.mjs, after the leap guard), with the race room's values. Returns the lap it completed, or null.
    pos(p,values,now){
      if(mode==='off')return null
      // Out of a running race the gates start again (the laps measured stay for the board's put that follows).
      if(p.room!==RACE||!Number.isFinite(values?.start)||now<values.start){const r=recs.get(p);if(r)r.key='';return null}
      const t=track(values.track),key=[values.start,values.round||0,t.id].join()
      let r=recs.get(p)
      if(!r||r.key!==key){
        const old=r?.laps||[]
        recs.set(p,r={key,run:fresh(),since:values.start,laps:old})
      }
      const next=progress(t,r.run,{x:p.x,z:p.z,a:p.a})
      if(next===r.run)return null
      r.run=next
      if(next.passed>1&&(next.passed-1)%gateCount===0){
        const lap={game:'race-'+t.id,value:now-r.since,at:now}
        r.since=now
        r.laps.push(lap);if(r.laps.length>KEEP)r.laps.shift()
        counts.laps++
        if(finished(t,next)&&next.passed-1===t.laps*gateCount){counts.finishes++;onFinish(p,values,now)}
        return lap
      }
      return null
    },
    // A board put of p: the value the board takes (the server's lap with LAPS_SERVER=on), or null to refuse it.
    put(p,game,value,now){
      if(mode==='off'||typeof game!=='string'||!game.startsWith('race-'))return value
      const r=recs.get(p),i=r?r.laps.findLastIndex(l=>l.game===game&&!l.used&&now-l.at<=LATE):-1,lap=i>=0?r.laps[i]:null
      if(mode==='on'){
        counts.puts++
        if(!lap){counts.refused++;return null}
        lap.used=true;counts.used++
        return lap.value
      }
      counts.shadow.puts++
      const kind=!lap?'none':value<lap.value-slack(lap.value)?'fast':value>lap.value+slack(lap.value)?'slow':''
      if(lap)lap.used=true
      if(!kind){counts.shadow.agree++;return value}
      counts.shadow.diffs[kind]=(counts.shadow.diffs[kind]||0)+1
      diffLog.hit('warn','lap-diff',{conn:p.id,name:p.name||undefined,game,kind,client:Math.round(value),server:lap?.value,mode},'lap-diff:'+kind)
      return value
    },
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t
      log('info','lap-shadow',{...counts,shadow:JSON.stringify(counts.shadow)})
      return true
    },
    guard(fn,fallback=null){
      try{return fn()}
      catch(e){counts.errors++;diffLog.hit('error','lap-error',{error:String(e?.message||e).slice(0,120)},'lap-error');return fallback}
    }
  }
  return me
}
