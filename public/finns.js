// B1513: the Finnish tourists (finns-rules.js). In front of Karaoke Hölsinki by the Viru hotel a tipsy group sways and
// sings in bubbles, one hugs the bar's sign pole and one sits on the kerb, an Estonian rolls his eyes; inside, a singer
// stands on a small stage with a microphone, the words on a screen. Between Rotermann, Porto Franco and the harbour
// others pull hand trolleys stacked with crates to the ferry terminals, leaning forward, now and then losing the top
// crate; E beside one helps him on his way for a toast and a few euros. Only what is within 150 m of the player is
// built; the figures are the street's baked walkers (pedestrian, single mesh), the props a few shared shapes.
import {headingOf,faceToward} from './facing.js'
import {T,group,box,cyl,orb,sign,dispose,walkerSteps,hinge} from './art.js'
import {finish as whole} from './build-steps.js'
import {sharer,work} from './picture-share.js'
import {stand} from './bystanders.js'
import {folk,isDown} from './folk.js'
import {wardrobe} from './crowd.js'
import {stepNpc,poseNpc} from './npc-motion.js'
import {extras as placeExtras} from './places.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {karaoke,isKaraoke,crowdSize,listeners,member,pole,local,spot,said,toasting,grumble,lines,brands,
  routes,pullers,shout,fallen,helpReach,helpFor,stray,tip} from './finns-rules.js'
import {G,onFrame,onPrompt,testApi,ask,p,w,net,stats,outside,floor,seldom} from './game.js'
import {earn} from './earn.js'

const near=150,gone=170,most=6
const now=()=>net.now()/1000
const white=0xf4f1ea,blue=0x1b4fa0,glass=0x2e7d4f
const brandOf=name=>brands.find(b=>b.name===name)||brands[0]

// ---- Shared bits of the figures.
// A blue and white bobble hat for some of them, a green bottle in the right hand.
function hat(o){
  const b=o.userData.joints.body
  orb(b,white,0,1.93,0,.44,.3,.44);box(b,blue,0,1.86,0,.45,.07,.45);orb(b,blue,0,2.1,0,.13,.13,.13)
}
const bottle=o=>{const h=group(o.userData.joints.forearms[1],0,-.42,-.06);cyl(h,glass,0,0,0,.07,.24,.07);cyl(h,glass,0,.15,0,.035,.1,.035);return h}
// B1982: in steps, out of the scene; meet() once he is in it, for whoever is not there is forgotten (bystanders.js).
function* finnSteps(g,seed,{cap=seed%2===0,drink=true}={}){
  const o=yield* walkerSteps(g,seed%4,wardrobe(seed),true)
  if(cap)hat(o)
  if(drink)bottle(o)
  yield
  return o
}
// B1920: the help with the trolley is over when its puller goes down.
const meet=o=>folk(stand(o),{name:'Soomlane',lines:['Moi! Kippis!','Missä on satama?','Viro on hieno maa!'],onDown:()=>{if(helping&&live.get(helping.k)?.o===o)finish(false)}})
const finn=(g,seed,more)=>meet(whole(finnSteps(g,seed,more)))
// The posture under everything: stand still (breath and blink), then lean the body by (x, z) about the hips.
function lean(o,t,x,z,y=0){
  const j=o.userData.joints
  o.userData.animate?.(t,false)
  poseNpc(j,0,0,t)
  j.body.rotation.set(x,y,z);j.body.position.set(0,0,0);hinge(j.body)
  return j
}
// After stepNpc: tip the walking body forward by x, keeping the hips where the stride put them.
function bow(o,x){
  const b=o.userData.joints.body,q=b.quaternion
  b.position.y-=.91*2*(q.x*q.x+q.z*q.z)
  b.rotation.x+=x;hinge(b)
}
// One bubble over each speaker; a new one only when the line changes.
function bubble(m,text,parent,y=2.45){
  if(m.said===text)return
  m.said=text
  if(m.bubble){dispose(m.bubble);m.bubble=null}
  if(text)m.bubble=sign(parent,text,0,y,0,Math.min(4.6,.13*text.length+.7),.34,'#ffffff','#172537',true)
}

