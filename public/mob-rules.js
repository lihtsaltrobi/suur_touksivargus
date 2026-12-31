// B880: the masked gang. Every two hours at :00 the made-up Sukkmaskide jõuk (six lads in stocking masks) takes the
// Kopli tühermaa, and when they are all down their boss Don Kilu comes out himself: a shared enemy for everyone
// online, harder than the shady types of B868 (karl.s #19477), one final fight for all and the reward shared (poll
// #19449). Pure rules shared by the server, the game and the tests: schedule, places, hits, attacks, the split.
import {headingOf} from './facing.js'
export const mob={name:'Sukkmaskide jõuk',len:12*60000,every:2*3600000,at:0,show:60000,pool:800,near:120, // near: metres within which the bar is wide (B1749)
  // HP of each lad; the boss gets more for every fighter who came, up to most.
  hp:100,boss:{name:'Don Kilu',hp:500,each:150,most:1600},
  // What a hit does, judged here from its kind: a blow, a shot, a car or a blast. gap: per player and kind (ms);
  // range: metres from the server's copy of the player to the target's place on the shared clock.
  kinds:{blow:{dmg:14,gap:350,range:3.5},shot:{dmg:18,gap:150,range:70},car:{dmg:45,gap:1500,range:9},blast:{dmg:60,gap:900,range:12}},
  // They fire at the nearest player who is in the city, not calm, not protected and not down.
  fire:{gap:2200,lad:{range:16,dmg:6},chief:{range:22,dmg:10},max:3}}
// Their nicknames: original characters, nobody real.
export const lads=['Kärbes','Sukk','Hõbe','Tõru','Kann','Pliiats']
// The hideout: open ground in the Kopli quarter, by a footpath.
export const den={x:-2975,z:-2540,name:'Kopli tühermaa',r:8}

// The next start at or after now, and the start of the run in progress at now, if any.
export const nextStart=now=>Math.ceil((now-mob.at)/mob.every)*mob.every+mob.at
export const runningSince=now=>{const s=nextStart(now)-mob.every;return now-s<mob.len?s:null}

// Where a lad (0..5) or the boss (i=6) is at now: the lads pace about a ring round the den, the boss
// walks a small circle in the middle. a: the figure's rotation (facing.js).
export function at(start,i,now){
  const t=Math.max(0,now-start)/1000
  if(i>=lads.length){const u=t*.15;return {x:den.x+Math.cos(u)*2.5,z:den.z+Math.sin(u)*2.5,a:headingOf(-Math.sin(u),Math.cos(u))}}
  const u=i*2*Math.PI/lads.length+.5*Math.sin(t*.25+i*1.3),r=den.r+2*Math.sin(t*.4+i)
  // B1830: he looks along the way he paces (the derivative of the line above); facing out he went backwards half the time.
  const du=.125*Math.cos(t*.25+i*1.3),dr=.8*Math.cos(t*.4+i)
  return {x:den.x+Math.cos(u)*r,z:den.z+Math.sin(u)*r,a:headingOf(dr*Math.cos(u)-r*du*Math.sin(u),dr*Math.sin(u)+r*du*Math.cos(u))}
}

export const who=name=>String(name||'').trim().toLowerCase()
// B1622: whose hits they are: the player's identity (B1368, 'id:'+uid) when the server knows it, so two players
// called Mari are two fighters with a share each; else the lower-cased name as before. A name alone (tests) is its key.
export const hitter=q=>typeof q==='string'?who(q):q?.uid?'id:'+q.uid:who(q?.name)
const label=q=>String(typeof q==='string'?q:q?.name||'').trim()
export const fresh=(start,now=start)=>({id:start,start,end:start+mob.len,phase:'gang',lads:lads.map(()=>mob.hp),boss:null,
  hits:{},names:{},last:{},result:null,over:0,rewards:{},fires:now+mob.fire.gap})
export const standing=s=>s?s.lads.filter(h=>h>0).length:0
// The boss's HP for the fighters who came: more of them, a tougher fight.
export const bossHp=fighters=>Math.min(mob.boss.most,mob.boss.hp+mob.boss.each*Math.max(0,fighters))

