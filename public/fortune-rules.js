// B2082: the casino's wheel of fortune, pure: sixteen equal parts, one free turn a day (the server's day, Tallinn), how the wheel runs. For the server
// (server/casino-fortune.mjs), the page (plugins/kasiino/onneratas/), the wheel's picture (sheet.js) and the tests.
//
// Every part is as likely as it is wide: 1 of 16. On the golden acorn the wheel turns once more by itself; the acorn a second time is the car, so 1 of 256.
import {byType,sellFor} from './autod-rules.js'
export const PARTS=16,GOLD='toru',HAT='muts',CAR={...byType.Aster,color:0xf2a900}
// In the order they stand on the wheel, clockwise from the top: chips, the hat, the acorn.
export const parts=[GOLD,5,15,5,10,25,5,10,HAT,5,15,10,5,50,5,10]
// What is owned already comes as chips: the car as many as the shop pays for it, so that selling and winning again is no better.
export const HATWORTH=25,CARWORTH=sellFor(CAR)
// What a turn brings: {stops: one part or two, prize: {kind:'chips',n} | {kind:'hat'} | {kind:'car'}, for: what was owned already and came as chips}.
// own: {hat, car: this car or no room for one}.
export function turn(pick,own={},deck=null){
  const stops=[deck?.[0]??pick(PARTS)];if(parts[stops[0]]===GOLD)stops.push(deck?.[1]??pick(PARTS))
  const p=parts[stops.at(-1)]
  if(p===GOLD)return own.car?{stops,prize:{kind:'chips',n:CARWORTH},for:'car'}:{stops,prize:{kind:'car'}}
  if(p===HAT)return own.hat?{stops,prize:{kind:'chips',n:HATWORTH},for:'hat'}:{stops,prize:{kind:'hat'}}
  return {stops,prize:{kind:'chips',n:p}}
}
export const validStops=l=>Array.isArray(l)&&l.length>0&&l.length<3&&l.every(n=>Number.isInteger(n)&&n>=0&&n<PARTS)
// The odds as the sign beside the wheel has them: [words, how many of 256]. mean: what a turn is worth in euros, once everything is owned.
const of=v=>parts.filter(p=>p===v).length
export const odds=[...[5,10,15,25,50].map(n=>['Žetoone '+n+' €',of(n)*17]),['Kuldne nokamüts',of(HAT)*17],['Auto '+CAR.name,1]]
export const mean=odds.reduce((s,[,n],i)=>s+n*([5,10,15,25,50,HATWORTH,CARWORTH][i]),0)/256

// ---- How it runs. power 0…1: how hard it was pushed; the push makes it run longer and rounder, never decides where. All pages see the same from the shared clock.
const TAU=Math.PI*2,W=TAU/PARTS
export const powerOf=p=>Number.isFinite(p)?Math.max(0,Math.min(1,p)):.5
export const runs=power=>5200+3200*power,PAUSE=1200,AGAIN=6200
// How long till the wheel stands for good.
export const lasts=g=>runs(g.power)+(g.r.stops.length>1?PAUSE+AGAIN:0)
// Where in its part the pointer rests: well inside, by the number of the turn.
const rest=(n,i)=>((n*7+i*5)%11/10-.5)*.5*W
export const restAngle=(part,n=0,i=0)=>part*W+rest(n,i)
const ease=k=>1-(1-k)**2.6
// g: {n, at, power, from: {part, n, i} where it stood, r}. The angle of the wheel (against the clock, as three.js turns it) at `now`; it runs with the clock.
export function angleAt(g,now){
  const start=g.from?restAngle(g.from.part,g.from.n,g.from.i):restAngle(0);if(!g.r||!g.at)return start
  const run=(a,part,i,turns,k)=>{const to=restAngle(part,g.n,i),back=((a-to)%TAU+TAU)%TAU;return a-(turns*TAU+back)*ease(Math.max(0,Math.min(1,k)))}
  const t=now-g.at,one=runs(g.power),turns=3+Math.round(g.power*4),first=run(start,g.r.stops[0],0,turns,t/one)
  if(g.r.stops.length<2||t<one+PAUSE)return first
  return run(first,g.r.stops[1],1,4,(t-one-PAUSE)/AGAIN)
}
export const partAt=angle=>((Math.round(angle/W)%PARTS)+PARTS)%PARTS