// ---- Outside the karaoke bar.
let front=null
function* buildFront(g){
  const people=[]
  // The bar's sign on its pole: a lit box with the name on both faces.
  const s=group(g,pole.x,0,pole.z,karaoke.door.a)
  cyl(s,0x2a2d34,0,1.6,0,.11,3.2,.11);box(s,0x1b1b2a,0,3.25,0,1.9,.62,.18)
  sign(s,karaoke.name.toUpperCase(),0,3.25,.095,1.8,.5,'#e3409a','#fff6c8')
  sign(s,karaoke.name.toUpperCase(),0,3.25,-.095,1.8,.5,'#e3409a','#fff6c8').rotation.y=Math.PI
  orb(s,0xffd23f,0,3.7,0,.24,.24,.24)
  for(let k=0;k<most;k++){
    const m=member(k),o=yield* finnSteps(g,1513+k*37)
    o.position.set(m.x,0,m.z);o.rotation.y=m.a
    people.push({o,m,said:'',bubble:null})
  }
  // The Estonian waiting on the square, in a dark coat, no bottle.
  const lo=yield* walkerSteps(g,2,{...wardrobe(4242),fit:[3,0,0,1,0,4]},true)
  lo.position.set(local.x,0,local.z);lo.rotation.y=local.a
  yield
  return ()=>{
    outside.add(g);for(const c of people)meet(c.o)
    folk(stand(lo),{name:'Tallinlane',lines:['Jälle see laulmine.','Ma ootan lihtsalt trammi.']})
    front={g,sign:s,people,local:{o:lo,said:'',bubble:null}};poseFront(now())
  }
}
// B1982: who is being made: {k,g,steps}, k: 'front' or a puller's. All at once they took 4 to 9 ms of one picture on a console.
let making=null
const turn=sharer(1)
const unmake=()=>{if(making){dispose(making.g);making=null}}
function make(){
  let q=null
  try{q=work(turn,making.steps,1.5)}catch(e){unmake();throw e}
  if(q){making=null;q.value()}
}
function poseFront(t){
  const size=crowdSize(G.minutes??720),cheer=toasting(t)
  front.sign.position.y=floor(pole.x,pole.z)
  front.people.forEach((c,k)=>{
    const {o,m}=c,on=k<size
    o.visible=on
    if(!on){bubble(c,'',o);return}
    o.position.y=floor(m.x,m.z)
    const s=k*1.7,w=Math.sin(t*1.4+s)
    if(m.role==='kerb'){
      // On the kerb, knees up, elbows on them, nodding along.
      const j=lean(o,t,.18+.05*Math.sin(t*.9),0)
      o.position.y-=.56
      for(let i=0;i<2;i++){j.legs[i].rotation.set(1.35,0,(i?1:-1)*.14);j.shins[i].rotation.set(-1.85,0,0)}
      j.arms[0].rotation.set(.9,0,-.1);j.forearms[0].rotation.set(.5,0,0)
      j.arms[1].rotation.set(cheer?2.4:.95,0,.1);j.forearms[1].rotation.set(cheer?.3:.9,0,0)
    }else if(m.role==='hug'){
      // Both arms round the pole, the cheek against it, swaying with it.
      const j=lean(o,t,.12,.06*w)
      j.arms[0].rotation.set(1.25,0,-.55);j.arms[1].rotation.set(1.25,0,.55)
      j.forearms[0].rotation.set(.35,0,.8);j.forearms[1].rotation.set(.35,0,-.8)
    }else if(m.role==='sing'){
      // The bottle for a microphone, the other arm out wide.
      const j=lean(o,t,-.08,.1*w,.15*Math.sin(t*.7))
      j.arms[1].rotation.set(.95,0,.25);j.forearms[1].rotation.set(1.75,0,0)
      j.arms[0].rotation.set(cheer?2.5:.4+.35*Math.max(0,w),0,-.9);j.forearms[0].rotation.set(.3,0,0)
    }else{
      // The chorus sways, an arm over a neighbour's shoulder, the bottle up for the toast.
      const j=lean(o,t,.05*Math.sin(t*.8+s),.13*w)
      j.arms[0].rotation.set(.3,0,-1.15+.1*w);j.forearms[0].rotation.set(.2,0,0)
      j.arms[1].rotation.set(cheer?2.6:.55+.15*w,0,.1);j.forearms[1].rotation.set(cheer?.2:.8,0,0)
    }
    bubble(c,said(k,size,t),o,m.role==='kerb'?2.95:2.45)
  })
  // The local shakes his head now and then.
  const l=front.local,line=grumble(t)
  l.o.position.y=floor(local.x,local.z)
  lean(l.o,t,0,0,line?.35*Math.sin(t*5):0)
  bubble(l,line,l.o)
}