// A hit judged here: the damage comes from the kind, never from the client. Returns the damage or an error.
// q {id,name,x,z,room,chill}; i: a lad 0..5 or the boss 6; kind blow, shot, car or blast.
export function hit(s,q,i,kind,now){
  if(!s||s.result)return 'Not running'
  const k=mob.kinds[kind]
  if(!k||!Number.isInteger(i)||i<0||i>lads.length)return 'Bad hit'
  if(q.room!=='city')return 'Not in town'
  if(q.chill)return 'Calm'
  if(!q.name)return 'Pick a name first'
  const boss=i===lads.length
  if(boss?s.phase!=='boss':s.phase!=='gang'||!(s.lads[i]>0))return 'Not there'
  const o=at(s.start,i,now),slack=kind==='shot'?15:4
  if(Math.hypot(q.x-o.x,q.z-o.z)>k.range+slack)return 'Too far'
  const tag=kind+'#'+q.id
  if(now-(s.last[tag]??-Infinity)<k.gap*.85)return 'Too soon'
  s.last[tag]=now
  return damage(s,q,i,k.dmg,now)
}
// HP down by n for this player ({uid,name}) or name: a lad who drops leaves the boss to come out when none stands;
// the boss's last hit wins.
export function damage(s,q,i,n,now){
  if(!s||s.result||!(n>0))return 0
  const k=hitter(q),boss=i===lads.length
  if(!k||!label(q))return 0
  const left=boss?s.boss?.hp??0:s.lads[i]??0,d=Math.min(left,Math.round(n))
  if(!d)return 0
  if(boss)s.boss.hp-=d;else s.lads[i]-=d
  s.hits[k]=(s.hits[k]||0)+d;(s.names??={})[k]=label(q)
  if(!boss&&!standing(s)){const hp=bossHp(Object.keys(s.hits).length);s.phase='boss';s.boss={hp,max:hp}}
  if(boss&&!s.boss.hp)finish(s,now)
  return d
}
// Equal shares of the pool for every fighter that hit a lad or the boss; money goes out in whole euros.
export function split(pool,hits){
  const names=Object.keys(hits).filter(k=>hits[k]>0)
  return Object.fromEntries(names.map(k=>[k,Math.floor(pool/names.length)]))
}
// The same ending for everyone: 'won' when the boss is down (with the pool split), 'escaped' at the end of time.
export function finish(s,now){
  if(s.result)return s.result
  s.result=s.boss&&s.boss.hp<=0?'won':'escaped';s.over=now
  s.rewards=s.result==='won'?split(mob.pool,s.hits):{}
  return s.result
}
export const settle=(s,now)=>s&&!s.result&&now>=s.end?finish(s,now):null
export const results={won:'Don Kilu on kinni!',escaped:'Don Kilu pääses'}
// Whom they shoot at now: for each one standing (the lads, or the boss alone), the nearest player in range who is in
// town, not calm, not protected and not down; at most fire.max shots, one per player.
// friend(q): one the gang does not shoot first (B2121); who has hit them is no friend in this fight.
export function targets(s,players,now,friend=()=>false){
  if(!s||s.result)return []
  const shooters=s.phase==='boss'?[{i:lads.length,f:mob.fire.chief}]:s.lads.map((h,i)=>({i,h,f:mob.fire.lad})).filter(o=>o.h>0)
  const fair=players.filter(q=>q.room==='city'&&!q.chill&&!(q.safe>now)&&!(q.dead>0)&&q.name&&!(!s.hits?.[hitter(q)]&&friend(q)))
  const out=[],taken=new Set()
  for(const {i,f} of shooters){
    const o=at(s.start,i,now)
    const q=fair.filter(q=>!taken.has(q.id)&&Math.hypot(q.x-o.x,q.z-o.z)<f.range).sort((u,v)=>Math.hypot(u.x-o.x,u.z-o.z)-Math.hypot(v.x-o.x,v.z-o.z))[0]
    if(!q)continue
    taken.add(q.id);out.push({to:q.id,i,from:{x:o.x,z:o.z},dmg:f.dmg,at:now})
    if(out.length>=mob.fire.max)break
  }
  return out
}
// What clients see: no per-player cooldowns.
// The shares by lower-cased name (identities stay off the wire; the server pays each identity itself, server/mob.mjs).
export const byName=s=>Object.fromEntries(Object.entries(s.rewards).map(([k,n])=>[who(s.names?.[k]??k),n]))
export const view=s=>s&&{id:s.id,start:s.start,end:s.end,phase:s.phase,lads:[...s.lads],boss:s.boss&&{...s.boss},result:s.result,
  over:s.over,rewards:byName(s),crew:Object.keys(s.hits).length}
