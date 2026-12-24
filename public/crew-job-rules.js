// B1740: the crew's own job "Kast tagasi": rivals took the crew's crate, somebody brings it back to the hideout. Pure rules
// shared by the server (server/crew-job.mjs), the page (crew-job.js) and the tests. One to four of the crew: the ones who
// stand at the hideout when it starts set how many guards wait.
import {headingOf} from './facing.js'
export const J={
  most:4,near:45,          // members at the hideout who count at the start; metres from its point
  len:12*60e3,wait:20*60e3,show:12e3, // the whole job; the rest until the next one; how long the end stays on the screen
  hp:60,extra:1,           // each guard; one more of them than there are players
  far:700,farthest:4500,   // metres from the hideout to the crate
  lift:3,slack:2.5,home:28,// metres to the crate, more on the server for lag, metres from the hideout's point at the end
  help:80,                 // who is this near when the crate comes home, or has hit a guard, took part
  pay:60,till:40,          // euros to each who took part, and for each of them to the till
  // What a hit does by its kind, judged on the server (as mob-rules.js): gap ms for one player, range in metres.
  kinds:{blow:{dmg:20,gap:350,range:3.5},shot:{dmg:20,gap:150,range:70},car:{dmg:60,gap:1500,range:9},blast:{dmg:60,gap:900,range:12}},
  fire:{gap:2600,range:16,dmg:5,max:2}
}
export const rivals='Kapsaste kamp' // invented
export const names=['Kapsas','Kaalikas','Peet','Redis','Porgand']
// Open ground in front of real houses (level, reached on foot), a district each.
export const spots=[
  {x:-3997.6,z:-2571.6,d:'pohja',name:'Kopli liinid'},
  {x:5631.5,z:2004.7,d:'lasnamae',name:'Suur-Sõjamäe laod'},
  {x:-3712.7,z:3092,d:'mustamae',name:'Laki tänava hoov'},
  {x:-2127.8,z:1556.7,d:'kristiine',name:'Mureli tänava hoov'},
  {x:1611,z:1214.5,d:'kesklinn',name:'Staadioni tänava hoov'},
  {x:-972.4,z:8264,d:'nomme',name:'Männiku laoplats'},
  {x:4964.8,z:-3013.3,d:'pirita',name:'Topi tänava hoov'},
  {x:-3831.6,z:6911.9,d:'nomme',name:'Kivimäe tagahoov'},
  {x:-3654,z:-2194.8,d:'pohja',name:'Kopli tagahoov'},
  {x:-3994.6,z:-2092.4,d:'pohja',name:'Kopli ranna hoov'},
  {x:4869.5,z:2444.3,d:'lasnamae',name:'Väike-Sõjamäe hoov'}
]
// Which spot this time: one within reach, by r in [0,1), not the last one when there is another.
export function pickSpot(home,r,last=-1){
  const ok=spots.map((s,i)=>i).filter(i=>{const d=Math.hypot(spots[i].x-home.x,spots[i].z-home.z);return d>=J.far&&d<=J.farthest})
  const list=ok.length>1?ok.filter(i=>i!==last):ok
  return list[Math.floor(r*list.length)]??spots.map((s,i)=>i).sort((a,b)=>Math.hypot(spots[a].x-home.x,spots[a].z-home.z)-Math.hypot(spots[b].x-home.x,spots[b].z-home.z)).find(i=>Math.hypot(spots[i].x-home.x,spots[i].z-home.z)>=300)
}
export const guards=players=>Math.max(1,Math.min(J.most,players))+J.extra
export const begin=(id,players,spot,now)=>({id,spot,start:now,end:now+J.len,players,hp:Array(guards(players)).fill(J.hp),by:0,
  crate:{x:spots[spot].x,z:spots[spot].z},last:{},who:[],fires:now+J.fire.gap,result:'',over:0})
