// B998: „Lehola linnus · 1217“, a time jump to the ancient fight for freedom (andres #19645). A marker on Lembitu
// puiestee in Suure-Jaani takes everyone who enters to the year 1217, in front of the gate of Lehola hillfort, the
// stronghold of Lembitu, the elder of Sakala. Three waves of crusaders (made-up foot soldiers, no real people and
// no symbols) cross the field to batter the gate; the players defend it together. When every raider has fallen
// the fort is saved and each defender gets a reward; if the gate breaks the fort is lost. Either way the jump
// back brings everyone to the marker they came from.
//
// The whole run is fixed by its start time: when each raider sets out, its path and when it reaches the gate. The
// shared room state holds only the run (start, hits and falls), so every client draws the same raiders at the same
// spots and works out the gate and the outcome on its own. Pure, for index.js and the tests.

// Room metres: the palisade runs along z=0 with the gate in its middle; the field and the woods lie towards -z.
export const fort={gate:{x:0,z:-1.3},spawnZ:-46,lanes:[-18,-9,0,9,18],gateHp:100,batter:2.5,start:{x:0,z:-8,a:0},lembitu:{x:4.2,z:-1.6}}
// Times in ms from the run's start: a lead for Lembitu's words, then a wave every 40 s.
export const plan={lead:8000,waves:[4,6,8],every:40000,gap:3000,speed:1.3,hp:3,reach:1.6,blow:8,blowEvery:1400,prize:30,linger:9000,stale:240000}
export const marker={x:44183,z:99469}

// Every raider of a run: wave, start, path and arrival at the gate. The same for every run.
export function raiders(){
  const out=[]
  plan.waves.forEach((n,wave)=>{
    for(let i=0;i<n;i++){
      const lane=fort.lanes[(i*2+wave)%fort.lanes.length],x0=lane+((i*7+wave*3)%5-2)*.7,z0=fort.spawnZ-(i%3)*1.5
      const tx=Math.max(-2.2,Math.min(2.2,lane*.12+((i%3)-1)*.8)),tz=fort.gate.z-(i%2)*.9
      const len=Math.hypot(tx-x0,tz-z0),spawn=plan.lead+wave*plan.every+i*plan.gap
      out.push({id:out.length,wave,x0,z0,tx,tz,spawn,arrive:spawn+len/plan.speed*1000,a:Math.atan2(x0-tx,z0-tz)})
    }
  })
  return out
}
export const list=raiders()
export const total=list.length

// Where a raider is t ms into the run: null before it sets out; walking until it reaches the gate.
export function where(r,t){
  if(t<r.spawn)return null
  const f=Math.min(1,(t-r.spawn)/(r.arrive-r.spawn))
  return {x:r.x0+(r.tx-r.x0)*f,z:r.z0+(r.tz-r.z0)*f,a:r.a,walking:f<1}
}
// The gate's strength t ms in: each raider at the gate takes batter a second off it until it falls.
export function gateLeft(run,t){
  let hurt=0
  for(const r of list){const end=Math.min(t,run?.d?.[r.id]??Infinity);if(end>r.arrive)hurt+=(end-r.arrive)/1000*fort.batter}
  return Math.max(0,fort.gateHp-hurt)
}
export const fallen=run=>list.filter(r=>run?.d?.[r.id]!=null).length
export function outcome(run,t){
  if(!run)return 'none'
  if(gateLeft(run,t)<=0)return 'lost'
  return fallen(run)===total?'won':'on'
}
// The wave on the field t ms in: 0 before the first sets out, then 1..3.
export const waveAt=t=>plan.waves.filter((_,k)=>t>=plan.lead+k*plan.every).length

// A new run, starting now, numbered after the old one.
export const fresh=(old,now)=>({n:(old?.n||0)+1,start:Math.round(now),h:{},d:{}})
// Whoever enters starts a new run when there is none on, it ended, it is too old (everyone left in the middle),
// or nobody else is defending it.
export const restart=(run,now,alone)=>!run||outcome(run,now-run.start)!=='on'||now-run.start>plan.stale||alone
// A hit of a given power (1 is one pistol bullet) on raider id t ms in. Null when it is not on the field.
export function hit(run,id,power,t){
  const r=list[id]
  if(!run||!r||t<r.spawn||run.d[id]!=null||!(power>0))return null
  const n=+((run.h[id]||0)+power).toFixed(2),h={...run.h,[id]:n}
  return {...run,h,d:n>=plan.hp?{...run.d,[id]:Math.round(t)}:run.d}
}
// What Lembitu says, by phase.
export const words={
  intro:'Lembitu: „Tere tulemast, võõras! Ristisõdijad tulevad üle välja. Hoia väravat koos meiega!“',
  wave2:'Lembitu: „Uus salk tuleb metsast välja. Ära lase neid väravani!“',
  wave3:'Lembitu: „See on nende viimane ja suurim salk. Kõik väravasse!“',
  won:'Lembitu: „Aitäh, ajarändur! Lehola linnus jäi püsima. Sakala ei unusta sind.“',
  lost:'Lembitu: „Värav anti järele … Taganeme metsa. Tule tagasi ja proovime uuesti!“'
}
// The line on the screen.
export function line(run,now){
  if(!run)return 'Oota, lahing algab kohe'
  const t=now-run.start,o=outcome(run,t),gate=Math.round(gateLeft(run,t))
  if(o==='won')return 'Oota, ajahüpe viib tagasi · linnus päästetud, +€'+plan.prize
  if(o==='lost')return 'Oota, ajahüpe viib tagasi · värav murti läbi'
  if(t<plan.lead)return 'Valmistu linnust kaitsma, on aasta 1217 · '+Math.ceil((plan.lead-t)/1000)+' s · X tagasi'
  return 'Kaitse väravat ('+gate+'%) · laine '+waveAt(t)+'/'+plan.waves.length+' · ristisõdijaid alles '+(total-fallen(run))+' · X tagasi'
}
