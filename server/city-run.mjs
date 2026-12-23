// B1942: the city run's keeper (public/run-rules.js). The page asks to join; the starts, the way (every gate in order),
// the hurdles gone round and the time are the server's, from the positions the leap guard let through. A finish goes on the
// shared board as the server's own time, and the best one's trace is kept as the ghost everybody runs against.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as R from '../public/run-rules.js'

export const GAME='run-park'
// The trace of the best run: one row, small (run-rules.js trace).
export function ghostBook(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'run-ghosts',['CREATE TABLE IF NOT EXISTS run_ghosts(game TEXT PRIMARY KEY, who TEXT NOT NULL, name TEXT NOT NULL, time INTEGER NOT NULL, at INTEGER NOT NULL, trace TEXT NOT NULL)'])
  const one=db.prepare('SELECT * FROM run_ghosts WHERE game=?')
  const put=db.prepare('INSERT INTO run_ghosts(game,who,name,time,at,trace) VALUES (?,?,?,?,?,?) ON CONFLICT(game) DO UPDATE SET who=excluded.who,name=excluded.name,time=excluded.time,at=excluded.at,trace=excluded.trace')
  let best
  const read=()=>{
    const r=one.get(GAME);if(!r)return null
    try{const trace=JSON.parse(r.trace);return R.validTrace(trace)?{who:r.who,name:r.name,time:r.time,trace}:null}catch{return null}
  }
  return {
    get best(){return best===undefined?best=read():best},
    keep(who,name,time,trace,now){
      if(this.best&&this.best.time<=time||!R.validTrace(trace))return false
      put.run(GAME,who,name,time,now,JSON.stringify(trace));best={who,name,time,trace}
      return true
    },
    close:()=>db.close()
  }
}

// tell(p,obj) sends to one player; put(p,ms,now) puts a time on the shared board and returns its view; near(p,text) says
// something to those around.
export function runKeeper({ghosts,tell,put=()=>({}),near=()=>{}}){
  const heats=new Map(),mine=new Map()
  let serial=0
  const fit=p=>p.room==='city'&&!p.ride&&!p.seat&&!p.bus&&!p.heli&&!p.boat&&!p.glide&&!p.swimming&&!p.dead
  const list=h=>[...h.runners.values()].map(r=>({id:r.p.id,name:r.p.name,next:r.run.next,time:r.time||0,out:r.out||undefined}))
  const show=h=>{const heat={id:h.id,at:h.at,runners:list(h)};for(const r of h.runners.values())if(mine.get(r.p)===r)tell(r.p,{heat})}
  function drop(r,why){
    r.out=true;mine.delete(r.p);r.at=null
    if(why)tell(r.p,{out:why})
    show(r.heat)
  }
  function finish(r,now){
    const {p,run,heat}=r,time=Math.round(now-heat.at)+run.round*R.hurdle.penalty,before=ghosts.best
    r.time=time
    const board=put(p,time,now)
    // A ghost of a run with a penalty would come in before its own time.
    if(p.uid&&!run.round&&!r.long)ghosts.keep(p.uid,p.name,time,R.pack(r.trace),now)
    const order=R.ranking(list(heat))
    mine.delete(p)
    tell(p,{heat:{id:heat.id,at:heat.at,runners:list(heat)}})
    tell(p,{done:{time,round:run.round,place:order.findIndex(q=>q.id===p.id)+1,of:order.length,best:r.best??null,mine:board.mine?.value??null,rank:board.mine?.rank??null,
      record:before?{name:before.name,time:before.time}:null,first:!!board.first}})
    show(heat)
  }
  return {
    heats,
    of:p=>mine.get(p)||null,
    // best: this player's own best so far, for the comparison at the end.
    join(p,now,best=null){
      if(mine.has(p))return
      if(!fit(p)||R.gap(p,R.start)>R.gather)return tell(p,{error:'Tule jalgsi kaare juurde'})
      let h=[...heats.values()].find(h=>R.open(h,now))
      if(h)h.at=R.joined(h,now)
      else{
        h={id:++serial,opened:now,at:now+R.waits.first,runners:new Map()};heats.set(h.id,h)
        near(p,p.name+' ootab linnajooksule · start '+R.waits.first/1000+' s pärast Hirvepargis')
      }
      const r={p,heat:h,run:R.fresh(),best,at:null,seen:now,trace:[],began:false}
      h.runners.set(p,r);mine.set(p,r)
      const g=ghosts.best
      tell(p,{ghost:g?{name:g.name,time:g.time,trace:g.trace,own:g.who===p.uid}:null,best})
      show(h)
    },
    leave(p,why=''){const r=mine.get(p);if(r)drop(r,why)},
    // Every position of a runner.
    pos(p,now){
      const r=mine.get(p)
      if(!r)return
      const at={x:p.x,y:p.y,z:p.z},was=r.at,ms=now-r.seen
      r.seen=now
      if(!fit(p))return drop(r,p.dead?'Linnajooks jäi pooleli':'Linnajooks katkes: joostakse jalgsi')
      if(now<r.heat.at){r.at=at;return}
      if(was&&R.tooFar(was,at,ms))return drop(r,'Linnajooks katkes: hüppasid rajalt ära')
      r.at=at
      if(!r.began){
        if(R.gap(at,R.start)>R.gather)return drop(r,'Start läks ilma sinuta')
        if(!R.behind(at))return // too far ahead at the signal: back behind the line first
        r.began=true;r.gate=r.heat.at
      }
      const t=now-r.heat.at,last=r.trace.at(-1)
      const step=was?R.advance(r.run,was,at):{gate:false,hurdle:null},over=r.run.next>=R.gates
      if(over||!last||t-last[0]>=R.trace.every){if(r.trace.length<R.trace.most)r.trace.push([t,at.x,at.y,at.z]);else r.long=true}
      if(step.hurdle?.round)tell(p,{round:r.run.round})
      if(!step.gate)return
      if(now-r.gate<R.soonest(r.run.next-1))return drop(r,'Linnajooks katkes: nii kiiresti ei jookse keegi')
      r.gate=now
      if(!over)return show(r.heat)
      if(t<R.least)return drop(r,'Linnajooks katkes: nii kiiresti ei jookse keegi')
      finish(r,now)
    },
    // Starts nobody runs any more go; who stands still for minutes is out.
    tick(now){
      for(const h of heats.values()){
        for(const r of h.runners.values())if(mine.get(r.p)===r&&now-h.at>R.slowest)drop(r,'Linnajooksu aeg sai läbi')
        if(![...h.runners.values()].some(r=>mine.get(r.p)===r)&&(now>h.at||[...h.runners.values()].every(r=>r.out)))heats.delete(h.id)
      }
    }
  }
}
