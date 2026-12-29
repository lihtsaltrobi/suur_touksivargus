// B2080: how the wheel turns and the ball falls, pure: everything follows from the shared clock, the moment the bets closed and the number the server drew,
// so everybody sees the same ball and somebody who comes in the middle sees it where it is. The fall is worked out backwards from the pocket it ends in.
// Angles about the upright, 0 towards the players (+z), growing to the right; radii and heights in metres from the wheel's middle on the table.
import {order,LANDS,SHOW} from '../../../roulette-rules.js'

export const TAU=Math.PI*2,POCKET=TAU/37,TURN=.72,BALL=.02 // TURN: the wheel's own speed, radians a second
export const TRACK={r:.683,y:.107},STOP={r:.622,n:8,from:.2},REST={r:.352,y:.024},RIM=.4
export const wheelAt=now=>now%(TAU/TURN*1000)/1000*TURN
export const pocketOf=n=>-order.indexOf(n)*POCKET
// The hops over the pockets: how many on, for how long; always slower, once a step back.
const falls=[
  [[6,.29],[4,.25],[2,.21],[2,.18],[-1,.17],[1,.13]],
  [[8,.31],[3,.24],[3,.2],[1,.16],[1,.13]],
  [[5,.27],[5,.26],[2,.2],[-1,.2],[2,.17],[0,.11]],
  [[7,.3],[4,.24],[1,.2],[1,.17],[-1,.15],[0,.1]]
]
const V0=9.4,V1=3.7 // the ball's speed when it is thrown and when it meets the pockets
export const mixed=(a,b=0)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x51ed27,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>13;return (h^h>>>16)>>>0}
// start: when the bets closed; seed: any whole number that is the same for everybody.
export function fall(start,n,seed=0){
  const end=LANDS/1000,hops=falls[mixed(seed,n)%falls.length],long=hops.reduce((s,h)=>s+h[1],0),t2=end-long
  const wheel=s=>wheelAt(start)+s*TURN,steps=hops.reduce((s,h)=>s+h[0],0),meet=wheel(t2)+pocketOf(n)+steps*POCKET
  const round=s=>meet+V1*(t2-s)+(V0-V1)*t2/3*(1-s/t2)**3
  // It leaves the track so that it touches one of the brass stops on the way down.
  let tc=t2-.55,near=9;for(let s=t2-.72;s<t2-.38;s+=.004){const d=Math.abs(((round(s)-STOP.from)%(TAU/STOP.n)+TAU)%(TAU/STOP.n));const e=Math.min(d,TAU/STOP.n-d);if(e<near){near=e;tc=s}}
  const t1=tc-.6,marks=[{s:.28,kind:'throw',v:1},{s:tc,kind:'stop',v:.8}];let s=t2;for(const [k,d] of hops){marks.push({s,kind:'hop',v:Math.min(1,.35+d*2.2)});s+=d}marks.push({s:end,kind:'rest',v:.5})
  return {start,n,hops,t1,tc,t2,end,meet,round,wheel,marks}
}
const bowl=r=>r>TRACK.r?TRACK.y:r>.53?.055+(TRACK.y-.055)*((r-.53)/(TRACK.r-.53))**1.3:r>.5?.055:.05
const out={a:0,r:0,y:0,on:true,speed:0,part:''}
// Where the ball is at `now`: {a, r, y (its middle), on: is it seen, speed: how fast it rolls (0…1), part}.
export function ballAt(f,now){
  const s=(now-f.start)/1000
  out.on=true;out.speed=0
  if(s<.28){out.on=false;out.a=f.round(0);out.r=TRACK.r;out.y=TRACK.y+BALL;out.part='hand';return out}
  if(s<f.t2){
    out.a=f.round(s);out.speed=(V1+(V0-V1)*(1-s/f.t2)**2)/V0
    if(s<f.t1){out.r=TRACK.r;out.y=TRACK.y+BALL;out.part='track';return out}
    out.part='down'
    if(s<f.tc){const k=(s-f.t1)/(f.tc-f.t1);out.r=TRACK.r+(STOP.r-TRACK.r)*k*k;out.y=bowl(out.r)+BALL;return out}
    const k=(s-f.tc)/(f.t2-f.tc),b=4*k*(1-k);out.r=STOP.r+(RIM-.02-STOP.r)*k;out.y=bowl(out.r)+BALL+.042*b;return out
  }
  if(s<f.end){
    let u=s-f.t2,left=0,i=0;for(const h of f.hops)left+=h[0]
    while(i<f.hops.length-1&&u>=f.hops[i][1]){u-=f.hops[i][1];left-=f.hops[i][0];i++}
    const [n,d]=f.hops[i],k=Math.min(1,u/d),all=(s-f.t2)/(f.end-f.t2)
    out.a=f.wheel(s)+pocketOf(f.n)+(left-n*k)*POCKET;out.r=RIM-.02+(REST.r-RIM+.02)*all;out.y=REST.y+BALL+(1-all)*.012+.62*d*d*4*k*(1-k);out.part='hop';return out
  }
  return resting(f.n,now)
}
export function resting(n,now){out.on=true;out.speed=0;out.a=wheelAt(now)+pocketOf(n);out.r=REST.r;out.y=REST.y+BALL;out.part='rest';return out}

// ---- A table at which no player sits: the dealer and the guests play among themselves, by the clock alone. No money, and a wheel of its own numbers.
export const PERIOD=46000
export function idle(table,now){const t=now+table*17000,k=Math.floor(t/PERIOD);return {k,start:k*PERIOD-table*17000,n:idleNumber(table,k)}}
export const idleNumber=(table,k)=>mixed(k,table*7919+11)%37
// What the guest in a chair lays in a round: [{on, k: chips, at: 0…1 of the time for bets}]. list: the places of the cloth.
export function guestBets(seed,seat,list){
  const n=mixed(seed,seat*31+5)%4;if(!n)return []
  return Array.from({length:n},(_,i)=>{const h=mixed(seed,seat*131+i*17+3);return {on:list[h%list.length].id,k:1+(h>>>9)%3,at:.08+((h>>>12)%1000)/1000*.8}})
}
export {LANDS,SHOW}
