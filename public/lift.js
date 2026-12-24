// B1968: the shared lifts on the page. lift(id) gives one: where its car is by the shared clock (pose), its buttons
// (call, open) and its sounds. The server keeps the legs (server/lift.mjs); a page without a connection keeps them
// itself by the same rules (lift-rules.js). What a lift looks like and how one stands in it is its house's business
// (office-core.js); docs/lifts.md says how to give another house one.
import {lifts,liftKeeper,pose,valid,opened,times} from './lift-rules.js'
import {audio} from './sound.js'
import {onSetup,net} from './game.js'

const all=new Map()
export function lift(id){
  if(!all.has(id))all.set(id,make(id,lifts[id]))
  return all.get(id)
}
function make(id,spec){
  const own=liftKeeper(spec)
  let state=own.state
  const o={id,spec,
    get state(){return state},
    set(s){if(valid(spec,s))state=s},
    pose:()=>pose(spec,state,net.now()),
    // Whether it has been called to floor n and is not there yet.
    lit:n=>!!state.calls?.includes(n)||state.from!==state.to&&state.to===n&&net.now()<opened(spec,state)-times.door,
    call(n){net.online?net.send({houseLift:{id,call:n}}):own.call(n,net.now())&&(state=own.state)},
    open(){net.online?net.send({houseLift:{id,open:true}}):own.open(net.now())&&(state=own.state)},
    // Once a frame by the house, while somebody is near: only a page that is alone moves the lift itself.
    tick(inside){if(!net.online&&own.tick(net.now(),inside?1:0))state=own.state}
  }
  return o
}
onSetup(()=>{
  const take=m=>{for(const [id,s] of Object.entries(m))if(Object.hasOwn(lifts,id))lift(id).set(s)}
  net.onHouseLift=take;if(net.houseLift)take(net.houseLift)
})

// ---- Sounds. Two notes when it stops, a hum while it goes, and the music that is as long as the ride.
export function ding(metres=0){
  const a=audio();if(!a)return
  try{
    const t=a.ctx.currentTime,loud=.16/(1+metres*.25)
    for(const [i,f] of [988,784].entries()){
      const g=a.ctx.createGain(),o=a.ctx.createOscillator();o.type='sine';o.frequency.value=f
      g.gain.setValueAtTime(0,t+i*.22);g.gain.linearRampToValueAtTime(loud,t+i*.22+.01);g.gain.exponentialRampToValueAtTime(.0008,t+i*.22+.9)
      o.connect(g);g.connect(a.master);o.start(t+i*.22);o.stop(t+i*.22+1)
    }
  }catch{}
}
// A little bossa of one's own: beat, half tones over A.
const tune=[[0,7],[.75,10],[1.5,12],[2.25,10],[3,7],[3.5,5],[4,3],[4.75,5],[5.5,7],[6.25,3],[7,0]],bass=[[0,-24],[1.5,-17],[2,-24],[3.5,-17],[4,-19],[5.5,-12],[6,-19],[7.5,-12]]
export const song={beat:.27,bars:8}
export function ride(){
  const a=audio();if(!a)return null
  try{
    const {ctx,master}=a,t0=ctx.currentTime,out=ctx.createGain(),made=[];out.gain.setValueAtTime(0,t0);out.gain.linearRampToValueAtTime(1,t0+.3);out.connect(master)
    const note=(type,f,at,long,loud)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(loud,at+.02);g.gain.exponentialRampToValueAtTime(.0005,at+long);o.connect(g);g.connect(out);o.start(at);o.stop(at+long+.05);made.push(o)}
    for(let k=0;k<4;k++){const at=t0+.15+k*song.bars*song.beat;for(const [b,n] of tune)note('triangle',440*2**(n/12),at+b*song.beat,.42,.045);for(const [b,n] of bass)note('sine',440*2**(n/12),at+b*song.beat,.5,.07)}
    const hum=ctx.createOscillator(),level=ctx.createGain();hum.type='sawtooth';hum.frequency.value=48;const soft=ctx.createBiquadFilter();soft.type='lowpass';soft.frequency.value=130
    level.gain.value=0;hum.connect(soft);soft.connect(level);level.connect(out);hum.start(t0);made.push(hum)
    return {
      speed(v){level.gain.setTargetAtTime(.1*v,ctx.currentTime,.08);hum.frequency.setTargetAtTime(42+16*v,ctx.currentTime,.08)},
      stop(){const t=ctx.currentTime;out.gain.cancelScheduledValues(t);out.gain.setTargetAtTime(0,t,.12);for(const o of made)try{o.stop(t+.7)}catch{}}
    }
  }catch{return null}
}