// ---- The trolleys.
const live=new Map()
let helping=null
const helped=new Set()
// A two-wheeled hand trolley pulled behind, tilted towards the hand, crates on its nose plate. y,z: the axle.
function trolley(o,brand,crates){
  const b=brandOf(brand),t=group(o,0,0,1.45);t.userData.stays=true;t.rotation.x=-.9
  for(const d of [-1,1]){
    cyl(t,0x1b1b1f,d*.3,.16,0,.32,.07,.32).rotation.z=Math.PI/2
    box(t,0x9aa1ab,d*.22,.75,.06,.04,1.5,.04)
  }
  box(t,0x9aa1ab,0,1.48,.06,.48,.04,.04);box(t,0x9aa1ab,0,.03,-.14,.5,.03,.34);box(t,0x9aa1ab,0,.16,.06,.52,.04,.04)
  const stack=[]
  for(let i=0;i<crates;i++){
    const c=group(t,0,.2+i*.3,-.12)
    box(c,b.crate,0,0,0,.46,.28,.32);box(c,0x111111,0,.15,0,.42,.02,.28)
    for(const d of [-1,1])orb(c,glass,d*.1,.19,0,.08,.07,.08)
    stack.push(c)
  }
  // The name on the top crate's sides.
  const top=stack.at(-1)
  for(const d of [-1,1])sign(top,b.name,d*.235,0,0,.6,.15,b.label[0],b.label[1]).rotation.y=d*Math.PI/2
  return {t,stack}
}
// A loose crate: the one that falls, and the one the mate carries.
function crate(parent,brand){
  const b=brandOf(brand),c=group(parent)
  box(c,b.crate,0,0,0,.46,.28,.32);box(c,0x111111,0,.15,0,.42,.02,.28)
  return c
}
function* buildPuller(k,g,q){
  const o=yield* finnSteps(g,q.seed%9973,{cap:q.seed%3===0,drink:false})
  const {t,stack}=trolley(o,q.brand,q.crates)
  yield
  const loose=crate(g,q.brand);loose.visible=false
  const c={g,o,t,stack,loose,q,said:'',bubble:null,until:0,thanks:''}
  if(q.mate){
    c.mate=yield* finnSteps(g,(q.seed>>>3)%9973,{drink:false})
    crate(c.mate.userData.joints.body,q.brand).position.set(0,1.08,-.34)
  }
  return ()=>{outside.add(g);meet(o);if(c.mate)meet(c.mate);live.set(k,c)}
}
// Where the fallen crate is: on the stack (o-local), on the ground beside, in the arms, back up.
const onStack={x:0,y:.5,z:.65},ground={x:.75,y:.15,z:1.4},arms={x:0,y:1.05,z:-.4}
const mix=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f})
function posePuller(c,q,t,key){
  const {o}=c
  o.position.set(q.x,floor(q.x,q.z),q.z);o.rotation.y=headingOf(q.dx,q.dz)
  stepNpc(o,t,key)
  const j=o.userData.joints,f=fallen(q.drop)
  // Pulling: leaning into it, the right hand back on the handle; bending down for a fallen crate.
  if(!o.userData.unseen){
    bow(o,q.walking?-.24:-.9*f.bend)
    if(q.walking||f.lift===0&&f.bend===0){j.arms[1].rotation.set(-.55,0,.15);j.forearms[1].rotation.set(.25,0,0)}
    if(f.bend>0||f.lift>0&&f.lift<1){for(const a of j.arms)a.rotation.x=.9+.4*f.bend;for(const a of j.forearms)a.rotation.x=.5}
  }
  // The crates rattle as the wheels roll.
  if(q.walking)c.stack.forEach((s,i)=>{s.rotation.z=.03*Math.sin(t*13+i*2.1);s.position.x=.012*Math.sin(t*9.7+i)})
  // The top crate: on the stack, or the loose one on its way down and back.
  const top=c.stack.at(-1),out=q.drop>=0
  top.visible=!out;c.loose.visible=out
  if(out){
    const at=f.lift>0?(f.lift<.5?mix(ground,arms,f.lift*2):mix(arms,onStack,(f.lift-.5)*2)):mix(onStack,ground,f.down)
    const a=o.rotation.y,cs=Math.cos(a),sn=Math.sin(a)
    c.loose.position.set(o.position.x+at.x*cs+at.z*sn,o.position.y+at.y,o.position.z-at.x*sn+at.z*cs)
    c.loose.rotation.set(0,a,f.lift>0?0:f.down*.4)
  }
  if(c.mate){
    // The mate walks on the left, a step ahead of the wheels, the crate in both arms.
    const m=c.mate,sx=-q.dz,sz=q.dx,x=q.x+sx*1.35-q.dx*.3,z=q.z+sz*1.35-q.dz*.3
    m.position.set(x,floor(x,z),z);m.rotation.y=o.rotation.y
    stepNpc(m,t,key+.5)
    if(!m.userData.unseen){const mj=m.userData.joints;for(let i=0;i<2;i++){mj.arms[i].rotation.set(.95,0,(i?1:-1)*.12);mj.forearms[i].rotation.set(.55,0,0)}}
  }
  const text=c.until>t?c.thanks:shout(q,t)
  bubble(c,text,o,q.drop>=0&&f.bend>.5?1.9:2.45)
}
function trolleys(t){
  const city=p.room==='city',want=new Map()
  if(city)routes.forEach((r,ri)=>{
    const bx=r.line.some(q=>Math.abs(q[0]-p.x)<near+40&&Math.abs(q[1]-p.z)<near+40)
    if(!bx)return
    for(const q of pullers(ri,t,net.epoch))if(Math.hypot(q.x-p.x,q.z-p.z)<(live.has(ri+':'+q.slot)||making?.k===ri+':'+q.slot?gone:near))want.set(ri+':'+q.slot,q)
  })
  for(const [k,c] of live)if(!want.has(k)){dispose(c.g);live.delete(k)}
  if(making&&making.k!=='front'&&!want.has(making.k))unmake()
  if(!making)for(const [k,q] of want)if(!live.has(k)){const g=new T.Group();making={k,g,steps:buildPuller(k,g,q)};break}
  if(making)make()
  for(const [k,q] of want){
    const c=live.get(k)
    if(!c)continue
    c.q=q
    posePuller(c,q,t,q.slot%997)
  }
  if(helping)follow(t)
}

