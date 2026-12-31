// B2117: "30 päeva kohvriga" (public/kohver-rules.js) as the server plays it: the week's run, one for each player and with the same prices
// for all, and a practice run with its own. Both are kept in the graffiti database, so a closed page goes on where it was. The page
// never gets the seed: only today's prices, whom one met and what is being said. No purse is touched.
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {migrate} from './migrate.mjs'
import * as K from '../public/kohver-rules.js'

export function kohverKeeper(path=':memory:',{seed}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'kohver',[`CREATE TABLE IF NOT EXISTS kohver_run(who TEXT NOT NULL, week INTEGER NOT NULL, name TEXT NOT NULL, over INTEGER NOT NULL DEFAULT 0, score INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL, PRIMARY KEY(who,week)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS kohver_week(week INTEGER PRIMARY KEY, seed TEXT NOT NULL)`])
  const one=db.prepare('SELECT data FROM kohver_run WHERE who=? AND week=?'),put=db.prepare('INSERT INTO kohver_run(who,week,name,over,score,data) VALUES (?,?,?,?,?,?) ON CONFLICT(who,week) DO UPDATE SET name=excluded.name,over=excluded.over,score=excluded.score,data=excluded.data')
  const top=db.prepare('SELECT who,name,score FROM kohver_run WHERE week=? AND over=1 ORDER BY score DESC,name LIMIT 10'),place=db.prepare('SELECT COUNT(*) n FROM kohver_run WHERE week=? AND over=1 AND score>?')
  const seedRow=db.prepare('SELECT seed FROM kohver_week WHERE week=?'),addSeed=db.prepare('INSERT OR IGNORE INTO kohver_week(week,seed) VALUES (?,?)')
  const random=()=>seed||randomBytes(9).toString('hex')
  // The week's prices are drawn when its first player comes, not worked out from the date: nobody can count them ahead.
  const seedOf=week=>{let r=seedRow.get(week);if(!r){addSeed.run(week,random());r=seedRow.get(week)}return r.seed}
  const PRACTICE=0
  const read=(who,week)=>{const r=one.get(who,week);if(!r)return null;try{return JSON.parse(r.data)}catch{return null}}
  const save=(who,week,name,s)=>put.run(who,week,name,s.over?1:0,K.score(s),JSON.stringify(s))
  function seen(s){
    if(!s)return null
    const {seed:_,moves:__,...open}=s
    if(open.meet?.k==='politsei')open.meet={...open.meet,cost:K.bribe(s)}
    if(open.meet?.k==='konkurent')open.meet={...open.meet,cost:Math.round(K.worth(s)*.08)}
    const said=[];for(let d=Math.max(1,s.day-2);d<=s.day;d++){const r=K.rumour(s.seed,d);if(r&&r.day>=s.day)said.push(r)}
    return {...open,board:s.over?{}:K.board(s),said,load:K.load(s),score:K.score(s),news:s.over?[]:Object.keys(K.goods).flatMap(g=>{const e=K.eventOf(s.seed,s.day,s.at,g);return e?[{g,e}]:[]})}
  }
  const table=(who,week)=>top.all(week).map(r=>({name:r.name,score:r.score,...r.who===who&&{you:true}}))
  return {
    view(who,now){
      const week=K.weekOf(now),mine=read(who,week)
      return {week,ends:(week+1)*7*864e5+4*864e5-2*36e5,run:seen(mine),practice:seen(read(who,PRACTICE)),top:table(who,week),last:table(who,week-1).slice(0,3),...mine?.over&&{rank:place.get(week,K.score(mine)).n+1}}
    },
    start(who,name,practice,now){
      const week=practice?PRACTICE:K.weekOf(now)
      if(!practice&&read(who,week))return {error:'Selle nädala mäng on sul juba käes'}
      save(who,week,name,K.fresh(practice?random():seedOf(week)));return {did:'algus'}
    },
    // A move in one of the two; score: the finished week's run, for the shared board.
    act(who,name,practice,move,now){
      const week=practice?PRACTICE:K.weekOf(now),s=read(who,week);if(!s)return {error:'Alusta enne mängu'}
      const r=K.act(s,move);if(r.error)return r
      save(who,week,name,s);return {...r,...s.over&&!practice&&{score:K.score(s)}}
    },
    close(){db.close()}
  }
}
