// B1997: the rear wheel of a scooter, a motorbike or a bicycle that steps out. Pure rules for motion.js controls().
// p.slip is how far the nose points off the way the ride goes, in radians, positive as the heading: 0 while the tyre holds,
// and then nothing here runs and it rides exactly as before. On dry asphalt only the hand brake with the bars turned lets
// the rear go. On a wet, snowy, icy or gravel road also a bend taken harder than the road holds does, more with the
// throttle open: it hangs out by a certain angle and no farther. Steering against it, or letting go, brings it back.
export const skid={
  from:3.2,        // m/s, below this no slide
  yank:2,          // rad/s the locked rear wheel swings round with the bars full over
  late:.4,         // past `hang` it goes on only this much as fast: time to let go
  drag:.35,        // the share of the braking lost while it slides sideways
  loose:[.95,.72], // hold (the share of dry grip): from where to where a bend and the throttle may break it loose
  lean:.32,        // rad of slide for a bend asking as much again as the road holds
  hang:.52,        // rad, the most a bend and the throttle keep it out at by themselves
  out:1.6,         // rad/s it steps out in a bend
  spin:.2,         // rad/s it goes on from there on snow and ice, throttle and bars all the way over
  back:3,          // 1/s it comes back when let go, on a dry road
  catch:3.4,       // rad/s it comes back with the bars full against it
  bend:.45,        // the share of the angle that bends the way as it comes back; the nose gives in for the rest
  fall:1.08,       // rad, from here on nobody holds it: the rider goes down
  safe:5           // m/s, slower than this a foot on the ground saves it
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const riders=new Set(['Bolt','Bike','Cargo','Moto'])
export const skids=type=>riders.has(type)
// How far a bend asks more of the road than it holds. pull: m/s² across as the rider wants it, gas: along, side: what a dry road
// gives, hold: the share of it there is.
export const over=(pull,gas,side,hold)=>Math.hypot(pull,gas)/(side*Math.max(.05,hold))-1
// One step of h seconds: the new angle. v m/s, bars -1…1, hand: the rear is locked by the hand brake, gas 0…1, more: over().
export function slipAfter(b,{v,bars,hand,gas,hold,more},h){
  const to=Math.sign(bars),with_=Math.max(0,bars*Math.sign(b||bars)),against=b?Math.max(0,-bars*Math.sign(b)):0
  if(v<skid.from)return b&&settle(b,skid.back*2,h)
  if(hand&&!against){
    // Straight ahead the locked wheel only follows.
    if(Math.abs(bars)<.15)return b&&settle(b,skid.back*.5*Math.sqrt(hold),h)
    return b+to*skid.yank*(Math.abs(bars)-.15)/.85*clamp((v-skid.from)/3)*(1.15-.3*hold)*(b*to>skid.hang?skid.late:1)*h
  }
  if(against){const n=b-Math.sign(b)*skid.catch*against*Math.sqrt(hold)*h;return n*b<=0?0:settle(n,skid.back*Math.sqrt(hold),h)}
  const free=clamp((skid.loose[0]-hold)/(skid.loose[0]-skid.loose[1])),hang=to*Math.min(skid.hang,skid.lean*Math.max(0,more-.1))*free*with_
  if(Math.abs(hang)>Math.abs(b))return b+to*Math.min(Math.abs(hang-b),skid.out*free*h)
  if(hold<.5&&gas>.9&&with_>.9&&Math.abs(b)>=skid.hang-.02)return b+to*skid.spin*h
  return b?hang+settle(b-hang,skid.back*Math.sqrt(hold),h)||0:0
}
const settle=(b,rate,h)=>{const n=b*Math.exp(-rate*h);return Math.abs(n)<.004?0:n}
// How it sounds, marks the road and smokes: 0…1 like the cars' p.skid.
export const heard=(b,v,locked)=>v<skid.from?0:clamp(Math.max(Math.abs(b)*1.9,locked?.3:0))
// Whether it goes from under the rider now, and how hard they land: a slide along the ground, not a blow against a wall.
export const lost=(b,v)=>Math.abs(b)>skid.fall&&v>skid.safe
export const landing=v=>Math.min(12,6.5+v*.18)