// ---- Helping one on his way.
const free=()=>p.room==='city'&&!w.game&&!p.ride&&!p.seat&&!(p.dead>0)
function nearest(){
  let best=null,d=helpReach
  for(const [k,c] of live){
    const q=c.q,m=Math.hypot(q.x-p.x,q.z-p.z)
    if(q.walking&&m<d&&!helped.has(k)&&!isDown(c.o)){d=m;best={k,c}}
  }
  return best
}
function help(k,c){
  helping={k,since:now(),seed:c.q.seed}
  helped.add(k)
  c.thanks=lines.thanks[0];c.until=now()+3
  toast('Aitad soomlasel kärutada · püsi tema kõrval terminalini')
}
function follow(t){
  const c=live.get(helping.k),last=helping.last
  // Gone from the list: he went into the terminal, or the player went off and he was taken down.
  if(!c||p.room!=='city'){finish(p.room==='city'&&!!last&&last.s>routes[last.route].length-5);return}
  helping.last=c.q
  if(Math.hypot(c.q.x-p.x,c.q.z-p.z)>stray)return finish(false)
  if(t-helping.since>=helpFor||c.q.s>=routes[c.q.route].length-3)finish(true,c)
}
function finish(ok,c=live.get(helping?.k)){
  if(!helping)return
  const n=tip(helping.seed);helping=null
  if(!ok)return toast('Soomlane jäi üksi kärutama')
  earn(stats,n,'finns');sound.ping()
  if(c){c.thanks=lines.thanks[1+n%2];c.until=now()+4}
  toast('Kiitos! Kippis! · aitasid käru terminali poole · +€'+n)
}
onPrompt(164.7,()=>{
  if(!free()||helping)return false
  const b=nearest()
  if(!b)return false
  return ask('E','Aita kärutada · '+b.c.q.brand,()=>help(b.k,b.c))
})

onFrame(345,()=>{
  const t=now(),city=p.room==='city',d=Math.hypot(karaoke.door.x-p.x,karaoke.door.z-p.z)
  if(city&&d<near&&!front&&!making){const g=new T.Group();making={k:'front',g,steps:buildFront(g)}}
  if(making?.k==='front'&&(!city||d>gone))unmake()
  if(front&&(!city||d>gone)){dispose(front.g);front=null}
  if(front)poseFront(t)
  trolleys(t)
  if(!front&&!live.size&&!helping&&!making)return seldom
})

