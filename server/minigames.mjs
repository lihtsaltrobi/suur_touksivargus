// B1633 (docs/architecture-review.md step 12, part 2): the money minigames by the server's rules. Before this each game's
// state was room state its pages wrote whole (server/state.mjs checked only arena's shape) and each page paid itself its
// prize: duel €30 to the page that read itself as the winner, arena €20 when its team's score went up, ctf 10 a capture and
// 40 a round, blocks 10 a point and 40 a match, race 50/20/10 by the page's own place. Any page could write a winner or a
// score, and any page could pay itself.
//
// The server now checks every write to these rooms against the game's own transitions:
//   duel    only next() (a new match of two players in the room, a forfeit when a fighter left, cleared when both left) and
//           knock() (a round to the other fighter; the match at WINS). A knock is written by the knocked fighter itself, or
//           by its opponent within HIT ms of a hit on it the server relayed. The winner comes only from those two.
//   arena   the score goes +1 for one team with the round, only by that round's own event: the knocked-out player's own
//           write (its team loses the point) or, alone in the room, a bot knockout for its own team; a round runs out (+1,
//           no score) only at its end. A multiplayer knockout without a hit on the writer the server saw (or, in blocks, a
//           block slammed into it) is noted (unhit).
//   blocks  as arena, to GOAL points: the match won (scores back to 0, won) only by the point that reaches GOAL; no timeout.
//   ctf     a flag is taken only by the writer and only the other team's; dropped only by its carrier; a flag someone
//           present carries is not sent home by anyone else. A capture (+1, last) only by the carrier of the other team's
//           flag with its own flag at home; the round (won, scores back to 0) only by the capture that reaches GOAL.
//           A capture far from the writer's stand as the server has it is noted (far).
//   race    a write leaves the other racers' done and laps alone (a new race, a changed start or round, resets them);
//           the places come from the server's own gates and finish times (server/laps.mjs) and the rivals' fixed pace.
//
// Each game has its mode (modesOf: GAMES_SERVER for all, DUEL_SERVER, ARENA_SERVER, CTF_SERVER, BLOCKS_SERVER and
// RACE_SERVER for one; on, shadow or off, default shadow):
//   shadow (default)  every write goes through as before; one the rules do not explain is counted and logged
//                     (<game>-diff, one line a minute per kind). The server works out each prize itself and compares it
//                     with what the pages pay themselves (a page's earn of the game's reason): a page prize the server has
//                     no prize for within GRACE (kind prize), or a server prize no page took within OWED (unpaid), is a diff.
//   on                a write the rules do not explain is refused whole (<game>-refused) and the writer gets the room's
//                     state back (retry), so its page shows the server's. The server pays each prize once per round and
//                     winner with money.earn (the reason's caps of earn-rules.js) to a page that says it can (who games:1,
//                     told {games:{on:[...]}}): it drops its own earn for those games. A page from before pays itself as
//                     before (legacy); the transitions are checked all the same. The winner's tabs hear the purse and
//                     {games:{paid:{game,n}}} (n 0: the caps refused it).
//   off               none of this, as before.
// The race needs the server's laps (LAPS_SERVER not off); without them it is off.
import {knock,PAUSE,AFTER} from '../public/plugins/duel/rules.js'
import {GOAL as flagGoal,RETURN,REACH,flag,stand} from '../public/plugins/ctf/rules.js'
import {track,rivals,pace,field} from '../public/plugins/race/laps.js'
import {prizes} from '../public/earn-rules.js'
import {log,throttle} from './log.mjs'

