// B2184: the billiard tables at home (home-tables.mjs) with the game of public/billiards/rules.js. The server works each shot out itself (sim.js), so a page
// sends only the way and the strength, and what it shows is checked against what is kept here. Nothing is staked and nothing is paid: of a finished game
// only the lifetime count of wins stays (table billiards).
//   {billiard:{k,aim:[a,p,x,y]}}          how one is aiming, for the others in the room; not kept
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {homeTables,homeField} from './home-tables.mjs'
import {empty,act,tick,leave,view,idle,player,GRACE} from '../public/billiards/rules.js'

export const MOST=4 // tables with a game in one home
export function billiardBook(path=':memory:'){
  const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'billiards',['CREATE TABLE IF NOT EXISTS billiards(who TEXT PRIMARY KEY, wins INTEGER NOT NULL, npc INTEGER NOT NULL)'])
  const one=db.prepare('SELECT wins,npc FROM billiards WHERE who=?'),add=db.prepare('INSERT INTO billiards(who,wins,npc) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET wins=wins+excluded.wins,npc=npc+excluded.npc')
  return {of:who=>({...(who&&one.get(who)||{wins:0,npc:0})}),won(who,npc){if(who)add.run(who,npc?0:1,npc?1:0)}}
}
export function billiards(w,{book=billiardBook(),rand,fault}={}){
  const aimed=new WeakMap()
  return homeTables(w,{field:'billiard',use:'billiard',most:MOST,full:'Siin kodus mängitakse juba neljas lauas',rand,fault,game:{empty,act,tick,leave,view,idle,GRACE},
    book:{of:book.of,won:(who,t)=>book.won(who,t.mode==='npc')},won:t=>t.won===null?[]:t.seats.filter(q=>q.side===t.won),
    extra({p,m,t,seat,now,others,to}){
      if(!Array.isArray(m.aim))return false
      const a=m.aim;if(!t||t.st!=='aim'||player(t)!==seat||!seat||a.length!==4||!a.every(Number.isFinite)||now-(aimed.get(p)||0)<120)return true
      aimed.set(p,now);for(const [c] of others())to(c,{k:m.k,aim:a.map(Math.round)});return true
    }})
}
export const billiardField=homeField('billiard',o=>o.aim?.1:1)
