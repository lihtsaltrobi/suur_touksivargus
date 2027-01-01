// B2346: how long everybody has played (public/playtime-rules.js says what counts), a row for each player and day of Tallinn. Kept in memory and
// written once a minute, all in one go, and when the server stops. Rows are added to and never set: a server that is about to stop and the one
// that takes over may both write. Nothing was kept before the first day here, so the time is told with that date.
//   play_day   who, day (whole days of Tallinn since 1.1.1970), ms
//   play_open  who lets others see theirs (only asked while the rules say 'choice')
import {migrate} from './migrate.mjs'
import {dayOf,mondayOf,others,shownTo} from '../public/playtime-rules.js'

export const LOOK=60e3
export function playStore(db,{mode=others,batch=null}={}){
  migrate(db,'playtime',[`
    CREATE TABLE play_day(who TEXT NOT NULL, day INTEGER NOT NULL, ms INTEGER NOT NULL, PRIMARY KEY(who,day)) WITHOUT ROWID;
    CREATE TABLE play_open(who TEXT PRIMARY KEY) WITHOUT ROWID`])
  const S={
    add:db.prepare('INSERT INTO play_day(who,day,ms) VALUES (?,?,?) ON CONFLICT(who,day) DO UPDATE SET ms=ms+excluded.ms'),
    sum:db.prepare('SELECT COALESCE(SUM(ms),0) al,COALESCE(SUM(CASE WHEN day>=? THEN ms END),0) week,COALESCE(SUM(CASE WHEN day=? THEN ms END),0) today FROM play_day WHERE who=?'),
    first:db.prepare('SELECT MIN(day) day FROM play_day'),
    open:db.prepare('SELECT 1 FROM play_open WHERE who=?'),show:db.prepare('INSERT OR IGNORE INTO play_open(who) VALUES (?)'),hide:db.prepare('DELETE FROM play_open WHERE who=?')
  }
  const all=fn=>{
    if(batch)return batch(fn)
    db.exec('BEGIN IMMEDIATE');try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
  }
  const live=new Map() // day -> who -> ms not written yet
  let from=S.first.get().day,next=0
  function save(){
    if(!live.size)return
    all(()=>{for(const [day,m] of live)for(const [who,ms] of m)S.add.run(who,day,Math.round(ms))})
    live.clear() // only after it is in the file: a write that failed is tried again a minute later
  }
  const waiting=(who,day)=>live.get(day)?.get(who)||0
  const seen=who=>mode==='choice'&&!!S.open.get(who)
  function view(who,now){
    const day=dayOf(now),week=mondayOf(day),r=S.sum.get(week,day,who),o={today:r.today+waiting(who,day),week:r.week,all:r.al,from:Math.min(from??day,day)}
    for(const [d,m] of live){const ms=m.get(who)||0;o.all+=ms;if(d>=week)o.week+=ms}
    return {...o,...mode!=='nobody'&&{mode,...mode==='choice'&&{open:seen(who)}}}
  }
  return {
    // ms of everybody in who, which has each player once.
    play(who,ms,now){
      if(!(ms>0))return
      const day=dayOf(now);let m
      for(const id of who){m??=live.get(day)||live.set(day,new Map()).get(day);m.set(id,(m.get(id)||0)+ms)}
      if(m)from??=day
      if(now>=next){next=now+LOOK;save()}
    },
    view,save,
    // For others to read: ms in all, or undefined when it is not theirs to see.
    of(who,now){return shownTo(mode,false,seen(who))?view(who,now).all:undefined},
    show(who,on){if(mode==='choice')(on?S.show:S.hide).run(who)},
    close(){save()}
  }
}