// B1941: Klotsisõda's match is server/blocks.mjs now; a page from before keeps its old arena, to five points.
export const blockGoal=5
export const GAMES=['duel','arena','ctf','blocks','race']
export const modeOf=v=>v==='on'||v==='off'?v:'shadow'
export const modesOf=(env=process.env)=>Object.fromEntries(GAMES.map(g=>{
  const own=env[g.toUpperCase()+'_SERVER']
  return [g,modeOf(own!==undefined&&own!==''?own:env.GAMES_SERVER)]
}))
// SLACK: ms a page's clock and the network may put a time it writes off the server's; HIT: ms a hit counts for a knock;
// GRACE: ms a page's prize may come before the server's own; OWED: ms a server prize waits for the page's (shadow);
// FAR: metres a capture may be from the stand on the server's positions.
export const SLACK=5000,HIT=4000,GRACE=5000,OWED=60000,FAR=REACH+8
const json=v=>JSON.stringify(v??null)
const scores=v=>Array.isArray(v)&&v.length===2?v:[0,0]
// A player's team in a team room: the room's teams, else every other member (the pages' own rule).
export const teamOf=(v,id,members)=>v.teams?.[id]??members.indexOf(id)%2
const ok=(kind,more={})=>({ok:true,kind,...more})
const bad=why=>({ok:false,kind:'bad',why})
// Two objects equal but for the times in keys, which may differ by SLACK.
function alike(a,b,times){
  if(!a||!b||typeof a!=='object'||typeof b!=='object')return false
  for(const k of times)if(!(Math.abs(a[k]-b[k])<=SLACK))return false
  const strip=o=>JSON.stringify(Object.keys(o).sort().filter(k=>!times.includes(k)).map(k=>[k,o[k]]))
  return strip(a)===strip(b)
}

