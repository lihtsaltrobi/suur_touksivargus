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
