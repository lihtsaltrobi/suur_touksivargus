// "Viis miinust" (B806, B724; B1570): the throw and the score, shared by the Vana-Kalamaja 9 court room (index.js) and
// Andrus's game on the Varbola school court (varbola-court.js). Pure, so node tests can import it. Positions are flat
// x,z in whatever frame the court uses; hoop is the middle of the rim in that frame and a the shooter's heading (ahead
// is -sin a, -cos a). E picks up the ball within `reach`, F held gathers power (a metre per 85 ms, up to 18 m) and
// letting go throws: it goes in when the power is within 1.45 m of the distance to the hoop and the shooter faces it.
export const reach=2.7,msPerMetre=85,maxPower=18,slack=1.45,facing=.96,spotSlack=1.25,outAt=5,prize=5,flightMs=1100
export const power=ms=>Math.min(maxPower,Math.max(0,ms)/msPerMetre)
export const toHoop=({x,z},hoop)=>Math.hypot(x-hoop.x,z-hoop.z)
// The heading that faces the hoop from x,z.
export const aimAt=({x,z},hoop)=>Math.atan2(x-hoop.x,z-hoop.z)
// One throw with power pw: hit, and where the ball comes down (the rim on a hit, else straight ahead pw metres out).
// s: how far off the power may be; the Vana-Kalamaja room narrows it with the distance (slackAt).
export function judge({x,z,a},pw,hoop,s=slack){
  const d=toHoop({x,z},hoop),hit=Math.abs(pw-d)<s&&Math.cos(a-aimAt({x,z},hoop))>facing
  return {d,hit,X:hit?hoop.x:x-Math.sin(a)*pw,Z:hit?hoop.z:z-Math.cos(a)*pw}
}
// B968: in the room a far throw needs a finer touch, and from outside the three-point line (6,75 m) a basket is worth two:
// whoever does not match it gets two minuses.
export const three=6.75,slackAt=d=>Math.max(.55,Math.min(1.35,1.75-.07*d)),worth=d=>d>=three?2:1
// B968: the computer that plays when one is alone; a room's win pays once, not every basket.
export const BOT=-1,win=20
// The game's winner once `loser` has five minuses: whoever of the others has the fewest.
export const winner=(scores,players,loser)=>players.filter(id=>id!==loser).sort((a,b)=>(scores[a]||0)-(scores[b]||0))[0]
// After `me` threw: a miss costs a minus only when matching a basket (or playing alone); a basket makes the next
// player match it from the same (gold) spot; five minuses and that player is out.
export function after(state,players,me,hit){
  const scores={...state.scores},challenge=!!state.challenge
  if(!hit&&(challenge||players.length===1))scores[me]=(scores[me]||0)+(challenge&&state.attempt?.worth||1)
  const out=scores[me]>=outAt
  return {scores,out,challenge:hit&&!out,next:players[(players.indexOf(me)+1)%players.length]}
}
// While matching, the throw counts only from the gold spot.
export const offSpot=({x,z},attempt)=>Math.hypot(x-attempt.x,z-attempt.z)>spotSlack
// The ball in flight, u from 0 to 1: from the hand at 1.6 m up to the rim's height (3.05 m) at X,Z.
export const arc=(s,u)=>({x:s.x+(s.X-s.x)*u,y:1.6+1.45*u+11*u*(1-u),z:s.z+(s.Z-s.z)*u})
// B1595: a match against one bot on an outdoor court (Andrus at Varbola, the band at Võsu), with the court as the
// parameter: rim {x,y,z}, the bot's spots [{x,z}…] round it, its id, and keep({x,z}) saying whether a sidestep stays
// on the court. The loose ball waits for the player on spots[ball] (or the gold spot when matching).
export function court({rim,spots,bot,keep=()=>true,ball=1}){
  const players=['player',bot]
  // owner: who holds the ball; attempt: the last throw {x,z,X,Z,hit,by}; done: the winner once the other has five minuses.
  const startGame=()=>({scores:{},turn:'player',owner:null,challenge:false,attempt:null,round:0,done:null})
  const ballSpot=g=>g.challenge?g.attempt:spots[ball]
  // One throw by `who` from x,z with heading a and power pw.
  function shoot(g,who,{x,z,a},pw){
    if(g.done||g.turn!==who||g.owner!==who)return g
    const {hit,X,Z}=judge({x,z,a},pw,rim),{scores,out,challenge,next}=after(g,players,who,hit)
    return {...g,scores,challenge,turn:next,owner:null,attempt:{x,z,X,Z,hit,out,by:who},
      round:g.round+(who===bot&&!g.challenge?1:0),done:out?players.find(q=>q!==who):null}
  }
  // The gold spot for the bot: on it, or a step aside while the player stands on it, still within the spot's reach.
  function botSpot(s,player){
    if(Math.hypot(player.x-s.x,player.z-s.z)>1.2)return {x:s.x,z:s.z}
    const dx=rim.x-s.x,dz=rim.z-s.z,d=Math.hypot(dx,dz),m=spotSlack*.85,at=k=>({x:s.x+dz/d*m*k,z:s.z-dx/d*m*k})
    const k=(player.x-s.x)*dz-(player.z-s.z)*dx>0?-1:1
    return keep(at(k))?at(k):at(-k)
  }
  // Where the bot throws from: its next spot, or the gold spot when it must match.
  const spotFor=(g,player)=>g.challenge?botSpot(g.attempt,player):spots[g.round%spots.length]
  // About half go in: better close in, worse far out.
  const botChance=d=>Math.max(.3,Math.min(.68,.82-d*.075))
  // Its throw from `at` (r random in 0…1): facing the hoop with the true power, or a clear miss, short or long.
  function botThrow(at,made,r=0){
    const d=toHoop(at,rim)
    return {x:at.x,z:at.z,a:aimAt(at,rim),pw:made?d:Math.max(.5,d+(r<.5?-1:1)*(1.8+r))}
  }
  return {rim,spots,bot,players,startGame,ballSpot,shoot,botSpot,spotFor,botChance,botThrow}
}
