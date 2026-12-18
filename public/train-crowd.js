// B1552: the passengers of a full 2nd class car (train-fare-rules.js) sitting in its seats, and the party that
// clears them: a bottle in the player's hand and a JBL-ish speaker on the floor playing a rough trance loop.
// The people are this browser's own; another player in the same car sees the seats as the game draws them.
import {T,box,cyl,figure,dispose} from './art.js'
import {car,trainSets,floor as F} from './trainride-rules.js'
import {audio} from './sound.js'
import {business} from './train-inside-rules.js'

// Seated passengers in car i: one figure per seat, legs bent, facing the way the seat does. A figure looks down its
// own -z (person-art.js: the pupils sit at z -.168): turned half round for a seat that faces +z (karl.s #21064).
export function seatPeople(g,mode,i,seed=0){
  const c=car(trainSets[mode],i),people=[]
  c.seats.forEach((s,k)=>{
    const n=seed+i*41+k*7,o=new T.Group()
    const body=figure(o,n%4,{model:n%2,hair:n%8,hairColor:n%10,skin:n%4,gear:n%5===0?1:0,fit:[n%8,(n>>3)%12,n%3,(n>>2)%12,n%3,2],bag:0,jewel:0})
    o.position.set(s.x,F-.38,s.z);o.rotation.y=s.face>0?Math.PI:0
    o.userData.body=body
    const j=body.userData.joints
    if(j){for(const l of j.legs)l.rotation.x=1.5;for(const sh of j.shins)sh.rotation.x=-1.5;for(const a of j.arms)a.rotation.x=.35}
    o.userData.seat=s;g.add(o);people.push(o)
  })
  return people
}
// B1556: a laptop, open, its screen lit; in the frame of someone sitting with +z ahead (turn it half round for a figure).
const screenLit=new T.MeshBasicMaterial({color:0xcfe6ff}),flat=new T.PlaneGeometry()
export function laptop(){
  const g=new T.Group()
  box(g,0x3c4046,0,0,.47,.34,.02,.24)
  const lid=new T.Group();lid.position.set(0,.01,.59);lid.rotation.x=.28;g.add(lid)
  box(lid,0x3c4046,0,.11,0,.34,.22,.012)
  const lit=new T.Mesh(flat,screenLit);lit.scale.set(.3,.18,1);lit.position.set(0,.115,-.008);lit.rotation.y=Math.PI;lid.add(lit)
  return g
}
// The 1st class car (karl.s #21020): someone in every seat, all at their laptops doing important business, a few
// on the phone over the open lid. skip(seat): seats left empty, the player's and other players'.
export function businessPeople(g,mode,i,seed=0,skip=()=>false){
  const c=car(trainSets[mode],i),people=[]
  c.seats.forEach((s,k)=>{
    if(skip(s))return
    const who=business(seed+i*41+k*7),o=new T.Group()
    const body=figure(o,who.look,who.profile)
    o.position.set(s.x,F-.38,s.z);o.rotation.y=s.face>0?Math.PI:0
    o.userData.body=body
    const j=body.userData.joints
    if(j){
      // Sat as at an office desk (desk-pose.js): thighs forward, shins down.
      j.legs.forEach((l,n)=>{l.rotation.set(1.5,0,(n?1:-1)*.08);j.shins[n].rotation.x=-1.5})
      // Typing: both hands forward on the keys; on the phone the right hand is up at the ear.
      j.arms.forEach((a,n)=>{a.rotation.set(.62,0,(n?1:-1)*.06);if(j.forearms?.[n])j.forearms[n].rotation.x=.75})
      if(who.phone&&j.arms[1]){j.arms[1].rotation.set(.35,0,.5);if(j.forearms?.[1]){j.forearms[1].rotation.set(2.6,0,-.9);const ph=new T.Group();box(ph,0x15171a,0,-.3,-.03,.07,.14,.012);j.forearms[1].add(ph)}}
    }
    const pc=laptop();pc.position.set(0,F+.76-(F-.38),0);pc.rotation.y=Math.PI;o.add(pc)
    o.userData.seat=s;g.add(o);people.push(o)
  })
  return people
}
// Everyone stands up and walks off to the vestibule over ms milliseconds, then is gone.
export function leave(people,ms,done){
  const start=performance.now(),from=people.map(o=>o.position.clone())
  const tick=()=>{
    const k=Math.min(1,(performance.now()-start)/ms)
    people.forEach((o,n)=>{
      o.position.y=from[n].y+Math.min(1,k*4)*.38
      const j=o.userData.body?.userData.joints
      if(j&&k>.1){for(const l of j.legs)l.rotation.x=Math.sin(k*40+n)*.4;for(const sh of j.shins)sh.rotation.x=-.2}
      if(k>.15){o.position.x=from[n].x*(1-(k-.15)*1.2);o.position.z=from[n].z+(o.userData.seat.face>0?-1:1)*(k-.15)*6;o.rotation.y=o.userData.seat.face>0?0:Math.PI}
      o.visible=k<1
    })
    if(k<1)requestAnimationFrame(tick);else{for(const o of people)dispose(o);done?.()}
  }
  tick()
}
// The nearest passenger to a cabin spot gets up and goes: the seat is yours (the punch).
export function nearest(people,x,z){
  let best=null,d=Infinity
  for(const o of people){const e=Math.hypot(o.position.x-x,o.position.z-z);if(e<d){d=e;best=o}}
  return best
}
// A green bottle for the hand and a little speaker for the floor.
export function bottle(){const g=new T.Group();cyl(g,0x2f6b2a,0,0,0,.035,.2,.035);cyl(g,0x2f6b2a,0,.13,0,.015,.07,.015);box(g,0xe8d36a,0,.01,0,.072,.06,.072);return g}
export function speaker(){const g=new T.Group();box(g,0x111317,0,.1,0,.2,.2,.42);for(const z of [-.11,.11])cyl(g,0x2a2d33,.101,.1,z,.07,.012,.07).rotation.z=Math.PI/2;box(g,0xff2fb3,.105,.02,0,.01,.02,.36);return g}
// A rough trance loop: four-on-the-floor kick at 140 bpm, an open hat on the off-beat and a saw bass, until stop().
export function party(){
  const a=audio()
  if(!a)return {stop(){}}
  const {ctx,master}=a,out=ctx.createGain();out.gain.value=.5;out.connect(master)
  const beat=60/140;let next=ctx.currentTime+.05,step=0,timer
  const notes=[45,45,57,45,48,45,52,50]
  const hit=t=>{
    const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.12)
    g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g).connect(out);o.start(t);o.stop(t+.26)
  }
  const hat=t=>{
    const b=ctx.createBuffer(1,ctx.sampleRate*.05,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f.type='highpass';f.frequency.value=7000
    g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);s.connect(f).connect(g).connect(out);s.start(t)
  }
  const bass=(t,n)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.value=440*2**((n-69)/12)
    f.type='lowpass';f.frequency.setValueAtTime(1800,t);f.frequency.exponentialRampToValueAtTime(300,t+beat/2)
    g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+beat/2);o.connect(f).connect(g).connect(out);o.start(t);o.stop(t+beat/2)
  }
  const plan=()=>{
    while(next<ctx.currentTime+.3){hit(next);hat(next+beat/2);bass(next+beat/2,notes[step%notes.length]);next+=beat;step++}
    timer=setTimeout(plan,100)
  }
  plan()
  return {stop(){clearTimeout(timer);out.gain.setTargetAtTime(0,ctx.currentTime,.2);setTimeout(()=>out.disconnect(),800)}}
}
