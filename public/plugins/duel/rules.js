import {sees,walk,gun,trigger,chance} from '../../bot-rules.js'
// Kahevõitlus rules, kept free of the browser so they can be tested.
// One match lives in room state as duel={pair,wins,round,start,winner,done}.
export const WINS=2,PAUSE=2500,AFTER=3500,HALF=3.5,GRACE=2000
// The two fighters stand in opposite corners of the ring and face each other.
export const corner=i=>({x:i?1.6:-1.6,z:i?-1.6:1.6,a:i?Math.PI*.75:-Math.PI*.25})
// The gate side of the ring faces the marker; everyone comes out there, side by side.
export const GATE={x:0,z:5.5}
export function out(i){return {x:GATE.x+(i===1?1:i===0?-1:0),z:GATE.z+.8,a:0}}
// The patch the lowest member sends, or null: a new match once two wait, a forfeit when a
// fighter leaves, and a clean slate when a finished match has been left behind. `absent` is how long
// a fighter has been missing here: a newcomer's room arrives a moment after the room state, so a
// short gap is no forfeit.
export function next(d,members,now,absent=GRACE){
  const live=d&&!d.winner
  if(live&&!d.pair.every(id=>members.includes(id))){
    if(absent<GRACE)return null
    const stay=d.pair.find(id=>members.includes(id))
    return {duel:stay==null?null:{...d,winner:stay,done:now+AFTER,forfeit:true}}
  }
  if(members.length<2||live||d&&now<d.done+AFTER)return null
  return {duel:{pair:members.slice(0,2),wins:{},round:0,start:now+PAUSE,winner:null,done:0}}
}
// The patch a fighter's knockout sends: the other fighter takes the round, two rounds take the match.
export function knock(d,loser,now){
  if(!d||d.winner||!d.pair.includes(loser))return null
  const by=d.pair.find(id=>id!==loser),wins={...d.wins,[by]:(d.wins[by]||0)+1}
  if(wins[by]>=WINS)return {duel:{...d,wins,winner:by,done:now+AFTER}}
  return {duel:{...d,wins,round:d.round+1,start:now+PAUSE}}
}
// Shots count only between the two fighters, once the round has started.
export const rivals=(d,me,id,now)=>!!d&&!d.winner&&now>=d.start&&d.pair.includes(me)&&d.pair.includes(id)&&me!==id
export const score=(d,name)=>d.pair.map(id=>name(id)+' '+(d.wins[id]||0)).join(' – ')

// B968: two pieces of cover stand in the ring, the same seen from both corners, and change place each round. Every page
// reads the places from the match itself. turned: along z instead of x.
export const piece={w:1.3,d:.35,h:1.55}
const places=[{x:-.95,z:.55},{x:1.25,z:1.05,turned:true},{x:0,z:.75},{x:-.75,z:.55,turned:true}]
export const covers=d=>{
  const q=places[d?(Math.abs(d.pair[0]+d.pair[1])+d.round)%places.length:0]
  return [1,-1].map(k=>({x:q.x*k,z:q.z*k,turned:!!q.turned,w:q.turned?piece.d:piece.w,d:q.turned?piece.w:piece.d,h:piece.h}))
}

// The computer that fights whoever has waited `WAIT` alone. The match stays on that player's page and pays nothing.
export const BOT=-1,WAIT=10000
export const skill=level=>({speed:2.2+.25*level,raise:.95-.08*level,rest:1.15-.1*level,chance:.62+.05*level,hit:16+2*level,shots:2+Math.floor(level/2),life:100+25*Math.floor(level/2)})
const step=.8,side=[-3,-2,-1,0,1,2,3].map(i=>i*step),grid=side.flatMap(x=>side.map(z=>({x,z})))
const free=(q,boxes)=>!boxes.some(b=>Math.abs(q.x-b.x)<b.w/2+.3&&Math.abs(q.z-b.z)<b.d/2+.3)
// The shortest way over the free points of the ring to the nearest one that is good, or null.
export function way(from,boxes,good){
  const nodes=grid.filter(q=>free(q,boxes)),far=q=>Math.hypot(q.x-from.x,q.z-from.z)
  const first=nodes.reduce((a,b)=>far(b)<far(a)?b:a),back=new Map([[first,null]]),line=[first]
  for(const q of line){
    if(good(q)){const path=[];for(let n=q;n;n=back.get(n))path.unshift(n);return path.map(n=>({...n}))}
    for(const n of nodes)if(!back.has(n)&&Math.abs(Math.hypot(n.x-q.x,n.z-q.z)-step)<.01){back.set(n,q);line.push(n)}
  }
  return null
}
export const foe=()=>({...corner(1),mode:'hide',t:.4,shots:0,unseen:0,path:[],gun:gun()})
function go(f,mode,player,boxes){
  const open=mode==='out'
  f.path=way(f,boxes,q=>sees(q,player,boxes)===open&&Math.hypot(q.x-player.x,q.z-player.z)>(open?1.5:1))||[]
  f.mode=mode
}
// One frame of it. Returns '' or 'raise', 'lower', 'fire', or 'hit' for a shot that lands.
export function fight(f,dt,player,boxes,level,random=Math.random){
  const k=skill(level)
  if(f.mode==='hide'){
    f.t-=dt
    // Found behind its cover it does not wait.
    if(f.t<=0||f.t<.6&&sees(f,player,boxes))go(f,'out',player,boxes)
    return ''
  }
  if(f.mode==='back'){
    if(walk(f,f.path,k.speed*1.4,dt)){f.mode='hide';f.t=.4+random()*.8}
    return ''
  }
  if(f.mode==='out'){
    if(walk(f,f.path,k.speed,dt)){f.mode='peek';f.shots=k.shots;f.unseen=0;f.gun=gun()}
    return ''
  }
  const visible=sees(f,player,boxes)
  f.a=Math.atan2(f.x-player.x,f.z-player.z)
  f.unseen=visible?0:f.unseen+dt
  if(f.unseen>.7){go(f,'out',player,boxes);return 'lower'}
  const did=trigger(f.gun,dt,visible,k)
  if(did!=='fire')return did
  if(--f.shots<=0)go(f,'back',player,boxes)
  return random()<chance(k.chance,player.moving)?'hit':'fire'
}
export function flinch(f,player,boxes){if(f.mode!=='peek')return false;go(f,'back',player,boxes);return true}
