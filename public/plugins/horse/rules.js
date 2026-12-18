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
export function judge({x,z,a},pw,hoop){
  const d=toHoop({x,z},hoop),hit=Math.abs(pw-d)<slack&&Math.cos(a-aimAt({x,z},hoop))>facing
  return {d,hit,X:hit?hoop.x:x-Math.sin(a)*pw,Z:hit?hoop.z:z-Math.cos(a)*pw}
}
// After `me` threw: a miss costs a minus only when matching a basket (or playing alone); a basket makes the next
// player match it from the same (gold) spot; five minuses and that player is out.
export function after(state,players,me,hit){
  const scores={...state.scores},challenge=!!state.challenge
  if(!hit&&(challenge||players.length===1))scores[me]=(scores[me]||0)+1
  const out=scores[me]>=outAt
  return {scores,out,challenge:hit&&!out,next:players[(players.indexOf(me)+1)%players.length]}
}
// While matching, the throw counts only from the gold spot.
export const offSpot=({x,z},attempt)=>Math.hypot(x-attempt.x,z-attempt.z)>spotSlack
// The ball in flight, u from 0 to 1: from the hand at 1.6 m up to the rim's height (3.05 m) at X,Z.
export const arc=(s,u)=>({x:s.x+(s.X-s.x)*u,y:1.6+1.45*u+11*u*(1-u),z:s.z+(s.Z-s.z)*u})
