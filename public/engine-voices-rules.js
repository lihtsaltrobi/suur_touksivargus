// B1611 (artur): every machine sounds like itself, not a hum. An engine is heard as its exhaust pulses: a
// four-stroke cylinder fires once every two turns, so the firing pitch is rpm/60 × cylinders/2 (a two-stroke fires
// every turn). One wave of a whole engine cycle (720°, or 360° for a two-stroke) is built from those pulses, with each
// cylinder's own strength and timing: an even straight four repeats at its firing pitch and buzzes, a cross-plane V8's
// two banks fire unevenly and the cycle repeats only every two turns (the burble, "lörin"). Around it: the exhaust
// body resonance, the intake noise rising with load, a diesel's knock (short noisy clicks at the firing rate), a
// lorry's turbo whistle, the mechanical rasp. An electric motor has no firing at all: a clean whine rising with the
// speed and a faint inverter whine above it. Pure, for sound.js, passing.js, the tests and dev/engine-samples.mjs.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const lerp=([a,b],t)=>a+(b-a)*clamp(t)

// The kinds. cylinders and strokes give the firing; pattern the order of the pulses (even, crossplane, or a
// slightly uneven one: rough, its pulses up to 2 × jitter of the firing interval off the beat); amps each cylinder's strength in firing order; pulse the width of one exhaust pulse
// as a share of the firing interval (short: hard and clattery, wide: smooth); idleRpm and redline the rev range;
// body the exhaust resonance in Hz from idle to redline (peaking filter, bodyQ, bodyDb); cutoff the low-pass at
// mid revs (engine-rules.js brightness); intake [Hz, level]; clatter the diesel knock level (knockHz its band);
// turbo the whistle level; mech the steady mechanical layer; lope how much the idle wobbles (engine-rules.js lope).
// electric: no firing; whine [Hz at rest, Hz at top] with whineLevel, inverter [Hz, Hz] with inverterLevel.
export const kinds={
  // Sports car: a cross-plane V8, deep burble at idle, a rising roar, pops on lift-off (engine-rules.js backfires).
  v8:{cylinders:8,strokes:4,pattern:'crossplane',amps:[1,.78,.8,1,.78,1,1,.8],pulse:.55,idleRpm:750,redline:7200,
    body:[95,240],bodyQ:1.8,bodyDb:9,cutoff:1600,intake:[900,.16],clatter:0,turbo:0,mech:.05,lope:1},
  // An ordinary car: an even straight four, a smooth buzz.
  i4:{cylinders:4,strokes:4,pattern:'even',amps:[1,.97,1,.98],pulse:.6,idleRpm:850,redline:6500,
    body:[160,420],bodyQ:1.2,bodyDb:5,cutoff:1100,intake:[1400,.1],clatter:0,turbo:0,mech:.04,lope:.45},
  // A straight six: smoother and richer than the four.
  i6:{cylinders:6,strokes:4,pattern:'even',amps:[1,.95,.98,1,.96,.99],pulse:.62,idleRpm:800,redline:7000,
    body:[140,380],bodyQ:1.4,bodyDb:6,cutoff:1400,intake:[1200,.12],clatter:0,turbo:0,mech:.04,lope:.4},
  // SUV, van, lorry, bus, tractor: a diesel. Hard short pulses, a knock at idle, a low rumble, low revs.
  diesel:{cylinders:4,strokes:4,pattern:'rough',amps:[1,.94,1.04,.95],pulse:.3,idleRpm:700,redline:4300,
    body:[70,170],bodyQ:1.6,bodyDb:7,cutoff:850,intake:[700,.12],clatter:.55,knockHz:2200,turbo:0,mech:.06,lope:.7},
  // A four-stroke single (the quad bike): a thump each other turn.
  single:{cylinders:1,strokes:4,pattern:'even',amps:[1],pulse:.32,idleRpm:1300,redline:8500,
    body:[180,520],bodyQ:2,bodyDb:7,cutoff:1500,intake:[1600,.1],clatter:0,turbo:0,mech:.05,lope:.3},
  // A two-stroke single (the motorbike): ring-ding-ding, every turn, high revs, the expansion chamber singing.
  twostroke:{cylinders:1,strokes:2,pattern:'even',amps:[1],pulse:.45,idleRpm:1600,redline:10500,
    body:[420,1150],bodyQ:3.5,bodyDb:10,cutoff:2400,intake:[2200,.08],clatter:0,turbo:0,mech:.03,lope:.25},
  // An electric car: no firing, a motor whine rising with the speed and a faint inverter whine, quiet.
  electric:{electric:true,cylinders:0,whine:[110,820],whineLevel:1,inverter:[1150,1500],inverterLevel:.18,cutoff:2400,intake:[0,0],clatter:0,turbo:0,mech:0,lope:0},
  // An e-scooter: the same, higher and thinner.
  escooter:{electric:true,cylinders:0,whine:[190,980],whineLevel:1,inverter:[2400,3000],inverterLevel:.12,cutoff:3000,intake:[0,0],clatter:0,turbo:0,mech:0,lope:0},
  // Pedals: no motor at all, only the freewheel ticking while coasting.
  pedal:{electric:true,motor:false,cylinders:0,whine:[0,0],whineLevel:0,inverter:[0,0],inverterLevel:0,tick:[3,24],tickLevel:2,knockHz:3800,cutoff:900,intake:[0,0],clatter:0,turbo:0,mech:0,lope:0}
}
// Every vehicle of the game (motion.js vehicles) and the buses (lamps.js driven(): 'Bus'), as a kind and what
// differs from it. A tram has no engine (passing-rules.js).
export const types={
  Bolt:['escooter'],Solo:['escooter',{whine:[160,760]}],
  Bike:['pedal'],Cargo:['pedal',{tick:[2,18]}],Skate:['pedal',{tickLevel:0}],
  Quad:['single'],Moto:['twostroke'],
  Car:['i4'],Estate:['i4',{body:[150,390]}],
  // B1487: the old estate's five-cylinder warble (an odd count: uneven per turn) and the sedan's smooth six.
  Wagon:['i4',{cylinders:5,amps:[1,.9,.97,.92,1],pattern:'rough',body:[140,360]}],
  Saloon:['i6'],
  // The coupé's flat six behind the axle: a rougher, higher six with pops.
  Coupe:['i6',{pattern:'rough',amps:[1,.85,.97,1,.84,.95],idleRpm:900,redline:7800,body:[170,460],bodyDb:8,cutoff:1800}],
  Sport:['v8'],
  // B1884: a deeper smooth six; an old four that is never quite even; two cylinders of diesel in a plastic box.
  Pemm:['i6',{idleRpm:700,body:[115,330],bodyDb:7,cutoff:1300}],
  Laada:['i4',{pattern:'rough',jitter:.012,amps:[1,.86,.97,.9],idleRpm:900,redline:5800,body:[130,350],bodyDb:6,cutoff:1000,mech:.07,lope:.7}],
  Aiksamm:['diesel',{cylinders:2,amps:[1,.9],idleRpm:1100,redline:3600,body:[130,300],cutoff:1000,clatter:.7,knockHz:2600}],
  // Round 2: an even six, less deep than the Pemm's; a hybrid's soft four that hardly wobbles at idle; no engine at all.
  Aukude:['i6',{idleRpm:750,redline:6600,body:[125,350],bodyDb:5,cutoff:1200}],
  Toidujota:['i4',{pulse:.72,redline:5200,body:[130,310],bodyDb:3,cutoff:780,intake:[1200,.05],mech:.02,lope:.12}],
  Tosla:['electric'],
  // Round 3: a rough working diesel; twelve soft cylinders that one hardly hears.
  Hiiluks:['diesel',{amps:[1,.92,1.05,.93],redline:4000,body:[75,175],clatter:.62,turbo:.03}],
  Fantoom:['i6',{cylinders:12,amps:[1,.98,.99,1,.98,1,.99,1,.98,1,.99,.98],pulse:.8,idleRpm:560,redline:5200,body:[60,170],bodyDb:3,cutoff:620,intake:[900,.04],mech:.01,lope:.05}],
  Crossover:['diesel',{cylinders:6,amps:[1,.95,1.03,.96,1.01,.94],redline:4800,body:[80,190],turbo:.05}],
  SUV:['diesel'],Van:['diesel',{body:[80,180]}],
  Truck:['diesel',{cylinders:6,amps:[1,.95,1.03,.96,1.01,.94],idleRpm:600,redline:2600,body:[55,120],turbo:.07,clatter:.6}],
  Rig:['diesel',{cylinders:6,amps:[1,.95,1.03,.96,1.01,.94],idleRpm:560,redline:2300,body:[48,110],turbo:.08,clatter:.6}],
  Timber:['diesel',{cylinders:6,amps:[1,.95,1.03,.96,1.01,.94],idleRpm:560,redline:2300,body:[48,110],turbo:.08,clatter:.65}],
  Bus:['diesel',{cylinders:6,amps:[1,.95,1.03,.96,1.01,.94],idleRpm:600,redline:2500,body:[55,125],turbo:.07,clatter:.5}],
  Dozer:['diesel',{cylinders:6,idleRpm:650,redline:2100,body:[45,95],clatter:.7,turbo:.04}],
  Tank:['diesel',{cylinders:12,pattern:'even',amps:[1,.94,1.04,.92,1,.96,1.03,.9,1,.95,1.02,.93],idleRpm:600,redline:2600,body:[40,100],bodyDb:9,clatter:.4,turbo:.06}],
  // B1563: the farm tractor: a slow three-cylinder diesel, the clattery one artur means.
  // An electric car without a name, for the samples.
  Electric:['electric'],
  Tractor:['diesel',{cylinders:3,amps:[1,.92,1.05],idleRpm:750,redline:2300,body:[60,130],clatter:.8,pulse:.26}]
}
const cache=new Map()
// The voice of a vehicle type: its kind's parameters with the type's own. An unknown type sounds like a car.
export function voiceOf(type){
  const key=types[type]?type:'Car'
  if(cache.has(key))return cache.get(key)
  const [kind,own]=types[key],v=Object.freeze({type:key,kind,...kinds[kind],...own})
  cache.set(key,v);return v
}
export const kindOf=type=>voiceOf(type).kind
// The revs (0 at idle to 1 at the red line) in revolutions a minute.
export const rpmAt=(v,revs)=>v.electric?0:v.idleRpm+(v.redline-v.idleRpm)*clamp(revs,0,1.03)
// One engine cycle a second: a four-stroke turns twice, a two-stroke once.
export const cycleHz=(v,rpm)=>v.electric?0:rpm/60/(v.strokes/2)
// The firing pitch: rpm/60 × cylinders/2 for a four-stroke, rpm/60 × cylinders for a two-stroke.
export const firingHz=(v,rpm)=>v.electric?0:cycleHz(v,rpm)*v.cylinders