export const standing=s=>s.hp.filter(h=>h>0).length
export const phase=s=>s.result?'over':standing(s)?'guards':s.by?'carry':'crate'
// Where guard i is: they pace round the place where the crate was.
export function at(s,i,now){
  const o=spots[s.spot],n=s.hp.length,t=Math.max(0,now-s.start)/1000,u=i*2*Math.PI/n+.6*Math.sin(t*.22+i*1.3),r=3.4+.8*Math.sin(t*.35+i)
  const du=.132*Math.cos(t*.22+i*1.3),dr=.28*Math.cos(t*.35+i)
  return {x:o.x+Math.cos(u)*r,z:o.z+Math.sin(u)*r,a:headingOf(dr*Math.cos(u)-r*du*Math.sin(u),dr*Math.sin(u)+r*du*Math.cos(u))}
}
// A hit judged here: the damage is by the kind, never the page's word. The damage, or why not.
export function hit(s,q,i,kind,now){
  if(!s||s.result)return 'over'
  const k=Object.hasOwn(J.kinds,kind)?J.kinds[kind]:null
  if(!k||!Number.isInteger(i)||!(s.hp[i]>0))return 'none'
  if(q.room!=='city'||q.chill||q.dead>0)return 'calm'
  const o=at(s,i,now)
  if(Math.hypot(q.x-o.x,q.z-o.z)>k.range+(kind==='shot'?15:4))return 'far'
  const tag=kind+'#'+q.id
  if(now-(s.last[tag]??-Infinity)<k.gap*.85)return 'soon'
  s.last[tag]=now
  const d=Math.min(s.hp[i],k.dmg)
  s.hp[i]-=d
  return d
}
// Whom they shoot at: the nearest of the crew for each guard, one shot a player; nobody calm, protected or down.
export function targets(s,players,now){
  if(!s||s.result)return []
  const out=[],taken=new Set()
  s.hp.forEach((h,i)=>{
    if(!(h>0)||out.length>=J.fire.max)return
    const o=at(s,i,now),far=q=>Math.hypot(q.x-o.x,q.z-o.z)
    const q=players.filter(q=>q.room==='city'&&!q.chill&&!(q.safe>now)&&!q.away&&!(q.dead>0)&&!taken.has(q.id)&&far(q)<J.fire.range).sort((a,b)=>far(a)-far(b))[0]
    if(q){taken.add(q.id);out.push({to:q.id,i,dmg:J.fire.dmg})}
  })
  return out
}
// May q lift the crate? In peaceful mode too: nobody shoots at them, but somebody has to get the guards down.
export function mayLift(s,q){
  if(phase(s)!=='crate')return 'none'
  if(q.room!=='city'||q.dead>0||q.ride||q.seat||q.bus||q.heli||q.boat||q.swimming||q.carry)return 'foot'
  return Math.hypot(q.x-s.crate.x,q.z-s.crate.z)<=J.lift+J.slack?'ok':'far'
}
// The carrier loses it when down, gone, in the air or in another place's room (not the hideout's own).
export const holds=(q,room)=>!!q&&!(q.dead>0)&&!q.heli&&!q.glide&&(q.room==='city'||q.room===room)
export const view=s=>s&&{id:s.id,spot:s.spot,start:s.start,end:s.end,hp:[...s.hp],by:s.by,crate:{...s.crate},result:s.result,over:s.over,paid:s.paid,till:s.till}
export const words={
  start:n=>rivals+' viis teie kasti minema. '+n+' valvurit ootab, koht on kaardil.',guards:'Lööge valvurid pikali',crate:'Võta kast',lift:'Tõsta kast üles',
  carry:'Vii kast peidikusse',drop:'Kast kukkus maha',mine:'Kast on sinu käes. Vii see peidikusse.',other:name=>name+' kannab kasti. Hoia teda.',
  won:'Kast on kodus!',late:'Aeg sai otsa, kast jäi neile',gone:'Kedagi ei jäänud, kast jäi neile',
  foot:'Kasti saab tõsta jalgsi',far:'Mine kasti juurde',wait:s=>'Järgmine kord '+Math.max(1,Math.ceil(s/60e3))+' min pärast',home:'Töö algab peidiku laua juurest',on:'Töö juba käib',calm:'Rahulikus režiimis ei saa valvureid lüüa. Vajuta P.'
}
