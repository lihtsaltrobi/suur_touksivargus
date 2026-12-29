// B2077: what is heard at home: the home's one music from the record player and its speakers, an instrument somebody plays, a fire's
// crackle. The game's own tunes only (music.js, tunes.js), on the server's clock, so everybody in the room hears the same bar. It
// goes through the game's own volume and the music volume of the settings, and stops with stop(): nothing goes on after leaving.
import {audio} from '../../sound.js'
import {makeBus,playStep,makeNoise,stepSeconds,musicVolume,hush} from '../../music.js'
import {tune,due,play as note,waltz,dance} from '../../tunes.js'

// A song for the kannel, eight bars, made up for this game.
const kannel=tune(104,[
  ['guitar',.2,`d5:.5 e5:.5 f#5:1 a5:1 f#5:1 | e5:.5 f#5:.5 g5:1 f#5:1 e5:1 | d5:.5 e5:.5 f#5:1 a5:1 b5:1 | a5:.5 g5:.5 f#5:1 e5:2 |
    b4:.5 d5:.5 g5:1 f#5:1 g5:1 | a5:.5 f#5:.5 d5:1 f#5:1 a5:1 | g5:.5 f#5:.5 e5:1 a4:1 c#5:1 | d5:1 f#5:1 d5:2`],
  ['guitar',.1,`d4+a4:2 d4+a4:2 | a3+e4:2 a3+e4:2 | d4+a4:2 g3+d4:2 | a3+e4:2 a3+e4:2 | g3+d4:2 g3+d4:2 | d4+a4:2 d4+a4:2 | a3+e4:2 a3+e4:2 | d4+a4:4`]
])
const list=[null,'house','rock','classical',waltz,dance],AHEAD=.35,LOUD=.35
let bus=null,ctx=null,noise=null,key='',upto=0,quiet=false,fires=null
function stopBus(){
  if(bus){const b=bus;try{b.gain.gain.setTargetAtTime(0,ctx.currentTime,.05)}catch{}setTimeout(()=>{b.gain.disconnect();b.o?.bus.disconnect();for(const n of b.o?.extra||[])n.disconnect()},700);bus=null}
  key='';if(quiet){quiet=false;hush(false)}
}
export function stop(){stopBus();fires?.gain.disconnect();fires=null}
// song: a number of use-rules.js tunes, 'keys' or 'strum'; at: since when; now: the server's clock, ms; near: 0–1.
export function music(song,at,now,near){
  if(!song)return void(bus&&stopBus())
  const a=audio();if(!a)return
  const it=song==='keys'?'classical':song==='strum'?kannel:list[song],id=song+':'+at
  if(!it)return
  if(ctx!==a.ctx){stopBus();ctx=a.ctx;noise=makeNoise(ctx)}
  if(key!==id){
    stopBus();key=id
    const gain=ctx.createGain();gain.gain.value=0;gain.connect(a.master)
    bus={gain,o:typeof it==='string'?makeBus(ctx,gain,it,noise):null};upto=Math.max(0,(now-at)/1000)
  }
  if(!quiet){quiet=true;hush(true)} // the music one has chosen for the game waits
  bus.gain.gain.setTargetAtTime(LOUD*musicVolume()*near,ctx.currentTime,.12)
  const t=(now-at)/1000,to=t+AHEAD;if(upto<t-.3)upto=t // the page slept
  if(to<=upto)return
  if(bus.o){
    const step=stepSeconds(it)
    for(let n=Math.ceil(upto/step-1e-6);n*step<to;n++)playStep(bus.o,it,Math.floor(n/16),n%16,ctx.currentTime+Math.max(0,n*step-t))
  }else for(const q of due(it,upto,to))note(a,bus.gain,q.voice,q.n,q.when-t,q.seconds,q.level*2.2)
  upto=to
}
export const playing=()=>key
// The nearest fire crackles; near: 0 is none.
export function crackle(near,dt){
  if(!near)return void(fires&&(fires.gain.disconnect(),fires=null))
  const a=audio();if(!a||Math.random()>dt*9)return
  if(fires?.ctx!==a.ctx){fires={ctx:a.ctx,gain:a.ctx.createGain(),noise:makeNoise(a.ctx)};fires.gain.connect(a.master)}
  const t=a.ctx.currentTime+.01,src=a.ctx.createBufferSource(),f=a.ctx.createBiquadFilter(),g=a.ctx.createGain(),long=.02+Math.random()*.06
  src.buffer=fires.noise;f.type='bandpass';f.frequency.value=700+Math.random()*2600;f.Q.value=1.2
  g.gain.setValueAtTime(.16*near*Math.random(),t);g.gain.exponentialRampToValueAtTime(.0001,t+long)
  src.connect(f);f.connect(g);g.connect(fires.gain);src.start(t,Math.random()*.8,long);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect()}
}
