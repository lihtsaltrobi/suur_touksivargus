// B913: what the gangs' jobs have in common (crew-job-rules.js "Kast tagasi", crew-move-rules.js "Kolimine",
// crew-signs-rules.js "Sildid"). Pure. A job is a small definition the server's engine (server/crew-job.mjs) runs:
//   id, name, line, len        what it is called, one line about it at the table, how long it may take (ms)
//   begin(o)                   its own part of a run; o: {id, home: the hideout, players: 1-4, spot, now}
//   pick(home, r, last)        where this time: an index the engine remembers, so it is not the same twice
//   act(s, q, o, now)          a member asks for something: 'ok' (the state changed) or a word why not
//   tick(s, mine, now, ctx)    twice a second; ctx: {home, room, took(q)}. Out: {changed} · {shot} · {dropped} · {share: 0-1} at the end
//   late(s)                    the share when the time is up (0: nothing)
//   left(s, q)                 q is gone: whatever they held lies where they were
//   view(s)                    what the page hears; places(s): where there is something to see; district(s)
// Nothing here is kept on disk: a restart lets a run go, and a run holds no money.
import {headingOf} from './facing.js'
export const common={
  most:4,near:45,          // members at the hideout who count at the start; metres from its point
  wait:20*60e3,show:12e3,  // the rest until the next one of any kind; how long the end stays on the screen
  home:28,help:80,slack:2.5, // metres from the hideout's point at the end; who is this near took part; more on the server for lag
  pay:60,till:40,          // euros to each who took part, and for each of them to the till, for a whole job
  seen:260,lost:340        // metres within which others see it, and past which they are told it is gone
}
export const rivals='Kapsaste kamp' // invented
export const clampPlayers=n=>Math.max(1,Math.min(common.most,n))
// Guard i of n paces round (o.x, o.z), t seconds after the start (also the waves of the missions, B2011).
export function pace(o,i,n,t){
  const u=i*2*Math.PI/n+.6*Math.sin(t*.22+i*1.3),r=3.4+.8*Math.sin(t*.35+i)
  const du=.132*Math.cos(t*.22+i*1.3),dr=.28*Math.cos(t*.35+i)
  return {x:o.x+Math.cos(u)*r,z:o.z+Math.sin(u)*r,a:headingOf(dr*Math.cos(u)-r*du*Math.sin(u),dr*Math.sin(u)+r*du*Math.cos(u))}
}
// On foot with free hands, in the city and up.
export const onFoot=q=>q.room==='city'&&!(q.dead>0)&&!q.ride&&!q.seat&&!q.bus&&!q.heli&&!q.boat&&!q.swimming&&!q.carry
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// One within reach of the hideout, by r in [0,1), not the last one when there is another; else the nearest that is not next door.
export function pickNear(list,home,r,last,{far,farthest}){
  const d=i=>gap(list[i],home),all=list.map((_,i)=>i),ok=all.filter(i=>d(i)>=far&&d(i)<=farthest),free=ok.length>1?ok.filter(i=>i!==last):ok
  return free[Math.floor(r*free.length)]??all.sort((a,b)=>d(a)-d(b)).find(i=>d(i)>=300)
}
export const wholeEuros=(n,share)=>Math.round(n*Math.max(0,Math.min(1,share)))
export const waitText=ms=>'Järgmine kord '+Math.max(1,Math.ceil(ms/60e3))+' min pärast'