// ---- Inside: a small stage by the left wall, a microphone on a stand, the singer, the words on a screen on the
// right wall and a few listeners in front of the stage (the bar and its staff come from places.js and staff.js).
let room=null
placeExtras.push((world,place)=>{
  if(!isKaraoke(place))return null
  const g=group(world.root),t0=world.now()/1000
  box(g,0x2b2140,-5.55,.17,0,2.4,.34,4.2);box(g,0xe3409a,-4.33,.2,0,.06,.36,4.2)
  cyl(g,0x2a2d34,-4.55,1.05,0,.05,1.4,.05);orb(g,0x2a2d34,-4.55,1.78,0,.12,.16,.12);cyl(g,0x2a2d34,-4.55,.36,0,.36,.04,.36)
  for(const z of [-1.7,1.7])box(g,0x15151c,-6.2,1,z,.6,1.3,.6)
  sign(g,karaoke.name.toUpperCase(),-6.72,3.3,0,5,.8,'#e3409a','#fff6c8').rotation.y=Math.PI/2
  box(g,0x0d0d12,6.55,2.4,0,.08,1.9,3.3)
  const singer=finn(g,2025,{cap:true,drink:false})
  singer.position.set(-5.4,.34,0);singer.rotation.y=-Math.PI/2
  const mic=group(singer.userData.joints.forearms[1],0,-.42,-.06);cyl(mic,0x2a2d34,0,0,0,.05,.22,.05);orb(mic,0x8a8f99,0,.14,0,.09,.09,.09)
  const spots=[{x:-3.2,z:-1.6},{x:-3.4,z:2.6},{x:-.9,z:-.5}]
  const fans=Array.from({length:listeners(G.minutes??720)},(_,k)=>{
    const s=spots[k],o=finn(g,3000+k*53+Math.floor(t0/600)%7)
    o.position.set(s.x,0,s.z);faceToward(o,-5.4,0)
    return {o,said:'',bubble:null,k}
  })
  const me={o:singer,said:'',bubble:null},screen={said:'',bubble:null}
  room={place:place.id,singer:me,fans,screen}
  return {
    tick(){
      const t=world.now()/1000,line=said(0,3,t,7)
      const j=lean(singer,t,-.06,.1*Math.sin(t*1.3),.12*Math.sin(t*.6))
      j.arms[1].rotation.set(.95,0,.25);j.forearms[1].rotation.set(1.75,0,0)
      j.arms[0].rotation.set(.5+.5*Math.max(0,Math.sin(t*1.3)),0,-.8);j.forearms[0].rotation.set(.4,0,0)
      bubble(me,line,singer)
      // The screen shows the line being sung, or the bar's name between songs.
      if(screen.said!==(line||'♪')){screen.said=line||'♪';if(screen.bubble)dispose(screen.bubble);screen.bubble=sign(g,line||'♪ '+karaoke.name+' ♪',6.5,2.4,0,3.1,.5,'#0d0d12','#7fe8ff');screen.bubble.rotation.y=-Math.PI/2}
      for(const f of fans){
        const w=Math.sin(t*1.3+f.k*2),fj=lean(f.o,t,0,.1*w)
        const up=toasting(t)
        fj.arms[1].rotation.set(up?2.6:.5+.2*w,0,.1);fj.forearms[1].rotation.set(up?.2:.8,0,0)
        bubble(f,said(3+f.k,6,t,11),f.o)
      }
      return ''
    },
    exit(){room=null}
  }
})

testApi({finns:{
  get front(){return front?{people:front.people.filter(c=>c.o.visible).map(c=>({role:c.m.role,x:c.o.position.x,z:c.o.position.z,said:c.said})),local:front.local.said}:null},
  get trolleys(){return [...live.values()].map(c=>({route:routes[c.q.route].id,x:c.q.x,z:c.q.z,brand:c.q.brand,drop:c.q.drop,mate:!!c.mate,said:c.said}))},
  get helping(){return helping?{...helping}:null},
  get room(){return room?{singer:room.singer.said,screen:room.screen.said,fans:room.fans.length}:null},
  routes:()=>routes.map(r=>({id:r.id,length:r.length,start:r.line[0],end:r.line.at(-1)})),spot
}})
