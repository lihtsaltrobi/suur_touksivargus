// B1326, B1328, B1333: the wind that roars with speed and weather, the tyres on asphalt, slush, snow and grass,
// and the rain. One endless noise feeds four filters for the whole session, so nothing piles up; only their
// levels change. Muting, a hidden tab and the first gesture are handled by sound.js. Rules: whoosh-rules.js.
import {audio,ground,heardFrom} from './sound.js'
import {hear,layers} from './whoosh-rules.js'
import {blow} from './wind-rules.js'
import {today} from './weather.js'
import {vehicles} from './motion.js'
import {skiing} from './ski.js'
import {G,onFrame,testApi,p,w,slope} from './game.js'

// Soft noise, with more low than high in it, joined to itself without a seam.
function noise(ctx,seconds=4){
  const rate=ctx.sampleRate,n=Math.floor(seconds*rate),fade=Math.floor(.2*rate),raw=new Float32Array(n+fade);let a=0,b=0,c=0
  for(let i=0;i<raw.length;i++){
    const x=Math.random()*2-1
    a=.99765*a+x*.099046;b=.963*b+x*.2965164;c=.57*c+x*1.0526913;raw[i]=(a+b+c+x*.1848)*.16
  }
  const buffer=ctx.createBuffer(1,n,rate),out=buffer.getChannelData(0)
  for(let i=0;i<n;i++)out[i]=i<fade?raw[i]*Math.sqrt(i/fade)+raw[n+i]*Math.sqrt(1-i/fade):raw[i]
  return buffer
}
export function build(ctx,into){
  const source=ctx.createBufferSource(),voices={}
  source.buffer=noise(ctx);source.loop=true
  for(const [name,[type,q]] of Object.entries(layers)){
    const filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    filter.type=type;filter.Q.value=q;gain.gain.value=0
    source.connect(filter);filter.connect(gain);gain.connect(into);voices[name]={filter,gain}
  }
  source.start()
  return {voices,set(levels,t,glide=.12){
    for(const [name,{gain,hz}] of Object.entries(levels)){
      voices[name].gain.gain.setTargetAtTime(gain,t,glide);voices[name].filter.frequency.setTargetAtTime(hz,t,glide)
    }
  }}
}
let made=null,next=0,speed=0
const last={x:NaN,y:0,z:NaN},heard={}
// After the weather and the surface under the player (474) are known.
onFrame(476,dt=>{
  const moved=Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z);last.x=p.x;last.y=p.y;last.z=p.z
  // A new place is no speed.
  if(dt>0&&moved<Math.max(1.5,dt*75))speed+=(moved/dt-speed)*(1-Math.exp(-dt*6))
  // B1982: what is heard is worked out when it is sent, some twelve times a second, not in every picture.
  const a=audio()
  if(!a||a.ctx.currentTime<next)return
  const outside=!w.game&&p.room==='city'
  const ski=skiing(p.ride)&&!slope.lifting,snow=ski&&slope.state.surface // B1887
  const levels=hear({ride:vehicles[p.ride]||ski?p.ride:'',speed:outside||p.ride?speed:0,kind:snow?'snow':ground.kind,skid:ski?slope.state.skid:0,rain:today.rain,snow:today.snow,
    blow:(G.wind||0)*blow(p.x,p.z),outside,ground:ski?!slope.state.air:G.grounded!==false,wreck:p.wear>=3,cabin:heardFrom().amount})
  Object.assign(heard,levels)
  next=a.ctx.currentTime+.08;made||=build(a.ctx,a.master);made.set(levels,a.ctx.currentTime)
})
testApi({whoosh:{heard,build,get speed(){return speed},get voices(){return made&&Object.keys(made.voices).length}}})