// The rules: c = {p (the writer), before, after (the room's values), members (ids in the room, sorted), now, hitBy(by, on)}.
// Each returns {ok, kind, why?, note?, prizes?: [{id, n, key}]} where key names the round the prize is for.
export const rules={
  duel(c){
    const d0=c.before.duel??null,d1=c.after.duel??null,{now,members:m}=c,id=c.p.id
    if(json(d0)===json(d1))return ok('same')
    const live=!!d0&&!d0.winner
    if(d1===null)return live&&!d0.pair.some(x=>m.includes(x))?ok('gone'):bad('clear')
    if(typeof d1!=='object'||!Array.isArray(d1.pair))return bad('shape')
    // A new match: two players in the room, nothing won yet, once the last one is over.
    if(d1.round===0&&d1.winner===null&&d1.done===0&&json(d1.wins)==='{}'&&Object.keys(d1).length===6&&Number.isFinite(d1.start)){
      const [a,b]=d1.pair
      if(d1.pair.length!==2||a===b||!m.includes(a)||!m.includes(b))return bad('pair')
      if(live||d0&&now<d0.done+AFTER-SLACK)return bad('match')
      if(Math.abs(d1.start-(now+PAUSE))>SLACK)return bad('time')
      return ok('match')
    }
    if(!live||json(d1.pair)!==json(d0.pair))return bad(d1.winner?'winner':'shape')
    // A forfeit: the fighter who stayed wins when the other has left the room.
    const stay=d1.winner
    if(d1.forfeit===true&&d0.pair.includes(stay)&&alike(d1,{...d0,winner:stay,done:now+AFTER,forfeit:true},['done'])){
      if(!m.includes(stay)||d0.pair.every(x=>m.includes(x)))return bad('forfeit')
      return ok('forfeit',{prizes:[{id:stay,n:prizes.duel}]})
    }
    // A knockout: the knocked fighter's own write, or its opponent's right after a hit the server saw.
    for(const loser of d0.pair){
      const e=knock(d0,loser,now)?.duel
      if(!e||!alike(d1,e,e.winner?['done']:['start']))continue
      const by=d0.pair.find(x=>x!==loser)
      if(now<d0.start-SLACK)return bad('early')
      if(id!==loser&&!(id===by&&c.hitBy(by,loser)))return bad('knock')
      return ok(id===loser?'knock':'knock-hit',e.winner?{prizes:[{id:e.winner,n:prizes.duel}]}:{})
    }
    return bad(d1.winner&&d1.winner!==d0.winner?'winner':'shape')
  },
  arena:c=>points(c,{goal:Infinity,timeout:true,point:prizes.arena}),
  blocks:c=>points(c,{goal:blockGoal,timeout:false,point:prizes.blocks.point,match:prizes.blocks.match}),
  ctf(c){
    const b=c.before,a=c.after,id=c.p.id,m=c.members,now=c.now,t=teamOf(b,id,m)
    for(const k of [0,1]){
      const f0=b['f'+k],f1=a['f'+k]
      if(json(f0)===json(f1))continue
      const was=flag(f0,m,now)
      if(f1?.by!==undefined){if(f1.by!==id||k===t||was.by!==undefined&&was.by!==id)return bad('flag');continue} // taken
      if(f1&&typeof f1==='object'){if(f0?.by!==id)return bad('flag');continue} // dropped by its carrier
      if(f1==null){if(f0?.by!==undefined&&f0.by!==id&&m.includes(f0.by))return bad('flag');continue} // home
      return bad('flag')
    }
    const s0=scores(b.scores),s1=scores(a.scores),r0=b.round||0,r1=a.round||0
    if(json(a.last)===json(b.last)&&json(a.won)===json(b.won)&&json(s0)===json(s1)&&r0===r1)return ok('flags')
    // A capture: the writer carried the other team's flag, its own was at home, the capture names it.
    const own=flag(b['f'+t],m,now)
    if(flag(b['f'+(1-t)],m,now).by!==id)return bad('capture')
    if(!own.home&&!(own.t&&now-own.t>=RETURN-SLACK))return bad('capture')
    if(a.last?.by!==id||a.last.team!==t||!(Math.abs(a.last.t-now)<=SLACK))return bad('capture')
    const n=s0[t]+1,at=stand(t),far=Math.hypot(c.p.x-at.x,c.p.z-at.z)>FAR?{note:'far'}:{}
    const team=m.filter(x=>teamOf(b,x,m)===t)
    if(n<flagGoal){
      const want=[...s0];want[t]=n
      if(json(s1)!==json(want)||r1!==r0||json(a.won)!==json(b.won))return bad('score')
      return ok('capture',{...far,prizes:team.map(x=>({id:x,n:prizes.ctf.capture}))})
    }
    if(json(s1)!=='[0,0]'||r1!==r0+1||a.won?.team!==t||!(Math.abs(a.won.t-now)<=SLACK))return bad('score')
    return ok('round',{...far,prizes:team.flatMap(x=>[{id:x,n:prizes.ctf.capture},{id:x,n:prizes.ctf.round,also:true}])})
  },
  race(c){
    const b=c.before,a=c.after,id=String(c.p.id)
    if(a.start!==b.start||(a.round||0)!==(b.round||0))return ok('arm')
    for(const k of ['done','laps']){
      const x=b[k]||{},y=a[k]||{}
      for(const key of new Set([...Object.keys(x),...Object.keys(y)]))if(key!==id&&json(x[key])!==json(y[key]))return bad('other')
    }
    return ok(json(a.done)!==json(b.done)||json(a.laps)!==json(b.laps)?'own':'same')
  }
}
// Arena and blocks: a point for one team with the round, by the knocked-out player of the other team or a solo bot knockout.
function points(c,{goal,timeout,point,match}){
  const b=c.before,a=c.after,m=c.members,s0=scores(b.scores),s1=scores(a.scores),r0=b.round||0,r1=a.round||0
  const wonNew=json(a.won)!==json(b.won)
  if(r1===r0&&json(s0)===json(s1)&&!wonNew)return ok('same')
  if(r1!==r0+1)return bad('round')
  if(json(s0)===json(s1)&&!wonNew)return timeout&&c.now>=(b.end||0)-SLACK?ok('timeout'):bad(timeout?'early':'round')
  // The team that scored: one +1, or (blocks) the match won with the scores back to 0.
  const one=[0,1].filter(k=>s1[k]===s0[k]+1&&s1[1-k]===s0[1-k])
  const w=wonNew?a.won?.team:one[0]
  if(w!==0&&w!==1)return bad('score')
  if(wonNew&&(json(s1)!=='[0,0]'||s0[w]+1<goal||!(Math.abs(a.won.t-c.now)<=SLACK)))return bad('score')
  if(!wonNew&&(one.length!==1||s1[w]>=goal))return bad('score')
  const t=teamOf(b,c.p.id,m),solo=m.length===1&&m[0]===c.p.id
  if(!(t===1-w||solo&&t===w))return bad('score')
  // Several in the room: the knockout should follow a hit on the writer the server relayed, or (blocks) a block slammed
  // into it (noted, not refused).
  const slammed=Object.keys(b).some(k=>/^b\d+$/.test(k)&&b[k]?.hit===c.p.id)
  const unhit=!solo&&!slammed&&!m.some(x=>x!==c.p.id&&c.hitBy(x,c.p.id))?{note:'unhit'}:{}
  const team=m.filter(x=>teamOf(b,x,m)===w)
  return ok(solo?'bot':'knockout',{...unhit,prizes:team.map(x=>wonNew?{id:x,n:match}:{id:x,n:point})})
}

