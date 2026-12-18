// B1334: pairs of people who stand on a pavement and talk. Where they stand comes from the streets of a tile, by a
// hash of the spot, so every player sees the same pairs; who speaks when comes from the clock. Pure, for chats.js
// and the tests. The voices are those of the tourists (tourists-rules.js phrase, babble.js), in Estonian or Russian.
import {random} from './tourists-rules.js'
import {look} from './road-surface.js'
import {visitor} from './valka-rules.js'
import {pairShare,finn,path,onBeach} from './parnu-rules.js'
import {spot as busyAt,peak,density} from './throng-rules.js'

// A spot every 55 m along a street with pavements, 25 m into it; about a third of them hold a pair.
export const every=55,first=25,share=.34
// B1475: where it is busy at most so many times the pairs.
export const more=2.2
// Built within 95 m of the player, at most the nearest eight, taken away past 115 m; heard within 45 m, at most
// three pairs at once.
export const near=95,gone=115,most=8,heard=45,voices=3
const frac=n=>(n>>>0)/4294967296
export const hash=(x,z)=>{let h=Math.imul(x|0,0x27d4eb2d)^Math.imul(z|0,0x165667b1);h=Math.imul(h^h>>>15,0x85ebca6b);return (h^h>>>13)>>>0}
// The spots of a tile t ({x,z,ways}); edges is road-joins.js edges, so a pair stands only where a pavement is drawn.
// Each spot belongs to the tile it lies in. x,z: the middle of the pair; dx,dz: along the street.
// B1594: season (season.js now.season): in Pärnu more pairs in summer and fewer in winter, many of them Finnish, and
// pairs beside the footways along the beach too (parnu-rules.js).
export function spots(t,edges,season){
  const out=[]
  for(const w of t.ways||[]){
    if(!w.line||w.line.length<2||w.bridge||w.tunnel)continue
    const street=w.width>=6&&look(w).paved,beach=!street&&!!season&&path(w)&&w.line.some(([x,z])=>onBeach(x,z))
    if(!street&&!beach)continue
    let run=0,next=first
    for(let i=1;i<w.line.length;i++){
      const [ax,az]=w.line[i-1],[bx,bz]=w.line[i],L=Math.hypot(bx-ax,bz-az)
      for(;L>0&&next<=run+L;next+=every){
        const k=next-run,dx=(bx-ax)/L,dz=(bz-az)/L,cx=ax+dx*k,cz=az+dz*k,seed=hash(Math.round(cx),Math.round(cz))
        if(Math.abs(cx-t.x)>150||Math.abs(cz-t.z)>150)continue
        // B1475: outside Pärnu more pairs where it is busy (throng-rules.js), up to `more` times as many (the same spots
        // in every season); each is out while the density there now is above its need (out()).
        const own=street?pairShare(cx,cz,season):null,busy=street&&own==null&&busyAt(cx,cz,t),need=busy?frac(seed)/share:null
        if(busy?need>=Math.min(more,peak(busy)):frac(seed)>=(street?own:onBeach(cx,cz)?pairShare(cx,cz,season):0))continue
        // Side -1 is the right of the line (pavement bit 4), +1 the left (bit 8), as in streets.js add().
        const side=seed&1?1:-1
        if(street&&!(edges(w,next)&(side<0?4:8)))continue
        const o=side*(w.width/2+(street?1.15:1.5))
        // road: the way from the pair to the kerb.
        // B1519: in Valga some pairs are over from Valka and talk Latvian, more of them nearer the border.
        // B1594: in Pärnu many are Finnish tourists.
        const lang=visitor('pair:'+seed,cx,cz)?'lv':finn('pair:'+seed,cx,cz,season)?'fi':frac(Math.imul(seed,0x9e3779b1))<.28?'ru':'et'
        out.push({x:cx+dz*o,z:cz-dx*o,dx,dz,road:[-side*dz,side*dx],seed,lang,...busy&&{need,busy}})
      }
      run+=L
    }
  }
  return out
}
// B1475: whether the pair at spot s is out at `at` (throng-rules.js density: minutes, season, rain, snow, day).
export const out=(s,at)=>s.need==null||s.need<Math.min(more,density(s.busy,at))
// The two people of a pair, half a metre either side of the middle along the pavement, facing each other. A figure
// faces -z (person-art.js), so one facing (fx,fz) turns by atan2(fx,fz)+π.
export function members(s){
  return [-1,1].map(k=>({x:s.x+k*.5*s.dx,z:s.z+k*.5*s.dz,a:Math.atan2(-k*s.dx,-k*s.dz)+Math.PI}))
}
// Who speaks: time runs in spans of 4 s; in each one of the two talks from .3 s to 3.6 s, the other may answer
// with a short "mhm". The same for the gestures and the voice, and for every player.
export const span=4,from=.3,to=3.6
export function talker(seed,t){
  const n=Math.floor(t/span),h=hash(seed,n),into=t-n*span
  return {n,who:h&1,talking:into>=from&&into<to,nod:(h>>>3)%3===0}
}
// The voices' plain pitch from who they are; the same pair always sounds the same.
export function pitch(seed,k,woman){const r=random(seed*7+k)();return (woman?192:106)+r*28}
// Riding these the player is in the open air (players-rules.js cars); in any other vehicle behind glass.
export const open=new Set(['Bolt','Moto','Bike','Cargo','Quad','Skate','Solo','Ski','Board'])
export const closed=ride=>!!ride&&!open.has(ride)
// Loud beside a pair, gone at `heard` metres; quieter and duller from inside a car.
export const level=(m,closed)=>(m>=heard?0:Math.min(1,1/(1+Math.max(0,m-1.5)/4))*Math.min(1,(heard-m)/10))*(closed?.35:1)
export const dull=(m,closed)=>Math.min(closed?1100:9000,500+6500/(1+m/8))
// B1583: shots, blows, cars and blasts hit the pairs like the passers-by (local-npcs.js). The one hit falls, the talk
// stops, and the other runs off along the pavement away from the hit, crying out, and is gone after `runFor` s. The
// pair is back `away` s after the hit, once the player is far off or looking elsewhere.
export const away=30,runFor=4,runSpeed=5.5
export const cries=['Appi!','Politsei! Appi!','Ei-ei-ei!','Mis sa teed?!','Appi, ta tapab meid!']
// Where the one who runs is `since` s after the hit: m is where they stood, s the spot ({dx,dz} along the street),
// from the hit ({x,z}) or null. a: the yaw that puts the figure's -z along the run.
export function flee(m,s,from,since){
  const way=from?Math.sign((m.x-from.x)*s.dx+(m.z-from.z)*s.dz)||1:1,vx=way*s.dx,vz=way*s.dz
  const d=runSpeed*Math.max(0,Math.min(since,runFor))
  return {x:m.x+vx*d,z:m.z+vz*d,a:Math.atan2(-vx,-vz),gone:since>=runFor}
}
// Whether the pair may come back: long enough after the hit, and the player is 50 m off or looks away
// (ahead: the cosine between the camera's look and the way to the spot).
export const back=(since,d,ahead)=>since>=away&&(d>50||ahead<.2)
