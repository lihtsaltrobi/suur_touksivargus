// B1186 (M119): each street animal has ways of its own, from its seed: its pace (times its kind's), how bold it is
// (B1187 animal-fear-rules.js distances are taken times bold, so a shy one takes fright from further off) and a habit
// of stopping now and then: in every slot of `every` seconds it rests `rest` seconds at a moment of its own (at). Rests
// go by the town's shared clock only, so every client sees an animal stop at the same place at the same time.
// Pure rules for road-art.js and animal-fear.js.
export const habits={
  cat:{every:[16,30],rest:[3,7]},
  dog:{every:[10,20],rest:[1.5,4]},
  hare:{every:[8,16],rest:[2,5]},
  squirrel:{every:[7,12],rest:[1,2.5]}
}
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)}
const between=([a,b],u)=>a+(b-a)*u
export function ways(kind,seed=0){
  const h=habits[kind]
  if(!h)return null
  return {pace:.8+.4*noise(seed*.37+1),bold:.6+.9*noise(seed*.71+2),every:between(h.every,noise(seed*1.13+3)),rest:between(h.rest,noise(seed*1.7+4)),at:noise(seed*2.3+5)}
}
// Where in its slot a rest starts, in seconds.
const start=w=>w.at*(w.every-w.rest)
// Seconds it has rested before time t (the trail's clock stands still for them).
export function rested(t,w){
  if(!w)return 0
  const n=Math.floor(t/w.every),u=t-n*w.every
  return n*w.rest+Math.min(w.rest,Math.max(0,u-start(w)))
}
export function resting(t,w){
  if(!w)return false
  const u=t-Math.floor(t/w.every)*w.every,s=start(w)
  return u>=s&&u<s+w.rest
}
