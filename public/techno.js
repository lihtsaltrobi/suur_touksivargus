// B1660: hard techno at Tulika 9/11 (techno-rules.js) and the people who dance to it before the door. The loop runs
// on the clock everybody shares, so every client hears the same bar and sees the same step. It is made here with
// the game's own oscillators (no file), goes through the master gain (the sound switch) and the music volume, and
// comes from the door through an HRTF panner like the other placed sounds (sound.js, B1320), duller behind houses
// (hush.js) and from inside a closed vehicle (cabin-rules.js). Built within reach.build of the door and let go
// beyond reach.drop; the sound nodes go when out of earshot, muted or in a room.
import {group,box,cyl,batch,sign,pedestrian,dispose} from './art.js'
import {folk} from './folk.js'
import {wardrobe} from './crowd.js'
import {dance} from './plugins/bar/party.js'
import {venue,who,bpm,reach,loudness,dancers,due,doorAt,inside} from './techno-rules.js'
import {musicVolume} from './music.js'
import {shade,tone} from './cabin-rules.js'
import {heard as through} from './hush.js'
import * as sound from './sound.js'
import {G,onFrame,testApi,p,w,net,outside,floor,distance,town,afar} from './game.js'

let c=null,bus=null,seen=0
const now=()=>net.now()/1000
// The houses and streets of the loaded tiles, for the door's place.
function around(){
  const blocks=[],ways=[]
  for(const t of town.tiles.values()){if(t.blocks)blocks.push(...t.blocks);if(t.ways)ways.push(...t.ways)}
  return {blocks,ways}
}
const houseOf=blocks=>blocks.find(b=>Array.isArray(b.line)&&b.line.length>=3&&inside(b.line,venue.x,venue.z))

// A black door with a neon name over it and a speaker stack on either side, at the house's wall by the street
// (techno-rules.js doorAt); the dancers in a row beside it on the pavement, facing the street.
// B1964: a bass bin with one big cone and a top with a small cone and a horn: dark grey cabinets that take the street's
// light, a lighter edge round each front, and cones one can see at night.
function stack(g,x){
  const cone=(y,z,r)=>{for(const [c,k,out] of [[0x8a9099,1,.012],[0x30343b,.86,.02],[0x767d88,.34,.035]])cyl(g,c,x,y,z+out/2,r*k,out,r*k).rotation.x=Math.PI/2}
  for(const [y,w,h,d] of [[.5,.7,1,.7],[1.3,.6,.6,.6]]){
    const z=.3+d/2
    box(g,0x3b4048,x,y,.3,w,h,d);box(g,0x6a717c,x,y,z+.01,w,h,.03);box(g,0x2c3037,x,y,z+.02,w-.06,h-.06,.03)
  }
  cone(.52,.685,.6);cone(1.19,.635,.34)
  box(g,0x565c66,x,1.48,.645,.4,.13,.02);box(g,0x15171b,x,1.48,.65,.34,.08,.02)
}
function build(){
  const {blocks,ways}=around(),spot=doorAt(venue,blocks,ways)
  const g=group(outside),y=floor(spot.x,spot.z)
  const door=group(g,spot.x,y,spot.z,spot.a)
  box(door,0x4a4f58,0,1.1,0,1.5,2.2,.2) // a frame, two leaves and their bars
  for(const d of [-1,1]){box(door,0x2a2d34,d*.34,1.06,.1,.65,2.08,.04);box(door,0x8a9099,d*.1,1.05,.14,.04,.5,.04)}
  sign(door,who.toUpperCase(),0,2.6,.12,2.8,.5,'#120a1c','#ff2fb3')
  for(const d of [-1,1])stack(door,d*1.3)
  batch(door) // B1964: the door and both stacks in a draw or two
  const people=dancers(7,spot).map(d=>{
    const o=group(g,d.x,floor(d.x,d.z)+.08,d.z,d.a),actor=pedestrian(o,d.seed%4,wardrobe(d.seed),true)
    folk(o,{name:'Tantsija',model:actor,lines:['Bass on hea, eks?','Tule tantsi ka!']}) // B1920
    return {o,actor,d}
  })
  c={g,door,people,spot,y,beats:0,turn:0}
}
function drop(){if(c){dispose(c.g);c=null}}