// Where in the cycle (0 to 1) each pulse comes and how strong it is. A cross-plane V8 (firing order
// 1-8-4-3-6-5-7-2) fires every 90° of crank, but its banks take turns unevenly (L R R L R L L R): the right bank's
// pulses reach the tailpipe a little later and weaker, so the pattern repeats only once a cycle. A rough engine's
// pulses wander a few per cent off the even beat.
const bankOf=[0,1,1,0,1,0,0,1]
export function pulses(v){
  const n=v.cylinders
  if(!n)return []
  return Array.from({length:n},(_,i)=>{
    let at=i/n
    if(v.pattern==='crossplane'&&n===8)at+=bankOf[i]*.022
    if(v.pattern==='rough')at+=((i*7)%5-2)*(v.jitter??.006)/n
    return {at:((at%1)+1)%1,amp:v.amps?.[i%v.amps.length]??1}
  })
}
// One exhaust pulse: a quick push then a smaller suck, u from 0 to 1 over its width.
const shape=u=>u<.55?Math.sin(Math.PI*u/.55)**2:-.32*Math.sin(Math.PI*(u-.55)/.45)**2
// One cycle as samples: the pulses laid on a ring of m points. width: of one pulse, as a share of the firing
// interval (the knock uses narrow pulses).
export function cycle(v,m=1024,width=v.pulse){
  const out=new Float64Array(m),list=pulses(v),n=Math.max(1,v.cylinders),w=Math.max(2,Math.round(m*width/n))
  for(const {at,amp} of list){
    const start=Math.round(at*m)
    for(let j=0;j<w;j++)out[(start+j)%m]+=amp*shape(j/w)
  }
  return out
}
// B1837: the cosine and the sine round one circle in m steps, made once for each m: a new kind of car nearby took
// 200,000 of them in one frame.
const circles=new Map()
function circle(m){
  let c=circles.get(m)
  if(!c){
    circles.set(m,c={cos:new Float64Array(m),sin:new Float64Array(m)})
    for(let i=0;i<m;i++){c.cos[i]=Math.cos(2*Math.PI*i/m);c.sin[i]=Math.sin(2*Math.PI*i/m)}
  }
  return c
}
// The Fourier series of one cycle (WebAudio createPeriodicWave: real = cosine, imag = sine terms; [0] unused).
export function series(samples,harmonics=96){
  const m=samples.length,real=new Float32Array(harmonics+1),imag=new Float32Array(harmonics+1),{cos,sin}=circle(m)
  for(let k=1;k<=harmonics;k++){
    let re=0,im=0
    for(let n=0,i=0;n<m;n++){re+=samples[n]*cos[i];im+=samples[n]*sin[i];i=(i+k)%m}
    real[k]=2*re/m;imag[k]=2*im/m
  }
  return {real,imag}
}
const waves=new Map()
// The tone of a type: one engine cycle (oscillator at cycleHz). The knock: narrow clicks at the same pulses, to
// open the diesel's noise at the firing rate. Electric: a whine with a little second and third harmonic.
export function wave(type,which='tone'){
  const v=voiceOf(type),key=v.type+':'+which
  if(waves.has(key))return waves.get(key)
  let w
  // A freewheel or a motor has no firing: its knock is one click a period.
  if(which==='knock'&&!v.cylinders)w=series(cycle({cylinders:1,amps:[1]},1024,.08),128)
  else if(v.electric){
    const real=new Float32Array(4),imag=new Float32Array([0,1,.22,.09])
    w={real,imag}
  }else w=series(cycle(v,1024,which==='knock'?.12:v.pulse),which==='knock'?128:96)
  waves.set(key,w);return w
}
// The lowest point of a wave once peak-normalised, as WebAudio plays it: between the knock's clicks. The clatter's
// gain is lifted by that much, so the noise between the clicks stays shut.
export function floorOf({real,imag},n=512){
  const {cos,sin}=circle(n)
  let peak=0,low=0
  for(let i=0;i<n;i++){
    let x=0
    for(let k=1,j=i;k<real.length;k++){x+=real[k]*cos[j]+imag[k]*sin[j];j=(j+i)%n}
    peak=Math.max(peak,Math.abs(x));low=Math.min(low,x)
  }
  return peak?-low/peak:0
}
const floors=new Map()
export const knockFloor=type=>{const key=voiceOf(type).type;if(!floors.has(key))floors.set(key,floorOf(wave(key,'knock')));return floors.get(key)}
// The share of the tone's energy that does not repeat at the firing pitch: the burble. An even engine has nearly
// none (all its energy at multiples of the cylinder count), a cross-plane V8 a lot.
export function unevenness(v){
  if(v.electric||!v.cylinders)return 0
  const {real,imag}=series(cycle(v,1024,v.pulse),96)
  let all=0,off=0
  for(let k=1;k<real.length;k++){const e=real[k]**2+imag[k]**2;all+=e;if(k%v.cylinders)off+=e}
  return all?off/all:0
}
// What every layer does at these revs (0 to 1; for an electric motor the share of its top speed) and load
// (0 coasting to 1 full throttle). Levels are gains beside the tone (a peak-normalised wave): the noise layers are
// white noise of ±1 through a band-pass, so they are lifted to be heard. All of it then follows the engine's
// loudness (engine-rules.js level).
export function layers(v,revs,load){
  const r=clamp(revs,0,1.03),l=clamp(load),rpm=rpmAt(v,r),cyc=cycleHz(v,rpm),firing=firingHz(v,rpm)
  if(v.electric){
    const moving=v.motor===false?0:1
    return {kind:v.kind,rpm:0,cycle:0,firing:0,tone:0,body:{hz:1000,q:.7,db:0},cutoff:v.cutoff,
      intake:{hz:1000,level:0},clatter:{hz:v.knockHz||3000,level:v.tickLevel?v.tickLevel*(1-l)*clamp(r*6):0,rate:v.tick?lerp(v.tick,r):0},
      turbo:{hz:2000,level:0},mech:0,
      whine:{hz:moving?lerp(v.whine,r):0,level:moving*v.whineLevel*.6*(.55+.45*l)},
      inverter:{hz:moving?lerp(v.inverter,r):0,level:moving*v.inverterLevel*.6*(.3+.7*l)*clamp(r*4)}}
  }
  return {kind:v.kind,rpm,cycle:cyc,firing,tone:1,
    body:{hz:lerp(v.body,r),q:v.bodyQ,db:v.bodyDb*(.7+.3*l)},cutoff:v.cutoff,
    intake:{hz:v.intake[0]*(1+r),level:3*v.intake[1]*(.15+.85*l)*(.35+.65*r)},
    // The knock is loudest at idle and light throttle; at high revs the roar covers it.
    clatter:{hz:v.knockHz||2200,level:3*v.clatter*(1-.55*clamp(r))*(.65+.35*l),rate:cyc},
    // The turbo spools from a third of the revs, only under load.
    turbo:{hz:1700+2100*clamp(r),level:v.turbo*clamp((r-.3)/.5)*l},
    mech:v.mech*(.4+.6*clamp(r)),
    whine:{hz:0,level:0},inverter:{hz:0,level:0}}
}
