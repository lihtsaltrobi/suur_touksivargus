// B2184: the poker tables at home (home-tables.mjs) with the evening of public/home-poker/rules.js, beside the casino's (casino-poker.mjs), which it does not
// touch. The counters are worth nothing and are nobody's: no chips, no money, nothing that goes from one player to another. The server deals; a page gets
// only the cards its player may see (view). Of a finished evening only the lifetime count of evenings won stays (table home_poker).
import {DatabaseSync} from 'node:sqlite'
import {randomInt} from 'node:crypto'
import {migrate} from './migrate.mjs'
import {homeTables,homeField} from './home-tables.mjs'
import {empty,act,tick,leave,view,idle,GRACE} from '../public/home-poker/rules.js'

export const MOST=2
export function pokerBook(path=':memory:'){
  const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'home_poker',['CREATE TABLE IF NOT EXISTS home_poker(who TEXT PRIMARY KEY, won INTEGER NOT NULL)'])
  const one=db.prepare('SELECT won FROM home_poker WHERE who=?'),add=db.prepare('INSERT INTO home_poker(who,won) VALUES (?,1) ON CONFLICT(who) DO UPDATE SET won=won+1')
  return {of:who=>who&&one.get(who)?.won||0,won(who){if(who)add.run(who)}}
}
// guest(p): p is on a visit; the evening is the host's to open.
export const homePoker=(w,{book=pokerBook(),rand=()=>randomInt(2**40)/2**40,fault,guest=()=>false}={})=>homeTables(w,{field:'homepoker',use:'poker',most:MOST,full:'Siin kodus mängitakse juba kahes lauas',rand,fault,
  game:{empty,act,tick,leave,view,idle,GRACE},book,won:t=>t.seats.filter(q=>q.n===t.won&&q.bot===undefined),refuse:p=>guest(p)?'Pokkeriõhtu avab pererahvas':''})
export const pokerField=homeField('homepoker')