// ---- The sound: the stack through the door (low-passed) → loudness → walls and windows → panner.
function open(live){
  const {ctx,master}=live,input=ctx.createGain(),wall=ctx.createBiquadFilter(),gain=ctx.createGain(),muffle=ctx.createBiquadFilter(),pan=ctx.createPanner()
  wall.type='lowpass';wall.frequency.value=2600
  gain.gain.value=0;muffle.type='lowpass';muffle.frequency.value=16000
  pan.panningModel='HRTF';pan.distanceModel='linear';pan.rolloffFactor=0;pan.refDistance=1;pan.maxDistance=1e4
  input.connect(wall);wall.connect(gain);gain.connect(muffle);muffle.connect(pan);pan.connect(master)
  bus={ctx,input,wall,gain,muffle,pan,heard:now(),events:0}
}
function close(){
  if(!bus)return
  const old=bus;bus=null
  old.gain.gain.setTargetAtTime(0,old.ctx.currentTime,.1)
  setTimeout(()=>{for(const n of [old.input,old.wall,old.gain,old.muffle,old.pan])n.disconnect()},800)
}
// One event of the loop at the context time t: a kick that drops from 160 Hz, a short noise hat, a clap of two
// noise bursts, a saw bass note through a closing filter, and a low rumble under the first beat of a bar.
function play(ctx,out,e,t){
  const g=ctx.createGain();g.connect(out)
  if(e.v==='kick'){
    const o=ctx.createOscillator();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(42,t+.1)
    g.gain.setValueAtTime(1,t);g.gain.exponentialRampToValueAtTime(.001,t+.28);o.connect(g);o.start(t);o.stop(t+.3)
  }else if(e.v==='hat'||e.v==='clap'){
    const long=e.v==='clap'?.12:e.open?.11:.04,b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*long),ctx.sampleRate),d=b.getChannelData(0)
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();s.buffer=b;f.type=e.v==='clap'?'bandpass':'highpass';f.frequency.value=e.v==='clap'?1800:7500
    const level=e.v==='clap'?.45:e.g
    g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.001,t+long);s.connect(f).connect(g);s.start(t)
    if(e.v==='clap'){const s2=ctx.createBufferSource();s2.buffer=b;s2.connect(f);s2.start(t+.018)}
  }else if(e.v==='bass'){
    const o=ctx.createOscillator(),f=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.value=440*2**((e.n-69)/12)
    f.type='lowpass';f.frequency.setValueAtTime(2200,t);f.frequency.exponentialRampToValueAtTime(260,t+.18)
    g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.19);o.connect(f).connect(g);o.start(t);o.stop(t+.2)
  }else if(e.v==='rumble'){
    const o=ctx.createOscillator();o.type='sine';o.frequency.value=38
    g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+1.4);o.connect(g);o.start(t);o.stop(t+1.5)
  }
}
function music(t,metres,x,y,z){
  const live=sound.audio()
  if(!live||p.room!=='city'||w.game||metres>reach.quiet){close();return}
  if(metres>reach.hear&&!bus)return
  if(bus?.ctx!==live.ctx){close();open(live)}
  const clock=bus.ctx.currentTime,wall=through('techno',x,z),cab=sound.heardFrom().amount
  const level=loudness(metres)*musicVolume()*wall.level*shade(cab,1,.4)
  bus.gain.gain.setTargetAtTime(level,clock,.12)
  bus.muffle.frequency.setTargetAtTime(Math.min(wall.hz,tone(cab,16000,700)),clock,.15)
  const q=bus.pan
  if(q.positionX){q.positionX.value=x;q.positionY.value=y;q.positionZ.value=z}else q.setPosition(x,y,z)
  // Events are booked a quarter of a second ahead on the shared clock, as the accordion player's notes.
  // B1721: further ahead when the frames come slowly (up to 2 s), so a slow machine does not leave gaps between
  // the bookings and hear only scraps of the loop as a crackle; the loudness and the walls still follow at once
  // (they are on the bus, not on the booked notes).
  const real=performance.now()/1000,gap=bus.at?real-bus.at:0;bus.at=real
  const ahead=Math.min(2,Math.max(.25,gap*1.5))
  const from=Math.max(bus.heard,t),to=t+ahead
  if(to-from>4){bus.heard=to;return} // back from a long stall: skip, do not pile up events
  if(level>0)for(const e of due(from,to)){play(bus.ctx,bus.input,e,clock+(e.when-t));bus.events++}
  bus.heard=Math.max(bus.heard,to) // B1721: a shorter look ahead after a long one never books the same notes twice
}

onFrame(346,dt=>{
  const city=p.room==='city'&&!w.game,metres=distance(venue),t=now()
  // The house comes with the tile's data, which may arrive after the player: wait for it a few seconds, and
  // when it comes after a door already stands on the open point, move the door to its wall.
  if(city&&metres<reach.build&&!c){
    if(!seen)seen=t
    if(houseOf(around().blocks)||t-seen>6)build()
  }
  if(c&&!c.spot.found&&houseOf(around().blocks)){drop();build()}
  if(c&&(!city||metres>reach.drop))drop()
  if(!city||metres>=reach.build)seen=0
  if(!c){music(t,Infinity,0,0,0);return afar(metres,reach.drop)}
  // The door stands on the ground of the tile, which may load after it.
  const {spot}=c
  c.y=floor(spot.x,spot.z);c.door.position.y=c.y
  if(metres<reach.watch){
    const beats=t*bpm/60
    c.beats=beats
    // B1962: each on the ground under their own feet (the pavement slopes, at the door's height half of them stood in it to
    // the ankles); one of them looked up a frame. 8 cm: as road-art.js stands its walkers.
    const next=c.people[c.turn=(c.turn+1)%c.people.length];next.o.position.y=floor(next.d.x,next.d.z)+.08
    for(const {actor,d} of c.people){dance(actor.userData.joints,d.move,beats+d.phase)}
  }
  music(t,Math.hypot(spot.x-p.x,spot.z-p.z),spot.x,c.y+1.2,spot.z)
})

testApi({techno:{venue,get built(){return !!c},get beats(){return c?.beats??0},get door(){return c&&{...c.spot,y:c.y}},
  get people(){return c?c.people.map(({o,d})=>({x:o.position.x,z:o.position.z,move:d.move})):[]},
  get audio(){return bus&&{level:bus.gain.gain.value,muffle:bus.muffle.frequency.value,at:[bus.pan.positionX?.value,bus.pan.positionZ?.value],
    model:bus.pan.panningModel,events:bus.events,state:bus.ctx.state,toMaster:true}}}})
