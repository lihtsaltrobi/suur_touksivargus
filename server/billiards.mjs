// B2184: the billiard tables people play at in their homes. The game is public/billiards/rules.js; here is one of it for each table, from the first who
// opens a game until nobody sits at it, kept for everybody in the home (p.home, server/msg/homelock.mjs). The server works each shot out itself (sim.js),
// so a page sends only the way and the strength, and what it shows is checked against what is kept here. Nothing is staked and nothing is paid: of a
// finished game only the lifetime count of wins stays (table billiards).
//   {billiard:{hello:true,was:[ids]}}     the page is in: every table of the home and one's own count; `was`: its connections before, whose seats are its own
//   {billiard:{k,o:{…}}}                  k the table (use-rules.js keyOf), o as in rules.js act()
//   {billiard:{k,aim:[a,p,x,y]}}          how one is aiming, for the others in the room; not kept
// Answers: {billiard:{k,t}} to everybody in the home when a table changes, {billiard:{all,wins}} to a hello, {billiard:{no}} to who asked for what cannot be.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {empty,act,tick,leave,view,idle,seatOf,player,GRACE} from '../public/billiards/rules.js'
import {parse} from '../public/plugins/home/use-rules.js'

export const MOST=4 // tables with a game in one home
export function billiardBook(path=':memory:'){
  const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'billiards',['CREATE TABLE IF NOT EXISTS billiards(who TEXT PRIMARY KEY, wins INTEGER NOT NULL, npc INTEGER NOT NULL)'])
  const one=db.prepare('SELECT wins,npc FROM billiards WHERE who=?'),add=db.prepare('INSERT INTO billiards(who,wins,npc) VALUES (?,?,?) ON CONFLICT(who) DO UPDATE SET wins=wins+excluded.wins,npc=npc+excluded.npc')
  return {of:who=>({...(who&&one.get(who)||{wins:0,npc:0})}),won(who,npc){if(who)add.run(who,npc?0:1,npc?1:0)}}
}
export function billiards(w,{book=billiardBook(),rand=Math.random,fault=()=>{}}={}){
  const homes=new Map(),aimed=new WeakMap() // tag -> Map k -> game
  const near=tag=>[...w.peers].filter(([,q])=>q.home===tag),keyFor=p=>p.uid||'p'+p.id
  const say=(tag,o)=>{for(const [s] of near(tag))w.send(s,{billiard:o})}
  function show(tag,k,t){
    if(t.done){t.done=false;if(t.won!==null)for(const q of t.seats)if(q.side===t.won){book.won(q.uid,t.mode==='npc');for(const [s,p] of near(tag))if(p.id===q.id)w.send(s,{billiard:{wins:book.of(q.uid)}})}}
    say(tag,{k,t:view(t)})
    if(idle(t)){const all=homes.get(tag);all?.delete(k);if(!all?.size)homes.delete(tag)}
  }
  return {
    hello(p,s,was){
      const all=homes.get(p.home),mine=keyFor(p),old=Array.isArray(was)&&was.length<7?was:[]
      if(all)for(const [k,t] of all){
        // Back under a new connection: at once where the page names its old one, else when that is no longer here.
        const q=seatOf(t,mine);if(q?.id===p.id)q.gone=0;if(!q||q.id===p.id||!old.includes(q.id)&&near(p.home).some(([,o])=>o.id===q.id))continue
        q.id=p.id;q.gone=0;t.rev++;say(p.home,{k,t:view(t)})
      }
      w.send(s,{billiard:{all:all?[...all].map(([k,t])=>[k,view(t)]):[],wins:book.of(p.uid)}})
    },
    ask(p,s,m,now){
      const tag=p.home,{k,o}=m;if(!tag||parse(k)?.use!=='billiard')return
      let all=homes.get(tag),t=all?.get(k);const who=keyFor(p),seat=t&&seatOf(t,who)
      if(seat&&seat.id!==p.id)return // another page of the same player
      if(Array.isArray(m.aim)){
        const a=m.aim;if(!t||t.st!=='aim'||player(t)!==seat||!seat||a.length!==4||!a.every(Number.isFinite)||now-(aimed.get(p)||0)<120)return
        aimed.set(p,now);for(const [c,q] of near(tag))if(q!==p)w.send(c,{billiard:{k,aim:a.map(Math.round)}});return
      }
      if(!t){if(!o?.open)return;if(all?.size>=MOST)return w.send(s,{billiard:{k,no:'Siin kodus mängitakse juba neljas lauas'}});t=empty()}
      const r=act(t,{key:who,id:p.id,name:p.name},o,now,rand)
      if(r.why)return w.send(s,{billiard:{k,no:r.why,t:view(t)}})
      if(!r.ok)return
      const q=seatOf(t,who);if(q)q.uid=p.uid
      if(!all)homes.set(tag,all=new Map());all.set(k,t);show(tag,k,t)
    },
    // p is out of the home. A lost connection: the seat waits a little, the clock of the turn does not. Its door, or put out by the owner: up from the
    // table at once, and no win for who stays: nobody wins by locking the door.
    left(p,tag,now=Date.now()){
      const here=[...w.peers.values()].includes(p)
      for(const [k,t] of [...homes.get(tag)||[]]){const q=seatOf(t,keyFor(p));if(!q||q.id!==p.id)continue;if(!here){q.gone=now;continue}leave(t,q.key,now,rand);t.done=false;show(tag,k,t)}
    },
    // The owner has changed the furniture: a table that is not there any more has no game.
    changed(tag,keys){const all=homes.get(tag);if(all)for(const [k,t] of [...all])if(!keys.has(k)){t.seats=[];t.st='lobby';t.mode=null;t.rev++;show(tag,k,t)}},
    tick(now){
      for(const [tag,all] of homes)for(const [k,t] of all)try{
        let did=false;for(const q of [...t.seats])if(q.gone&&now-q.gone>GRACE)did=leave(t,q.key,now,rand)||did
        if(tick(t,now,rand)||did)show(tag,k,t)
      }catch(e){fault(e);all.delete(k)}
    },
    games:tag=>homes.get(tag),get size(){return homes.size}
  }
}
