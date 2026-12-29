// B2213: the room of the bar: sizes, places and who is where when, pure, for the room (room.js, life.js) and the tests. x to the right, z towards
// the street, metres from the middle; a person looks along -sin a, -cos a, a chair stands the other way round (its front is its +z).
// The guests follow from the shared clock, the bar's seed and what the owner set, so everybody in the room sees the same people and nothing is sent.
const R=Math.PI/2
export const hall={X:8,Z:6,H:3.7,door:{half:.85,top:2.5},window:{from:1.9,to:7.2,sill:.95,top:2.6},spawn:{x:0,z:4.5,a:0},
  counter:{x:-5.9,z:-1.3,w:6.6,d:.75,h:1.1},shelf:{x:-7.72,z:-1.3,w:6.6},stage:{x:2.8,z:-4.95,w:6,d:2.1,h:.32},floor:{x:2.6,z:-1.95,w:6.4,d:3.2},
  desk:{x:-2.1,z:-5.35},mic:{x:2.8,z:-4.25},list:{x:2,z:4.95},guest:{x:-2.4,z:.2,a:0},buy:{x:-5.05,from:-4.3,to:1.9},alcove:{x:9.2,w:2.5,d:2.6,z:[2.6,-1.4]}}
// Behind the counter, and the last of them at the door when somebody is to stand there.
export const staffAt=(i,n,door)=>door&&n>1&&i===n-1?{x:-1.55,z:5.1,a:-R}:{x:-6.85,z:[-1.6,.7,-3.5][i%3],a:-R}
// Where those on the stage stand, by how many they are.
export const stageAt=(i,n,high)=>({x:hall.stage.x+(n>1?(i-(n-1)/2)*1.75:0),y:high,z:hall.stage.z+(i===n-1&&n>2?-.35:.1),a:Math.PI+(n>1?(i-(n-1)/2)*.16:0)})

// ---- The places: {x, z, a, y: how low one sits, kind: 'stool' | 'seat' | 'dance', way: from the lane by the door to it}.
const lane=2.85,aisle=-.9,front=-.15,sit=-.36,stool=-.02
const table=(x,z,from)=>[-1,1].map(s=>({kind:'seat',x:x+s*.72,z,a:s*R,y:sit,table:{x,z},way:from===front?[{x:aisle,z:lane},{x:aisle,z:front},{x:x+s*.72,z:front}]:[{x:x+s*.72,z:lane}]}))
export const tables={always:[[-3.1,1.35],[2.7,1.35],[5.7,1.35],[-3.4,4.35],[3.4,4.35],[6.2,4.35]],calm:[[1.1,-1.9],[4.5,-1.9]]}
export const stools=[-3.9,-2.75,-1.6,-.45].map(z=>({kind:'stool',x:-5.1,z,a:R,y:stool,way:[{x:-4.35,z:lane},{x:-4.35,z}]}))
const alcoves=hall.alcove.z.map((z,i)=>[-1,1].map(s=>({kind:'seat',x:hall.alcove.x,z:z+s*.72,a:s>0?0:Math.PI,y:sit,table:{x:hall.alcove.x,z},way:i?[{x:aisle,z:lane},{x:aisle,z:front},{x:7.4,z:front},{x:8.35,z:z+s*.72}]:[{x:7.3,z:lane},{x:8.35,z:z+s*.72}]})))
const dancers=[[.6,-1.2],[2.1,-.9],[3.7,-1.3],[5.1,-1],[1.3,-2.5],[2.9,-2.2],[4.4,-2.6],[5.5,-2.1],[.4,-2.9],[3.6,-3.2]].map(([x,z],i)=>({kind:'dance',x,z,a:(i*37%10-5)*.12,y:0,move:1+i%3,way:[{x:aisle,z:lane},{x:aisle,z:front},{x:Math.max(aisle,x-.4),z:front}]}))
const all=tables.always.map(([x,z])=>table(x,z,lane)),calm=tables.calm.map(([x,z])=>table(x,z,front))
// Everywhere one can be on such an evening; the order is fixed, so that a place keeps its guests when the owner opens another room.
export const placesOf=(night,more)=>[...stools,...all.flat(),...night==='tants'?dancers:calm.flat(),...alcoves.slice(0,more).flat()].map((p,i)=>({...p,i}))
export const order=[{x:-5.05,z:.55},{x:-5.05,z:1.55},{x:-4.6,z:2.35}]

// ---- Who comes. Each place has its own time: guest number c of it comes, orders, sits or dances and goes home; then comes the next.
export const PACE=1.3,ORDER=7,MOST=20
const mix=(a,b)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x3c6ef372,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return (h^h>>>15)>>>0}
const long=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
export const lengthOf=path=>{let s=0;for(let i=1;i<path.length;i++)s+=long(path[i-1],path[i]);return s}
const door={x:0,z:hall.Z-.1},inner={x:0,z:lane}
export const cycle=p=>270+(p.i*53)%90
export const turnOf=(p,t)=>Math.floor((t-p.i*97)/cycle(p))
// Guest c of a place, or null. share: 0..1.1 how full the bar is when they come; shut: when the last must be out (seconds); taps: what is poured.
export function guestOf(p,c,seed,share,shut,taps,places){
  const h=mix(seed*31+p.i*131,c),from=p.i*97+c*cycle(p),odds=Math.min(1,share*(p.kind==='dance'?1.15:1),MOST/places)
  if((h%1000)/1000>=odds)return null
  const at=from+(h>>>10)%12,spot=order[(p.i+c)%3],come=[door,inner,{x:-4.35,z:lane},spot],go=[spot,{x:-4.35,z:lane},...p.kind==='stool'?[]:[inner],...p.way,{x:p.x,z:p.z}],home=[{x:p.x,z:p.z},...[...p.way].reverse(),inner,door]
  const served=at+lengthOf(come)/PACE+ORDER,out=lengthOf(home)/PACE,up=Math.min(from+cycle(p)-out-3,shut-out)
  if(up<served+lengthOf(go)/PACE+8)return null
  return {id:p.i*1e6+c%1e6,p,at,served,up,gone:up+out,come,go,home,look:h>>>4,drink:taps[(h>>>13)%taps.length],seed:h%997}
}
// Where along a path after d metres; o gets x, z, dx, dz (the way) and end.
function along(path,d,o){
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],l=long(p,q);if(d<=l||i===path.length-1){const k=l?Math.min(1,d/l):1;o.x=p.x+(q.x-p.x)*k;o.z=p.z+(q.z-p.z)*k;o.dx=q.x-p.x;o.dz=q.z-p.z;o.end=k>=1&&i===path.length-1;return o}
    d-=l
  }
  return o
}
// What one does at time t: how 'walk' (dx, dz: the way), 'order', or 'stool', 'seat', 'dance'; false: not there. No garbage.
export function stateAt(q,t,o){
  if(t<q.at||t>=q.gone)return false
  o.how='walk';o.holds=false
  if(t<q.served){along(q.come,(t-q.at)*PACE,o);if(o.end){o.how='order';o.a=R}return true}
  if(t>=q.up){along(q.home,(t-q.up)*PACE,o);return true}
  o.holds=true;along(q.go,(t-q.served)*PACE,o);if(o.end){o.how=q.p.kind;o.a=q.p.a}
  return true
}