// money: server/money.mjs store; tell(uid, state): the purse to that identity's tabs; send(p, o): to a player's socket;
// members(room): the ids in a room, sorted; peer(id): the player of a connection id, or null.
export function gamesKeeper({modes=modesOf({}),money=null,tell=()=>{},send=()=>{},members=()=>[],peer=()=>null,diffLog=throttle(60000)}={}){
  const per=()=>({writes:0,ok:{},refused:{},diffs:{},notes:{},prizes:0,euros:0,capped:0,legacy:0,owed:0,agree:0,unpaid:0,page:0})
  const counts={modes:{...modes},games:Object.fromEntries(GAMES.map(g=>[g,per()])),errors:0}
  const bump=(o,k)=>{o[k]=(o[k]||0)+1}
  const caps=new WeakMap()
  const hits=new Map() // victim id -> [{by, at}] in a game room
  const rounds=new Map() // game -> serial of its rounds on this server (a duel's match, another game's scoring write)
  const paid=new Map() // game:round:uid -> when
  const owed=[] // shadow (and pages from before): {uid, game, n, at} the server would pay
  const claims=[] // shadow: {uid, game, n, at, p} a page paid itself, waiting GRACE for the server's prize
  const finishes=new Map() // race key -> Map id -> finish time on the server's clock
  const armed=new Map() // race key -> players in the room when it was armed
  let reported=''
  const on=g=>modes[g]==='on'
  const hitBy=(by,on,now)=>(hits.get(on)||[]).some(h=>h.by===by&&now-h.at<=HIT)
  const roundOf=g=>rounds.get(g)||0
  function diff(game,p,why,extra={}){
    bump(counts.games[game].diffs,why)
    diffLog.hit('warn',game+'-diff',{conn:p?.id,name:p?.name||undefined,why,...extra,mode:modes[game]},game+'-diff:'+why)
  }
  // A prize the rules gave: paid by the server (on, a page that can take it) or noted for the page's own (shadow, legacy).
  function award(game,id,n,key,now){
    const q=peer(id),c=counts.games[game]
    if(!q?.uid||!(n>0))return
    const k=game+':'+key+':'+q.uid+':'+n
    if(paid.has(k))return
    paid.set(k,now)
    if(on(game)&&caps.get(q)===true){
      const st=money?.earn(q.uid,n,now,game)
      if(st){c.prizes++;c.euros+=n;tell(q.uid,st);send(q,{games:{paid:{game,n}}})}
      else{c.capped++;diffLog.hit('warn',game+'-capped',{conn:q.id,name:q.name||undefined,n},game+'-capped');send(q,{games:{paid:{game,n:0}}})}
      return
    }
    if(on(game))c.legacy++
    // The page pays itself: matched with its own earn (it may have come first).
    const i=claims.findIndex(x=>x.uid===q.uid&&x.game===game&&x.n===n&&now-x.at<=GRACE)
    if(i>=0){claims.splice(i,1);c.agree++;return}
    owed.push({uid:q.uid,game,n,at:now});c.owed++
  }
  const me={
    counts,modes,
    authoritative:(p,game)=>on(game)&&caps.get(p)===true,
    // The who of a connection: games:1 says its page takes the server's prizes. Returns the hello, or null.
    hello(p,capable){
      caps.set(p,capable===true)
      const list=GAMES.filter(on)
      return capable===true&&list.length?{on:list}:null
    },
    // A hit the server relayed in a game room (server/msg/hits.mjs event): by hit the player with id on.
    hit(p,on,now){
      if(!GAMES.includes(p.room)||!Number.isSafeInteger(on)||on===p.id)return
      const list=(hits.get(on)||[]).filter(h=>now-h.at<=HIT)
      list.push({by:p.id,at:now});hits.set(on,list.slice(-8))
    },
    // A write to a game room (world.mjs change, before it is applied): null when not a game's (or off), else the verdict;
    // drop: refuse it (on).
    judge(p,room,before,after,now){
      if(!GAMES.includes(room)||modes[room]==='off')return null
      const c=counts.games[room],m=members(room)
      c.writes++
      const v=rules[room]({p,before:before||{},after:after||{},members:m,now,hitBy:(by,on)=>hitBy(by,on,now)})
      v.game=room
      if(room==='race'&&v.kind==='arm')v.armed={key:raceKey(after||{}),n:m.length}
      if(v.note){bump(c.notes,v.note);diff(room,p,v.note)}
      if(v.ok){bump(c.ok,v.kind);return v}
      if(on(room)){
        bump(c.refused,v.why)
        diffLog.hit('warn',room+'-refused',{conn:p.id,name:p.name||undefined,why:v.why},room+'-refused:'+v.why)
        return {...v,drop:true}
      }
      diff(room,p,v.why)
      return v
    },
    // The verdict's write was applied: its prizes awarded, once per round and winner. A duel's round is its match (a new
    // match starts one); in the other games each scoring write is a round of its own. A race's arming keeps how many were
    // in the room, which caps the rivals' count against a forged racers.
    commit(v,p,now){
      if(!v?.ok)return
      const g=v.game
      if(v.armed){armed.set(v.armed.key,v.armed.n);if(armed.size>64)armed.delete(armed.keys().next().value)}
      if(g==='duel'?v.kind==='match':v.prizes?.length)rounds.set(g,roundOf(g)+1)
      for(const x of v.prizes||[])award(g,x.id,x.n,roundOf(g)+(x.also?':round':''),now)
    },
    // A racer's finish as the server's laps saw it (server/laps.mjs): its place among the players who finished before and
    // the rivals (their fixed pace from the start), and the prize of that place.
    finish(p,values,now){
      if(modes.race==='off')return
      const key=raceKey(values)
      let list=finishes.get(key)
      if(!list){finishes.set(key,list=new Map());for(const [k,l] of finishes)if(now-Math.max(0,...l.values())>1800e3)finishes.delete(k)}
      if(list.has(p.id))return
      list.set(p.id,now)
      const t=track(values.track),racers=Math.max(1,Math.min(values.racers||1,armed.get(key)??Infinity))
      const count=Math.max(0,Math.min(rivals.length,field-racers))
      const faster=[...list.values()].filter(x=>x<now).length+Array.from({length:count},(_,i)=>values.start+paceOf(t,i,racers+i)*1000).filter(x=>x<now).length
      const place=faster+1,n=prizes.race[place-1]||0
      bump(counts.games.race.ok,'finish')
      if(n)award('race',p.id,n,key,now)
      return {place,n}
    },
    // A page paid itself a prize (server/msg/money.mjs, before the purse takes it): why the reason, d the euros.
    earned(p,why,d,now){
      if(!GAMES.includes(why)||modes[why]==='off'||!p.uid)return
      const c=counts.games[why]
      c.page++
      // A page that takes the server's prizes does not pay itself one.
      if(on(why)&&caps.get(p)===true)return diff(why,p,'page',{claim:d})
      const i=owed.findIndex(x=>x.uid===p.uid&&x.game===why&&x.n===d&&now-x.at<=OWED)
      if(i>=0){owed.splice(i,1);c.agree++;return}
      claims.push({uid:p.uid,game:why,n:d,at:now,p:{id:p.id,name:p.name}})
    },
    // Claims nobody's prize matched within GRACE and prizes no page took within OWED are differences; old rounds go.
    sweep(now){
      for(let i=claims.length-1;i>=0;i--)if(now-claims[i].at>GRACE){const x=claims.splice(i,1)[0];diff(x.game,x.p,'prize',{claim:x.n})}
      for(let i=owed.length-1;i>=0;i--)if(now-owed[i].at>OWED){const x=owed.splice(i,1)[0];counts.games[x.game].unpaid++;diff(x.game,null,'unpaid',{n:x.n})}
      for(const [k,at] of paid)if(now-at>3600e3)paid.delete(k)
      for(const [k,list] of hits)if(!list.some(h=>now-h.at<=HIT))hits.delete(k)
    },
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t
      log('info','games-shadow',{modes:JSON.stringify(modes),...Object.fromEntries(GAMES.map(g=>[g,JSON.stringify(counts.games[g])])),errors:counts.errors})
      return true
    },
    // A test server: the counters.
    test(){return {counts}},
    guard(fn,fallback=null){
      try{return fn()}
      catch(e){counts.errors++;diffLog.hit('error','games-error',{error:String(e?.message||e).slice(0,120)},'games-error');return fallback}
    }
  }
  return me
}
export const raceKey=v=>[v.start,v.round||0,track(v.track).id].join()
const paces=new Map()
// A rival's race time in seconds: rival i in grid slot.
function paceOf(t,i,slot){
  const k=t.id+':'+i+':'+slot
  if(!paces.has(k))paces.set(k,pace(t,rivals[i].skill,-8-Math.floor(slot/2)*7).finish)
  return paces.get(k)
}
