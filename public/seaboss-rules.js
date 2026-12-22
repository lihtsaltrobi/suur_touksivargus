// B890: the sea boss. Merekarvane Kapten Kõuts (made up, a pirate tomcat) escapes from the
// fictional Aegna saarevangla every two hours at :30 and circles the bay north of Linnahall.
// Pure rules shared by the server, the game and the tests: schedule, path, hits, the split.
import {landings} from './boat-rules.js'

export const boss={name:'Merekarvane Kapten Kõuts',short:'Kapten Kõuts',hp:3000,len:8*60000,every:2*3600000,at:30*60000,
  show:60000,pool:900,near:500, // near: metres within which the bar is wide (B1749)
  gun:{dmg:6,gap:150,range:140},ram:{dmg:120,gap:2500,range:14,speed:6},
  // Slow water-cannon balls: visible for the whole flight, so a sailor can steer away.
  shot:{gap:3500,range:170,flight:2600,radius:7,dmg:18,max:3}}
// Everyone meets at the Linnahall quay, where the boats are.
export const meet={x:landings[0].step.x,z:landings[0].step.z,name:landings[0].name}
// His circle in the bay, ~2 km north of the quay, and where he comes in from.
export const bay={x:1250,z:-3300,r:520,come:60}
const from={x:bay.x+300,z:bay.z-2600}

// The next start at or after now: every two hours at :30 (Tallinn is UTC+2/+3, so the even hours match).
export const nextStart=now=>Math.ceil((now-boss.at)/boss.every)*boss.every+boss.at
// The start of the run in progress at now, if any.
export const runningSince=now=>{const s=nextStart(now)-boss.every;return now-s<boss.len?s:null}

// Where he is: racing in from the north for the first minute, then round the bay.
export function bossAt(start,now){
  const t=Math.max(0,now-start)/1000,w=.045
  const ring=u=>{const r=bay.r*(1+.15*Math.sin(u*3));return {x:bay.x+Math.cos(u)*r,z:bay.z+Math.sin(u)*r*.7}}
  let a,b
  if(t<bay.come){const f=t/bay.come,e=ring(0);a={x:from.x+(e.x-from.x)*f,z:from.z+(e.z-from.z)*f};b=e}
  else{const u=(t-bay.come)*w;a=ring(u);b=ring(u+.02)}
  // Nose at local -Z, like the boats: x moves by -sin(a), z by -cos(a).
  return {x:a.x,z:a.z,a:Math.atan2(-(b.x-a.x),-(b.z-a.z))}
}

export const fresh=(start,now=start)=>({id:start,start,end:start+boss.len,hp:boss.hp,max:boss.hp,hits:{},names:{},last:{},result:null,over:0,rewards:{},shots:now})
export const who=name=>String(name||'').trim().toLowerCase()
// B1622: whose hits they are: the player's identity (B1368, 'id:'+uid) when the server knows it, so two players
// called Mari are two hitters; else the lower-cased name as before. A name alone (the tests) is its own key.
export const hitter=q=>typeof q==='string'?who(q):q?.uid?'id:'+q.uid:who(q?.name)
const label=q=>String(typeof q==='string'?q:q?.name||'').trim()

// A hit judged here: the damage comes from the kind, never from the client. Returns the damage or an error.
// q {id,name,x,z,boat,chill}; kind 'gun' or 'ram'.
export function hit(s,q,kind,now,slack=30){
  if(!s||s.result)return 'Not running'
  const k=boss[kind]
  if(!k||kind==='shot'||kind==='pool')return 'Bad hit'
  if(q.chill)return 'Calm'
  if(!q.boat)return 'Not on a boat'
  if(!q.name)return 'Pick a name first'
  const at=bossAt(s.start,now)
  if(Math.hypot(q.x-at.x,q.z-at.z)>k.range+slack)return 'Too far'
  const tag=kind+'#'+q.id
  if(now-(s.last[tag]??-Infinity)<k.gap*.85)return 'Too soon'
  s.last[tag]=now
  return damage(s,q,k.dmg,now)
}
// HP down by n for this player ({uid,name}) or name; the last hit catches him. names keeps the name each hitter
// last hit under, for the news and the rewards by name.
export function damage(s,q,n,now){
  if(!s||s.result||!(n>0))return 0
  const d=Math.min(s.hp,Math.round(n)),k=hitter(q)
  if(!k||!d||!label(q))return 0
  s.hp-=d;s.hits[k]=(s.hits[k]||0)+d;(s.names??={})[k]=label(q)
  if(!s.hp)finish(s,now)
  return d
}
// Equal shares of the pool for every hitter; money goes out in whole euros.
export function split(pool,hits){
  const names=Object.keys(hits).filter(k=>hits[k]>0)
  return Object.fromEntries(names.map(k=>[k,Math.floor(pool/names.length)]))
}
// The same ending for everyone: 'caught' at HP 0 (with the pool split), 'escaped' at the end of time.
export function finish(s,now){
  if(s.result)return s.result
  s.result=s.hp<=0?'caught':'escaped';s.over=now
  s.rewards=s.result==='caught'?split(boss.pool,s.hits):{}
  return s.result
}
export const settle=(s,now)=>s&&!s.result&&now>=s.end?finish(s,now):null
export const results={caught:'Kinni püütud!',escaped:'Pääses minema'}
// Whom his cannon aims at: non-calm, unprotected sailors in range, nearest first.
export function targets(s,players,now,all=false){
  if(!s||s.result)return []
  const at=bossAt(s.start,now)
  return players.filter(q=>q.room==='city'&&!q.chill&&!(q.safe>now)&&(all||q.boat&&Math.hypot(q.x-at.x,q.z-at.z)<boss.shot.range))
    .sort((u,v)=>Math.hypot(u.x-at.x,u.z-at.z)-Math.hypot(v.x-at.x,v.z-at.z)).slice(0,boss.shot.max)
}
// The shares by lower-cased name, as pages from before B1622 look theirs up (same-named hitters have equal shares).
export const byName=s=>Object.fromEntries(Object.entries(s.rewards).map(([k,n])=>[who(s.names?.[k]??k),n]))
// The shares by identity: {uid: euros}. The server tells each identity its own (server.mjs); never on the wire whole.
export const byId=s=>Object.fromEntries(Object.entries(s.rewards).filter(([k])=>k.startsWith('id:')).map(([k,n])=>[k.slice(3),n]))
// What clients see: no per-player cooldowns and no identities. shares: true says each identity's share comes to its
// own tabs in {seaboss:{share:{id,n}}} (B1622), so a page pays itself only that, never another same-named player's.
export const view=s=>s&&{id:s.id,start:s.start,end:s.end,hp:s.hp,max:s.max,result:s.result,over:s.over,rewards:byName(s),shares:true,crew:Object.keys(s.hits).length}
