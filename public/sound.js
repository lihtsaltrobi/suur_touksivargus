// Procedural Web Audio: footsteps, engines, impacts and shots, synthesised without files.
// Pure rules come first so they can be tested without a browser.
import {setting} from './settings-list.js' // B2040
import {vehicles} from './motion.js'
import {table} from './car-types.js'
import {steps,fast} from './surface-rules.js'
import {load,level,brightness,rasp,lope,limiter,shifted,backfires} from './engine-rules.js'
import {dealer} from './variety-rules.js'
import {placed} from './spatial-rules.js'
import {loudness} from './distance-rules.js'
import {open as clearWay,arrive,voices} from './propagation-rules.js'
import {rumble,pulse} from './rumble.js'
import {bang,note,clink} from './rumble-rules.js'
import {amount,door as doorAt,glide,glideParams,mix,shut} from './cabin-rules.js'
import {voiceOf,layers,wave,knockFloor} from './engine-voices-rules.js'

// Engine voices. idle and top are the old oscillator pitches in Hz (still reported as the pitch), quiet and loud the
// gain at rest and at top speed, gears the gearbox. B1611: what the engine sounds like (cylinders, firing, layers)
// is engine-voices-rules.js.
export const profiles={
  // B1050: an e-scooter hums low and soft, a near-unison second voice beating gently, no resonant peak.
  Bolt:{wave:'triangle',twin:1.005,idle:110,top:330,gears:1,cutoff:800,q:.7,quiet:.012,loud:.045,electric:1},
  // B1393: pedals tick softly, a skateboard only rolls (whoosh.js), the one-wheeled board hums.
  Bike:{wave:'triangle',twin:1.01,idle:70,top:120,gears:1,cutoff:300,q:.7,quiet:.002,loud:.008,electric:1},
  Cargo:{wave:'triangle',twin:1.01,idle:64,top:108,gears:1,cutoff:280,q:.7,quiet:.002,loud:.009,electric:1},
  Quad:{wave:'square',twin:.5,idle:50,top:172,gears:3,cutoff:900,quiet:.06,loud:.16},
  Skate:{wave:'triangle',twin:1.01,idle:60,top:95,gears:1,cutoff:260,q:.7,quiet:.002,loud:.012,electric:1},
  Solo:{wave:'triangle',twin:1.004,idle:95,top:290,gears:1,cutoff:700,q:.7,quiet:.012,loud:.045,electric:1},
  Sidecar:{wave:'square',twin:.5,idle:42,top:140,gears:4,cutoff:800,quiet:.06,loud:.15}, // B2276
  Moto:{wave:'square',twin:1.01,idle:58,top:235,gears:5,cutoff:1400,quiet:.05,loud:.15},
  ...table(c=>c.sound), // B2127: the cars, car-types.js
  Van:{wave:'sawtooth',twin:.5,idle:36,top:118,gears:4,cutoff:480,quiet:.09,loud:.2},
  Truck:{wave:'sawtooth',twin:.5,idle:29,top:88,gears:6,cutoff:380,quiet:.11,loud:.23},
  Rig:{wave:'sawtooth',twin:.5,idle:25,top:76,gears:6,cutoff:360,quiet:.12,loud:.25},
  Timber:{wave:'sawtooth',twin:.5,idle:25,top:80,gears:6,cutoff:370,quiet:.12,loud:.25},
  BinLorry:{wave:'sawtooth',twin:.5,idle:27,top:84,gears:6,cutoff:375,quiet:.12,loud:.24},
  Bus:{wave:'sawtooth',twin:.5,idle:28,top:86,gears:6,cutoff:380,quiet:.11,loud:.22},Troll:{wave:'triangle',twin:1.004,idle:70,top:240,gears:1,cutoff:620,q:.7,quiet:.01,loud:.06,electric:1}, // B2443
  Dozer:{wave:'square',twin:.5,idle:27,top:58,gears:2,cutoff:340,quiet:.13,loud:.24},
  Tank:{wave:'sawtooth',twin:.5,idle:22,top:60,gears:4,cutoff:300,quiet:.15,loud:.27}, // B1572
  Tractor:{wave:'square',twin:.5,idle:24,top:52,gears:4,cutoff:320,quiet:.13,loud:.24} // B1563: a slow diesel
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
// Skis and a horse are no vehicles: no top speed, no engine.
const share=(type,speed)=>vehicles[type]?clamp(Math.abs(speed||0)/vehicles[type].speed,0,1):0
// 0 at rest, 1 at the top of the last gear; each upshift drops back to 45 %.
export function rpm(type,speed){
  if(!profiles[type])return 0
  const n=profiles[type].gears,x=share(type,speed)*n,gear=Math.min(n-1,Math.floor(x)),within=x-gear
  return gear?.45+.55*within:within
}
// Cars with the driving model report their own engine revs (p.rpm, 0 to 1) from the gearbox.
const revs=p=>vehicles[p.ride]?.mass&&Number.isFinite(p.rpm)?clamp(p.rpm,0,1):rpm(p.ride,p.speed)
export const enginePitch=(type,speed,revs=rpm(type,speed))=>profiles[type]?profiles[type].idle+(profiles[type].top-profiles[type].idle)*revs:0
// Tyre screech: silent below a light slide or at a crawl, loudest in a fast full slide.
export const screechLevel=(skid,speed)=>skid>.15?Math.min(1,(skid-.15)/.6)*clamp((Math.abs(speed||0)-3)/8,0,1)*.2:0
// An electric motor has no idle: it fades to silence below 1.5 m/s instead of humming at a standstill.
export const engineLevel=(type,speed,wear=0)=>!profiles[type]||wear>=3?0:(profiles[type].quiet+(profiles[type].loud-profiles[type].quiet)*share(type,speed))*(profiles[type].electric?clamp(Math.abs(speed||0)/1.5,0,1):1)
// Metres per footstep: about 3.5 steps a second walking at 4.7 m/s, 4.5 sprinting at 8 m/s.
export const stride=speed=>clamp(.75+.13*speed,.8,1.9)
// Add this frame's horizontal travel; true when a foot lands. Stopping, warps and flight reset the count.
export function pace(s,moved,dt,walking){
  if(!walking||moved<.002||moved>2.5){s.walked=.9;return false}
  s.walked+=moved
  const length=stride(moved/dt)
  if(s.walked<length)return false
  s.walked%=length;return true
}
export const thudLevel=strength=>strength>=1?Math.min(1,.2+strength/14):0
// B1321: loudness over distance comes from distance-rules.js: kept within a few metres, then 6 dB less with each
// doubling, fading smoothly to nothing where the kind of sound stops carrying.
export const shotLevel=metres=>loudness('shot',metres)

const state={voice:null,muted:false,steps:0,thuds:0,shots:0,pings:0,ticks:0,clangs:0,blips:0,munches:0,beeps:0,rustles:0,barks:0,buzz:0,pops:0,ride:'',engine:0,pitch:0,screech:0,load:0,rasp:0,lope:0,limit:false,backfires:0,dealt:{},placed:0,dulled:0,booms:0,engines:0,cabin:mix(0),view:'chase',door:0,lagged:0,muffled:0,capped:0,heard:null}
const browser=typeof window!=='undefined'
try{state.muted=browser&&localStorage.getItem('sound')==='off'}catch{}
// B2040: how loud everything is, 0 to 100 % of LOUD; the music has its own volume beside it (music.js).
const LOUD=.35
export const knownVolume=v=>v===null||v===undefined||v===''||!Number.isFinite(+v)?100:Math.max(0,Math.min(100,Math.round(+v)))
let volume=100
try{if(browser)volume=knownVolume(localStorage.getItem('soundVolume'))}catch{}
export function setVolume(v){
  volume=knownVolume(v)
  try{if(browser)localStorage.setItem('soundVolume',volume)}catch{}
  if(ctx)for(const g of [master,speech])g.gain.setTargetAtTime(LOUD*volume/100,ctx.currentTime,.05)
}
const clear=20000,muffled=480
let ctx=null,wet=null,drowned=false,master,speech,street,noise,engine,screech,cabin,next=0,pedalNow=null,fresh=0
const last={x:NaN,z:NaN,walked:.9}
// B2212: the ear is under water, or comes up again (deep.js).
export function drown(on){drowned=!!on;if(wet)wet.frequency.setTargetAtTime(on?muffled:clear,ctx.currentTime,on?.05:.12)}
export const drownedAt=()=>wet?.frequency.value??(drowned?muffled:clear)
export const status=()=>({...state,context:ctx?.state||'none'})
// B1330: the cabin nodes as they are now, for the browser check.
export const cabinNodes=()=>cabin&&{engineHz:cabin.hull.frequency.value,engineGain:cabin.trim.gain.value,streetHz:cabin.dull.frequency.value,streetGain:cabin.street.gain.value,engines:state.engines}

function build(){
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return
  try{
    ctx=new AC()
    master=ctx.createGain();master.gain.value=LOUD*volume/100
    // B1586: easier on the ears: a gentle cut of the hiss above 4 kHz and a soft compressor that holds back
    // the peaks (a shot, a crash) so the quiet things (steps, distant cars) need not be loud to be heard.
    const shelf=ctx.createBiquadFilter(),glue=ctx.createDynamicsCompressor()
    shelf.type='highshelf';shelf.frequency.value=4000;shelf.gain.value=-5
    glue.threshold.value=-20;glue.knee.value=14;glue.ratio.value=3;glue.attack.value=.008;glue.release.value=.25
    // B1776: spoken words go beside the master, as loud, so that the echo (reverb.js) can take less of them.
    speech=ctx.createGain();speech.gain.value=master.gain.value;speech.connect(shelf)
    // B2212: under water everything the town and the boat make goes through this one filter (drown); words and the sonar, which one
    // hears inside the hull, do not. The ear is the same either way: no sound knows of it.
    wet=ctx.createBiquadFilter();wet.type='lowpass';wet.Q.value=.6;wet.frequency.value=drowned?muffled:clear
    master.connect(wet);wet.connect(shelf);shelf.connect(glue);glue.connect(ctx.destination)
    // B1330: the street bus: what is heard from outside the player's ride goes through one gain and one low-pass,
    // and the own engine and tyres through another low-pass and trim (cabin-rules.js). Made once per context.
    const lane=ctx.createGain(),dull=ctx.createBiquadFilter(),hull=ctx.createBiquadFilter(),trim=ctx.createGain()
    dull.type=hull.type='lowpass';dull.Q.value=hull.Q.value=.5;dull.frequency.value=16000;hull.frequency.value=20000
    lane.connect(dull);dull.connect(master);hull.connect(trim);trim.connect(master)
    street=lane;cabin={street:lane,dull,hull,trim}
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    // B1611: the engine is built from its exhaust pulses (engine-voices-rules.js). Made once for the session:
    // a and b play one engine cycle (a PeriodicWave per vehicle type; b a hair sharp, for body) into the low-pass
    // and the exhaust body resonance; the rasp (B1327) an octave over the firing; the intake (noise rising with the
    // load); a diesel's knock (noise opened by narrow clicks at the pulses); a turbo whistle; and for an electric
    // motor its whine and the inverter's. All of it wobbles at idle (`pulse` by `depth`, B1327) and then follows
    // the engine's loudness (`gain`) into the cabin mix (B1330).
    const osc=(type='sine')=>{const o=ctx.createOscillator();o.type=type;return o},amp=(v=0)=>{const g=ctx.createGain();g.gain.value=v;return g}
    const band=(type,hz,q)=>{const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;return f}
    const loop=()=>{const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;return s}
    const a=osc(),b=osc(),mix=amp(.35),filter=band('lowpass',600,1.6),body=band('peaking',120,1.4),tone=amp(1)
    const c=osc('sawtooth'),edge=band('bandpass',900,1.2),raspGain=amp()
    const air=loop(),intakeF=band('bandpass',1000,1),intake=amp()
    const grit=loop(),knockF=band('bandpass',2200,1.2),clatter=amp(),knock=osc(),knockDepth=amp()
    const turbo=osc(),whistle=amp(),motor=osc(),whine=amp(),inverter=osc(),inverterGain=amp()
    const pulse=amp(1),lfo=osc(),depth=amp(),gain=amp()
    lfo.frequency.value=20;body.gain.value=0
    a.connect(filter);b.connect(mix);mix.connect(filter);filter.connect(body);body.connect(tone);tone.connect(pulse)
    c.connect(edge);edge.connect(raspGain);raspGain.connect(pulse)
    air.connect(intakeF);intakeF.connect(intake);intake.connect(pulse)
    grit.connect(knockF);knockF.connect(clatter);clatter.connect(pulse);knock.connect(knockDepth);knockDepth.connect(clatter.gain)
    turbo.connect(whistle);whistle.connect(pulse);motor.connect(whine);whine.connect(pulse);inverter.connect(inverterGain);inverterGain.connect(pulse)
    lfo.connect(depth);depth.connect(pulse.gain);pulse.connect(gain);gain.connect(hull)
    motor.setPeriodicWave(periodic('Bolt'))
    for(const o of [a,b,c,knock,turbo,motor,inverter,lfo])o.start()
    air.start(0,.13);grit.start(0,.61)
    engine={a,b,c,filter,body,tone,edge,rasp:raspGain,intakeF,intake,knockF,clatter,knock,knockDepth,turbo,whistle,motor,whine,inverter,inverterGain,lfo,depth,gain,type:'',bounce:false};state.engines++
    // Screech: looping noise through a narrow band-pass, silent until the tyres slide.
    const squeal=ctx.createBiquadFilter(),squealGain=ctx.createGain(),src=ctx.createBufferSource()
    squeal.type='bandpass';squeal.frequency.value=1250;squeal.Q.value=5;squealGain.gain.value=0
    src.buffer=noise;src.loop=true;src.connect(squeal);squeal.connect(squealGain);squealGain.connect(hull);src.start()
    screech={filter:squeal,gain:squealGain}
  }catch{ctx=null}
}
// B1611: the PeriodicWaves of the engine voices, made once a context for each type heard (engine-voices-rules.js).
const periodics=new WeakMap()
export function periodic(type,which='tone',context=ctx){
  const key=type+':'+which
  let m=periodics.get(context)
  if(!m)periodics.set(context,m=new Map())
  if(!m.has(key)){const {real,imag}=wave(type,which);m.set(key,context.createPeriodicWave(real,imag))}
  return m.get(key)
}
function start(){
  if(state.muted||!browser||document.hidden)return
  if(!ctx)build()
  if(ctx?.state==='suspended')ctx.resume().catch(()=>{})
}
const live=()=>ctx&&!state.muted&&ctx.state==='running'
// The running context and master gain for music.js, or null while muted, suspended or before the first gesture.
// speech: where a voice goes instead of the master (B1776).
export const audio=()=>live()?{ctx,master,speech}:null
// B1330: the same for sounds of the street around the player (traffic, sirens, people, music out there): they are
// dull and quieter from inside a shut ride (cabin-rules.js).
export const outside=()=>live()?{ctx,master:street}:null
// The cabin mix now (amount 0 to 1 and its levels), for the street sounds that keep their own filters.
export const heardFrom=()=>state.cabin
function burst(seconds,into,t=ctx.currentTime){
  const src=ctx.createBufferSource()
  src.buffer=noise;src.connect(into);src.start(t,Math.random()*.7,seconds)
}
// B1320: the ears are the camera (spatial.js sets them once a frame). A one-shot sound with a place ({x, y?, z})
// ends in an HRTF panner that only turns it to its direction: how loud it is, the caller's distance already says,
// so the panner does not roll off (rolloff 0). Without a place it goes straight to the master.
const ears={x:0,y:0,z:0,fx:0,fy:0,fz:-1}
let warm=null
export function listen(x,y,z,fx,fy,fz){
  Object.assign(ears,{x,y,z,fx,fy,fz})
  if(!live())return
  // The browser loads its head-related filters only for the first HRTF panner of a context, and until they are
  // in, a panner passes the sound unturned: one made at once has them ready before the first shot.
  if(warm!==ctx){warm=ctx;try{ctx.createPanner().panningModel='HRTF'}catch{}}
  const l=ctx.listener
  if(l.positionX){l.positionX.value=x;l.positionY.value=y;l.positionZ.value=z;l.forwardX.value=fx;l.forwardY.value=fy;l.forwardZ.value=fz;l.upX.value=0;l.upY.value=1;l.upZ.value=0}
  else{l.setPosition(x,y,z);l.setOrientation(fx,fy,fz,0,1,0)}
}
// B1201: the way a placed sound takes to the ears past the houses (hush.js sets it: propagation-rules.js), or none.
let way=null
export const through=fn=>{way=fn}
const alive=[]
// B1321, B1201: where a one-shot sound of `kind` at `at`, `metres` away, goes and when it starts. Past a few metres it
// loses its highs to the air (a low-pass by distance), a house in between takes more of them and some loudness
// (round a corner less than through a block), and from 20 m on it arrives late, as fast as sound goes (343 m/s).
// At most `voices` such sounds play at once; past that a new one is left out (null). seconds: how long it lasts.
function send(kind,at,metres=0,seconds=1){
  const now=ctx.currentTime
  while(alive.length&&alive[0]<=now)alive.shift()
  if(alive.length>=voices){state.capped++;return null}
  const where=placed(at),path=where&&metres>2&&way?way(at)||clearWay:clearWay,a=arrive(metres,path),into=metres>2?street:master
  const t=now+a.lag,end=t+seconds
  alive.push(end);alive.sort((a,b)=>a-b)
  if(a.lag)state.lagged++
  state.heard={kind,metres,level:a.level,hz:a.hz,lag:a.lag,via:path.via,walls:path.walls,detour:path.detour,shell:path.shell}
  let dest=where?panner(at,into):into
  if(a.level<.999){const g=ctx.createGain();g.gain.value=a.level;g.connect(dest);dest=g}
  if(a.hz<19000){const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=a.hz;low.Q.value=.5;low.connect(dest);dest=low;state.dulled++}
  if(path.via!=='open')state.muffled++
  return {dest,t}
}
function panner(at,into=master){
  state.placed++
  const pan=ctx.createPanner()
  pan.panningModel='HRTF';pan.distanceModel='linear';pan.rolloffFactor=0;pan.refDistance=1;pan.maxDistance=1e4
  const y=Number.isFinite(at.y)?at.y:ears.y
  if(pan.positionX){pan.positionX.value=at.x;pan.positionY.value=y;pan.positionZ.value=at.z}else pan.setPosition(at.x,y,at.z)
  pan.connect(into)
  return pan
}
// B1335: the next variant of a kind of sound (variety-rules.js): factors for its pitch, loudness and brightness.
const deal=dealer()
function pick(kind){const v=deal(kind);state.dealt[kind]=v.n;return v}
// Envelope: 5 ms (or attack) rise to peak, exponential fall to silence after length seconds.
function envelope(param,t,peak,length,attack=.005){
  param.cancelScheduledValues(t);param.setValueAtTime(0,t)
  param.linearRampToValueAtTime(peak,t+attack);param.exponentialRampToValueAtTime(.0001,t+length)
}
// B2432: by how far off it struck (thunder-rules.js sounds): near a crack and a bright roar at once, far off a low roll that swells and comes back.
export function thunder({level=.6,hz=185,swell=.12,long=3,crack=0}={}){
  if(!live())return
  const t=ctx.currentTime,filter=ctx.createBiquadFilter(),gain=ctx.createGain(),v=pick('thunder'),l=long*(2-v.pitch),g=gain.gain,loud=.85*level*v.level
  filter.type='lowpass';filter.frequency.setValueAtTime(hz*v.bright,t);filter.frequency.exponentialRampToValueAtTime(Math.max(70,hz*.3),t+l)
  g.setValueAtTime(0,t);g.linearRampToValueAtTime(loud,t+swell)
  // It rolls: the far ends of the bolt are heard later than the near one.
  for(const [at,k] of [[.22,.45],[.34,.75],[.52,.28],[.64,.42]])g.linearRampToValueAtTime(loud*k*(.85+.3*Math.random()),t+swell+(l-swell)*at)
  g.exponentialRampToValueAtTime(.0001,t+l)
  filter.connect(gain);gain.connect(street)
  const src=ctx.createBufferSource()
  src.buffer=noise;src.loop=true;src.connect(filter);src.start(t);src.stop(t+l+.05)
  if(crack<.05)return
  const high=ctx.createBiquadFilter(),snap=ctx.createGain(),s=ctx.createBufferSource()
  high.type='bandpass';high.frequency.value=1500*v.pitch;high.Q.value=.5;envelope(snap.gain,t,.5*crack*v.level,.35,.004)
  s.buffer=noise;s.loop=true;s.connect(high);high.connect(snap);snap.connect(street);s.start(t);s.stop(t+.4)
}
let lastHorn=-Infinity
export function horn(distance,at){
  if(!live()||ctx.currentTime-lastHorn<2)return
  const go=send('horn',at,distance,.45)
  if(!go)return
  lastHorn=ctx.currentTime
  const {t,dest}=go,v=pick('horn')
  for(const hz of [365,438]){
    const gain=ctx.createGain(),osc=ctx.createOscillator()
    osc.type='triangle';osc.frequency.value=hz*v.pitch
    envelope(gain.gain,t,.14*loudness('horn',distance)*v.level,.4,.04)
    osc.connect(gain);gain.connect(dest);osc.start(t);osc.stop(t+.42)
  }
}
// B2238: a tram rings its bell for somebody on the rails: two strokes on a gong.
let lastBell=-Infinity
export function tramBell(distance,at){
  if(!live()||ctx.currentTime-lastBell<1.5)return
  const go=send('horn',at,distance,1)
  if(!go)return
  lastBell=ctx.currentTime
  const {t,dest}=go,loud=loudness('horn',distance)
  for(const after of [0,.28])for(const [hz,part] of [[880,.13],[1760,.05],[2420,.03]]){
    const gain=ctx.createGain(),osc=ctx.createOscillator()
    osc.frequency.value=hz;envelope(gain.gain,t+after,part*loud,.7)
    osc.connect(gain);gain.connect(dest);osc.start(t+after);osc.stop(t+after+.75)
  }
}
// B2378: a bronze bell moved by the wind: one soft stroke that dies away slowly.
export function windBell(metres,at,loud=1){
  if(!live())return
  const go=send('horn',at,metres,4);if(!go)return
  const {t,dest}=go,level=Math.max(0,1-metres/150)*loud
  for(const [hz,part,long] of [[392,.05,3.6],[784,.07,3],[938,.035,2.2],[1176,.03,1.6],[1568,.02,1]]){
    const gain=ctx.createGain(),osc=ctx.createOscillator()
    osc.frequency.value=hz;envelope(gain.gain,t,part*level,long,.008)
    osc.connect(gain);gain.connect(dest);osc.start(t);osc.stop(t+long+.05)
  }
}
// B1807: a policeman's whistle: two shrill tones close together, trilled, twice.
export function whistle(metres){
  if(!live())return
  try{
    const now=ctx.currentTime,loud=Math.max(0,1-metres/60)*.1
    for(const [at,len] of [[0,.16],[.22,.5]])for(const hz of [2350,2480]){
      const t=now+at,gain=ctx.createGain(),osc=ctx.createOscillator(),pea=ctx.createOscillator(),depth=ctx.createGain()
      osc.frequency.value=hz;pea.frequency.value=32;depth.gain.value=90;pea.connect(depth);depth.connect(osc.frequency)
      envelope(gain.gain,t,loud,len,.02);osc.connect(gain);gain.connect(street)
      osc.start(t);pea.start(t);osc.stop(t+len+.05);pea.stop(t+len+.05)
    }
  }catch{}
}
// B1394: a ferry blows one long low note as it leaves.
export function foghorn(metres){
  if(!live())return
  const t=ctx.currentTime,loud=Math.max(0,1-metres/450)*.3,low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=420;low.connect(street)
  for(const [hz,share] of [[87,1],[110,.7],[174,.35]]){
    const gain=ctx.createGain(),osc=ctx.createOscillator()
    osc.type='sawtooth';osc.frequency.value=hz;envelope(gain.gain,t,loud*share,3.4,.35)
    osc.connect(gain);gain.connect(low);osc.start(t);osc.stop(t+3.5)
  }
}
// B1325: what the player walks on; surface.js keeps it up to date.
export const ground={kind:'asphalt'}
function step(quick){
  state.steps++;state.surface=ground.kind
  if(!live())return
  try{
    for(const [delay,hz,spread,q,loud,length] of steps[ground.kind]||steps.asphalt){
      const t=ctx.currentTime+delay,gain=ctx.createGain(),filter=ctx.createBiquadFilter(),src=ctx.createBufferSource()
      filter.type='bandpass';filter.Q.value=q;filter.frequency.value=(hz+Math.random()*spread)*(quick?fast.pitch:1)
      envelope(gain.gain,t,loud*(quick?fast.loud:1)*(.68+Math.random()*.18),length) // B1586: a little softer, less uneven
      src.buffer=noise;src.connect(filter);filter.connect(gain);gain.connect(master);src.start(t,Math.random()*.7,length+.03)
    }
  }catch{}
}
// A thud is low-passed noise plus a sine that falls from 120 to 45 Hz, longer and brighter for harder hits.
export function thud(strength){
  const level=thudLevel(strength)
  if(!level)return
  rumble(level,140+120*level) // B1591: a crash or a blow shakes the pad
  state.thuds++
  if(!live())return
  try{
    const t=ctx.currentTime,length=.18+.17*level,gain=ctx.createGain(),filter=ctx.createBiquadFilter(),osc=ctx.createOscillator(),v=pick('thud')
    filter.type='lowpass';filter.frequency.value=(220+380*level)*v.bright
    osc.frequency.setValueAtTime(120*v.pitch,t);osc.frequency.exponentialRampToValueAtTime(45*v.pitch,t+length)
    envelope(gain.gain,t,.9*level*v.level,length,.004)
    filter.connect(gain);osc.connect(gain);gain.connect(master)
    burst(length,filter);osc.start(t);osc.stop(t+length+.05)
  }catch{}
}
// An explosion is a long low roar of noise over a sine that sinks from 90 to 28 Hz, fading with distance.
export const boomLevel=metres=>loudness('boom',metres)
export function boom(metres,at){
  const level=boomLevel(metres)
  if(!level)return
  pulse(bang(metres)) // B2141
  state.thuds++;state.booms++
  if(!live())return
  try{
    const go=send('boom',at,metres,2.3)
    if(!go)return
    const {t,dest}=go,gain=ctx.createGain(),filter=ctx.createBiquadFilter(),osc=ctx.createOscillator(),v=pick('boom')
    filter.type='lowpass';filter.frequency.setValueAtTime(900*v.bright,t);filter.frequency.exponentialRampToValueAtTime(120*v.bright,t+1.6)
    osc.frequency.setValueAtTime(90*v.pitch,t);osc.frequency.exponentialRampToValueAtTime(28*v.pitch,t+1.2)
    envelope(gain.gain,t,1.1*level*v.level,2.2,.01)
    filter.connect(gain);osc.connect(gain);gain.connect(dest)
    const src=ctx.createBufferSource()
    src.buffer=noise;src.loop=true;src.connect(filter);src.start(t);src.stop(t+2.3);osc.start(t);osc.stop(t+1.3)
  }catch{}
}
// A shot is band-passed noise at 1.8 kHz for 140 ms with a 160 to 60 Hz body, fading with distance.
export function shot(metres,tone=1,at){
  const level=shotLevel(metres)
  if(!level)return
  state.shots++
  if(!live())return
  try{
    const go=send('shot',at,metres,.2)
    if(!go)return
    const {t,dest}=go,gain=ctx.createGain(),filter=ctx.createBiquadFilter(),osc=ctx.createOscillator(),v=pick('shot')
    filter.type='bandpass';filter.frequency.value=1800*tone*v.bright;filter.Q.value=.7
    osc.frequency.setValueAtTime(160*tone*v.pitch,t);osc.frequency.exponentialRampToValueAtTime(60*tone*v.pitch,t+.08)
    envelope(gain.gain,t,.55*level*v.level,.14,.001)
    filter.connect(gain);osc.connect(gain);gain.connect(dest)
    burst(.15,filter,t);osc.start(t);osc.stop(t+.12)
  }catch{}
}
// B872: a tyre shot flat is a sharp crack and a short falling hiss of air.
export function pop(metres,at){
  const level=loudness('pop',metres)
  if(!level)return
  state.pops++
  if(!live())return
  try{
    const go=send('pop',at,metres,.8)
    if(!go)return
    const {t,dest}=go,gain=ctx.createGain(),filter=ctx.createBiquadFilter(),v=pick('pop')
    filter.type='highpass';filter.frequency.setValueAtTime(3200*v.bright,t);filter.frequency.exponentialRampToValueAtTime(900*v.pitch,t+.7)
    envelope(gain.gain,t,.5*level*v.level,.75,.002)
    filter.connect(gain);gain.connect(dest);burst(.8,filter,t)
  }catch{}
}
// B907: a parry rings like struck metal: inharmonic partials over a short noise tick, quieter with distance.
export function clang(metres=0,at){
  if(metres<8)pulse(clink) // B2141
  const level=loudness('clang',metres)*2.5
  if(!(level>0))return
  state.clangs++
  if(!live())return
  try{
    const go=send('clang',at,metres,.6)
    if(!go)return
    const {t,dest}=go,gain=ctx.createGain(),filter=ctx.createBiquadFilter(),v=pick('clang')
    filter.type='highpass';filter.frequency.value=2500*v.bright
    envelope(gain.gain,t,Math.min(.5,.35*level*v.level),.55,.002)
    filter.connect(gain);gain.connect(dest);burst(.04,filter,t)
    for(const [f,share] of [[620,1],[1490,.6],[2370,.4],[3310,.25]]){
      const osc=ctx.createOscillator(),g=ctx.createGain()
      osc.frequency.setValueAtTime(f*v.pitch,t);g.gain.value=share*.3
      osc.connect(g);g.connect(gain);osc.start(t);osc.stop(t+.6)
    }
  }catch{}
}
// B1384: a pane or a lamp breaking: a bright burst of noise and a handful of high tinkles after it.
export function shatter(metres=0,at){
  const level=loudness('shatter',metres)*2.5
  if(!(level>0))return
  state.clangs++
  if(!live())return
  try{
    const go=send('shatter',at,metres,.5)
    if(!go)return
    const {t,dest}=go,gain=ctx.createGain(),filter=ctx.createBiquadFilter(),v=pick('shatter')
    filter.type='highpass';filter.frequency.value=4200*v.bright
    envelope(gain.gain,t,Math.min(.4,.3*level*v.level),.5,.002)
    filter.connect(gain);gain.connect(dest);burst(.22,filter,t)
    for(let i=0;i<7;i++){
      const when=t+.03+Math.random()*.34,osc=ctx.createOscillator(),g=ctx.createGain()
      osc.frequency.setValueAtTime((2600+Math.random()*3800)*v.pitch,when)
      envelope(g.gain,when,Math.min(.07,.05*level*v.level),.11,.002)
      osc.connect(g);g.connect(dest);osc.start(when);osc.stop(when+.13)
    }
  }catch{}
}
// A rising two-note chime for an incoming phone message.
export function ping(){
  state.pings++;pulse(note)
  if(!live())return
  try{
    const t=ctx.currentTime,gain=ctx.createGain(),osc=ctx.createOscillator()
    osc.frequency.setValueAtTime(1320,t);osc.frequency.setValueAtTime(1760,t+.1)
    envelope(gain.gain,t,.22,.32,.004)
    osc.connect(gain);gain.connect(master);osc.start(t);osc.stop(t+.35)
  }catch{}
}
// B1168: a short dry click when your shot lands, higher and doubled for a headshot.
export function tick(head=false){
  state.ticks++
  if(!live())return
  try{
    const t=ctx.currentTime
    for(const [i,f] of (head?[2400,3300]:[1900]).entries()){
      const gain=ctx.createGain(),osc=ctx.createOscillator(),at=t+i*.045
      osc.type='triangle';osc.frequency.setValueAtTime(f,at);osc.frequency.exponentialRampToValueAtTime(f*.7,at+.05)
      envelope(gain.gain,at,.16,.06,.002)
      osc.connect(gain);gain.connect(master);osc.start(at);osc.stop(at+.07)
    }
  }catch{}
}
// A soft two-note blip when a speech bubble appears over a pedestrian.
export function blip(){
  state.blips++
  if(!live())return
  try{
    const t=ctx.currentTime,gain=ctx.createGain(),osc=ctx.createOscillator()
    osc.frequency.setValueAtTime(620,t);osc.frequency.setValueAtTime(830,t+.05)
    envelope(gain.gain,t,.1,.14,.01)
    osc.connect(gain);gain.connect(master);osc.start(t);osc.stop(t+.17)
  }catch{}
}
// B856: a pet's bark (a dog's two woofs) or hiss (a cat): a falling square tone through noise.
export function bark(cat=false,metres=0,at){
  state.barks++
  if(!live())return
  try{
    const go=send('bark',at,metres,.6)
    if(!go)return
    const v=pick('bark'),level=loudness('bark',metres)*.3*v.level,{dest}=go
    for(let i=0;i<(cat?1:2);i++){
      const t=go.t+i*.2*(2-v.pitch),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
      filter.type=cat?'highpass':'bandpass';filter.frequency.value=(cat?2600:700)*v.bright;filter.Q.value=cat?.7:2
      envelope(gain.gain,t,level,cat?.55:.16,.004)
      filter.connect(gain);gain.connect(dest)
      if(cat)burst(.6,filter,t)
      else{
        const osc=ctx.createOscillator();osc.type='square'
        osc.frequency.setValueAtTime(520*v.pitch,t);osc.frequency.exponentialRampToValueAtTime(240*v.pitch,t+.14)
        osc.connect(filter);osc.start(t);osc.stop(t+.17)
      }
    }
  }catch{}
}
// Three crunchy bites of crackling: short band-passed noise bursts, a little brighter each time.
// One bite, or a low gulp of a drink.
export function munch(sip){
  state.munches++
  if(!live())return
  try{
    for(let i=0;i<3;i++){
      const t=ctx.currentTime+.22+i*(sip?.11:.07),gain=ctx.createGain(),filter=ctx.createBiquadFilter(),src=ctx.createBufferSource()
      filter.type='bandpass';filter.frequency.value=sip?330-i*45:1500+i*400;filter.Q.value=sip?5:1.5
      envelope(gain.gain,t,.5,.12,.003)
      src.buffer=noise;src.connect(filter);filter.connect(gain);gain.connect(master);src.start(t,Math.random()*.7,.14)
    }
  }catch{}
}
// B1753: a cash machine's key: a short clean beep, or a low one for a key that does nothing now.
export function beep(ok=true){
  state.beeps++
  if(!live())return
  try{
    const t=ctx.currentTime,gain=ctx.createGain(),osc=ctx.createOscillator()
    osc.type='triangle';osc.frequency.value=ok?1480:440
    envelope(gain.gain,t,ok?.13:.1,ok?.09:.14,.002)
    osc.connect(gain);gain.connect(master);osc.start(t);osc.stop(t+.16)
  }catch{}
}
// B2357: something falls into the water: strength 0 (a cone) to 1 (a car), fainter by the metres.
export function splash(strength,metres=0){
  const level=(.3+.7*Math.min(1,strength))*Math.max(0,1-metres/60)**2
  if(level<.02||!live())return
  try{
    const t=ctx.currentTime,last=.35+.6*strength,gain=ctx.createGain(),filter=ctx.createBiquadFilter(),src=ctx.createBufferSource()
    filter.type='bandpass';filter.Q.value=.6;filter.frequency.setValueAtTime(1900-900*strength,t);filter.frequency.exponentialRampToValueAtTime(420-180*strength,t+last)
    envelope(gain.gain,t,.5*level,last,.012)
    src.buffer=noise;src.loop=true;src.connect(filter);filter.connect(gain);gain.connect(street);src.start(t,Math.random()*.7);src.stop(t+last+.05)
  }catch{}
}
// B1753: the note counter: one paper-like hiss chopped into some twenty flicks a second.
export function rustle(seconds=.6){
  state.rustles++
  if(!live())return
  try{
    const t=ctx.currentTime+.02,gain=ctx.createGain(),filter=ctx.createBiquadFilter(),src=ctx.createBufferSource()
    filter.type='bandpass';filter.frequency.value=2600;filter.Q.value=.8;gain.gain.setValueAtTime(0,t)
    for(let at=t,i=0;at<t+seconds;at+=.048,i++){gain.gain.setValueAtTime(i%3?.3:.42,at);gain.gain.exponentialRampToValueAtTime(.02,at+.042)}
    gain.gain.setValueAtTime(0,t+seconds+.05)
    src.buffer=noise;src.loop=true;src.connect(filter);filter.connect(gain);gain.connect(master);src.start(t,Math.random()*.7);src.stop(t+seconds+.06)
  }catch{}
}
// B1408: a coffee machine: the pump hums, the coffee runs into the cup.
export function pour(seconds=3){
  if(!live())return
  try{
    const t=ctx.currentTime+.1,hum=ctx.createOscillator(),low=ctx.createGain(),src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),run=ctx.createGain()
    const swell=(g,peak,at,end)=>{g.setValueAtTime(0,at);g.linearRampToValueAtTime(peak,at+.15);g.setValueAtTime(peak,end-.25);g.linearRampToValueAtTime(0,end)}
    hum.type='triangle';hum.frequency.value=98;swell(low.gain,.1,t,t+seconds);hum.connect(low);low.connect(master);hum.start(t);hum.stop(t+seconds)
    src.buffer=noise;src.loop=true;filter.type='bandpass';filter.Q.value=2.2;filter.frequency.setValueAtTime(700,t);filter.frequency.linearRampToValueAtTime(1500,t+seconds)
    swell(run.gain,.13,t+.4,t+seconds);src.connect(filter);filter.connect(run);run.connect(master);src.start(t);src.stop(t+seconds)
  }catch{}
}
// B1327: the driver's pedal this frame (-1 to 1), from rides.js. Unset for two frames, there is none: a passenger.
export function pedal(forward){pedalNow=forward;fresh=2}
// A few pops in the exhaust, as a sporty engine lifts off at high revs.
function backfire(){
  state.backfires++
  if(!live())return
  try{
    for(let i=0,n=2+Math.floor(Math.random()*2);i<n;i++){
      const t=ctx.currentTime+.05+i*(.07+Math.random()*.08),gain=ctx.createGain(),filter=ctx.createBiquadFilter(),src=ctx.createBufferSource()
      filter.type='bandpass';filter.frequency.value=500+Math.random()*500;filter.Q.value=1.1
      envelope(gain.gain,t,.22*Math.max(.3,state.engine/.2),.05,.002)
      src.buffer=noise;src.connect(filter);filter.connect(gain);gain.connect(master);src.start(t,Math.random()*.7,.08)
    }
  }catch{}
}
// B1337: footfall.js times the player's steps to the heels of the figure; until it does, the distance does.
let timed=false
export const timeSteps=on=>{timed=!!on}
export const footstep=quick=>step(quick)
// B1330: what the cabin mix hears from: view 'inside' (ears in the cabin) or 'chase', aboard (a passenger of public
// transport). force: test overrides {view, door, window}.
const force={}
export const listenFrom=o=>{for(const k of ['view','door','window'])if(o&&k in o)force[k]=o[k];else if(!o)delete force[k]}
function hearCabin(dt,p,ear){
  const ride=p.ride||'',clock=last.clock||0
  if(shut(ride)&&!shut(last.ride||''))last.enteredAt=clock
  last.ride=ride
  const view=force.view??ear.view??'chase',door=force.door??(shut(ride)?doorAt(clock-(last.enteredAt??-9)):0)
  const target=amount({ride,aboard:!!ear.aboard,view,door,window:force.window??0})
  state.view=view;state.door=door;state.cabin=mix(glide(state.cabin.amount,target,dt))
}
// B1611: the browser check holds the revs and the load ({revs, load}; null lets go) and reads the engine voice:
// its kind, the layers by the rules and what the nodes play now.
const forced={}
export function forceEngine(o){forced.revs=o?.revs??undefined;forced.load=o?.load??undefined}
export function engineVoice(){
  const v=state.voice&&voiceOf(state.ride)
  return v&&{ride:state.ride,kind:v.kind,cylinders:v.cylinders,strokes:v.strokes,pattern:v.pattern,electric:!!v.electric,...state.voice,level:state.engine,
    nodes:engine&&{cycle:engine.a.frequency.value,body:engine.body.frequency.value,bodyDb:engine.body.gain.value,lowpass:engine.filter.frequency.value,
      intake:engine.intake.gain.value,clatter:engine.knockDepth.gain.value,knock:engine.knock.frequency.value,turbo:engine.whistle.gain.value,
      whine:engine.whine.gain.value,motor:engine.motor.frequency.value,inverter:engine.inverterGain.gain.value,gain:engine.gain.gain.value}}
}
// Called once a frame with the local player and whether they stand on a floor; ear: where the ears are (B1330).
export function update(dt,p,grounded,ear={}){
  const moved=Math.hypot(p.x-last.x,p.z-last.z)||0
  last.x=p.x;last.z=p.z
  if(pace(last,moved,dt,grounded&&p.moving&&!p.ride)&&!timed)step(moved/dt>6)
  // B1327: revs, load and the gearbox set the engine. The pull (smoothed change of speed) stands in for a
  // passenger's pedal; a ride without a gearbox model shifts where its revs fall in one step.
  const spec0=profiles[p.ride],r=p.ride?forced.revs??revs(p):0,speed=p.speed||0,model=vehicles[p.ride]?.mass&&Number.isFinite(p.rpm)
  const pull=dt>0&&Number.isFinite(last.speed)?(speed-last.speed)/dt:0
  last.speed=speed;last.pull=(last.pull||0)*.9+clamp(pull,-20,20)*.1;last.clock=(last.clock||0)+dt
  const before=state.load,foot=fresh>0?pedalNow:null;fresh--
  state.load=p.ride?forced.load??load(foot,speed,p.gear,last.pull):0
  if(p.ride&&!model&&shifted(last.revs??r,r))last.shiftFor=.12
  last.shiftFor=Math.max(0,(last.shiftFor||0)-dt);last.revs=r
  state.ride=p.ride||'';state.engine=p.ride?level(spec0,engineLevel(p.ride,p.speed,p.wear),share(p.ride,p.speed),r,state.load,p.shift>0||last.shiftFor>0):0
  state.pitch=p.ride?enginePitch(p.ride,p.speed,r):state.pitch
  // B1611: the engine voice of the ride (engine-voices-rules.js): its firing and its layers at these revs and load.
  const voice=spec0?voiceOf(p.ride):null
  state.voice=voice?layers(voice,r,state.load):null;state.firing=state.voice?.firing||0
  state.rasp=rasp(spec0,r,state.load);state.lope=p.ride&&voice?lope(spec0,r)*voice.lope:0;state.limit=!!spec0&&!spec0.electric&&limiter(r)
  if(p.ride&&state.engine>0&&backfires(p.ride,r,before,state.load)&&last.clock-(last.popAt??-9)>1.2){last.popAt=last.clock;backfire()}
  state.screech=p.ride?screechLevel(p.skid||0,Math.hypot(p.speed||0,p.side||0)):0
  hearCabin(dt,p,ear)
  if(!live()||ctx.currentTime<next)return
  // Engine parameters move at 20 Hz with short glides instead of every frame.
  const t=ctx.currentTime,spec=profiles[state.ride],L=state.voice;next=t+.05
  if(spec&&engine.type!==state.ride){
    // A new ride: its own cycle wave and knock, at its pitch at once (only here, not every frame).
    engine.type=state.ride
    const tone=periodic(state.ride),knock=periodic(state.ride,'knock')
    engine.a.setPeriodicWave(tone);engine.b.setPeriodicWave(tone);engine.knock.setPeriodicWave(knock)
    const hz=Math.max(1,L.cycle)
    engine.a.frequency.setValueAtTime(hz,t);engine.b.frequency.setValueAtTime(hz*1.003,t);engine.knock.frequency.setValueAtTime(Math.max(1,L.clatter.rate),t)
    engine.motor.frequency.setValueAtTime(Math.max(1,L.whine.hz),t)
  }
  // At the limiter every other tick cuts the ignition: ten bounces a second.
  const bounce=engine.bounce=!!spec&&state.limit&&!engine.bounce
  if(spec){
    const k=bounce?.97:1,open=brightness(voiceOf(state.ride),r,state.load),floor=knockFloor(state.ride)
    engine.a.frequency.setTargetAtTime(Math.max(1,L.cycle*k),t,.06);engine.b.frequency.setTargetAtTime(Math.max(1,L.cycle*k*1.003),t,.06)
    engine.filter.frequency.setTargetAtTime(open,t,.06);engine.filter.Q.setTargetAtTime(spec.q??1.6,t,.06)
    engine.body.frequency.setTargetAtTime(L.body.hz,t,.06);engine.body.Q.setTargetAtTime(L.body.q,t,.06);engine.body.gain.setTargetAtTime(L.body.db,t,.08)
    engine.tone.gain.setTargetAtTime(L.tone,t,.06)
    engine.c.frequency.setTargetAtTime(Math.max(1,L.firing*2*k),t,.06);engine.edge.frequency.setTargetAtTime(open*1.5,t,.06);engine.rasp.gain.setTargetAtTime(state.rasp+L.mech,t,.08)
    engine.intakeF.frequency.setTargetAtTime(L.intake.hz,t,.08);engine.intake.gain.setTargetAtTime(L.intake.level,t,.08)
    engine.knockF.frequency.setTargetAtTime(L.clatter.hz,t,.08);engine.knock.frequency.setTargetAtTime(Math.max(1,L.clatter.rate*k),t,.06)
    engine.clatter.gain.setTargetAtTime(L.clatter.level*floor,t,.08);engine.knockDepth.gain.setTargetAtTime(L.clatter.level,t,.08)
    engine.turbo.frequency.setTargetAtTime(L.turbo.hz,t,.25);engine.whistle.gain.setTargetAtTime(L.turbo.level,t,.2)
    engine.motor.frequency.setTargetAtTime(Math.max(1,L.whine.hz),t,.06);engine.whine.gain.setTargetAtTime(L.whine.level,t,.08)
    engine.inverter.frequency.setTargetAtTime(Math.max(1,L.inverter.hz),t,.08);engine.inverterGain.gain.setTargetAtTime(L.inverter.level,t,.08)
    engine.lfo.frequency.setTargetAtTime(Math.max(4,L.cycle),t,.06);engine.depth.gain.setTargetAtTime(state.lope,t,.1)
  }
  // Mounting fades in over about 0.3 s, dismounting fades out over about 0.75 s.
  engine.gain.gain.setTargetAtTime(state.engine*(bounce?.3:1),t,spec?(state.limit?.01:.1):.25)
  screech.gain.gain.setTargetAtTime(state.screech,t,.04)
  screech.filter.frequency.setTargetAtTime(1100+500*(p.skid||0),t,.08)
  // B1330: the cabin mix glides; no step, so no click when the view, the door or the ride changes.
  const m=state.cabin
  cabin.hull.frequency.setTargetAtTime(m.engineHz,t,glideParams);cabin.trim.gain.setTargetAtTime(m.engineGain,t,glideParams)
  cabin.dull.frequency.setTargetAtTime(m.streetHz,t,glideParams);cabin.street.gain.setTargetAtTime(m.streetGain,t,glideParams)
}
// A drone's rotors, level 0 (out of earshot) to 1 (right here).
let rotor=null,nextBuzz=0
export function buzz(level){
  state.buzz=level
  if(!live()||!rotor&&!level||ctx.currentTime<nextBuzz)return
  const t=ctx.currentTime;nextBuzz=t+.05
  if(!rotor){
    const filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    filter.type='bandpass';filter.frequency.value=900;filter.Q.value=.8;gain.gain.value=0
    for(const hz of [187,194,281]){const osc=ctx.createOscillator();osc.type='sawtooth';osc.frequency.value=hz;osc.connect(filter);osc.start()}
    filter.connect(gain);gain.connect(street);rotor=gain
  }
  rotor.gain.setTargetAtTime(.16*level*level,t,.08)
}
// B1395: the jets at the airport, level 0 (out of earshot) to 1 (one takes off right here).
let jets=null,nextRoar=0
export function roar(level){
  state.roar=level
  if(!live()||!jets&&!level||ctx.currentTime<nextRoar)return
  const t=ctx.currentTime;nextRoar=t+.08
  if(!jets){
    const low=ctx.createBiquadFilter(),gain=ctx.createGain(),src=ctx.createBufferSource(),whine=ctx.createOscillator(),thin=ctx.createGain()
    low.type='lowpass';low.frequency.value=500;low.Q.value=.4;gain.gain.value=0;src.buffer=noise;src.loop=true;src.playbackRate.value=.6
    whine.type='triangle';whine.frequency.value=1150;thin.gain.value=.03
    src.connect(low);whine.connect(thin);thin.connect(low);low.connect(gain);gain.connect(street);src.start();whine.start();jets={gain,low}
  }
  jets.gain.gain.setTargetAtTime(.9*level*level,t,.25);jets.low.frequency.setTargetAtTime(260+level*900,t,.3)
}
export function toggle(){
  state.muted=!state.muted
  try{if(browser)localStorage.setItem('sound',state.muted?'off':'on')}catch{}
  if(state.muted)ctx?.suspend().catch(()=>{})
  else start()
}
setting({id:'sound',tab:'heli',order:10,name:'Kõik helid',help:'Vaigistab kogu mängu. Sama teeb klahv V.',now:()=>!state.muted,pick:on=>{if(on===state.muted)toggle()},reset:()=>{if(state.muted)toggle()}})
setting({id:'soundVolume',tab:'heli',order:20,name:'Üldine helitugevus',help:'Kõik koos: mootorid, tänav, hääled ja muusika.',range:[0,100,5],now:()=>volume,pick:setVolume,reset:()=>setVolume(100)})
if(browser){
  for(const type of ['pointerdown','keydown'])window.addEventListener(type,start,true)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)ctx?.suspend().catch(()=>{})
    else start()
  })
}
