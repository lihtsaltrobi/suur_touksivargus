import {T,box,orb,cyl,group,spire,bake,batch} from './art.js'

// Cats, dogs, hares and squirrels walk the pavements; pigeons peck on the plaza and
// take off when a player comes close.

export const kinds={
  cat:{speed:1,body:[.5,.22,.2],legs:.2,head:.17,colours:[0x2b2b30,0xd98c3a,0xf0ece3],tail:[.02,.42],ears:true},
  dog:{speed:1.6,body:[.72,.34,.28],legs:.3,head:.24,colours:[0x8a5a2b,0x3a3a3a,0xe8d9b5],tail:[.03,.34],ears:true},
  hare:{speed:2.2,body:[.42,.26,.2],legs:.18,head:.16,colours:[0x9c8468,0xb8a890],tail:[.08,.08],ears:'long'},
  squirrel:{speed:1.3,body:[.3,.16,.13],legs:.12,head:.12,colours:[0xb5482a,0x6f4a3a],tail:[.12,.36],ears:true}
}
const order=Object.keys(kinds)
export function animalKind(seed){
  return order[seed%order.length]
}

// Where a hand finds a cat or a dog: the top of its back over the ground, its length and its width.
export function girth(kind,breed){
  const k=kinds[kind],h=kind==='cat' ? .137:.177,size=breed?.size??1
  return {back:(k.legs+k.body[1]*.46+h*.93)*size,long:k.body[0]*size*(breed?.long||1),wide:h*1.85*size}
}
// The street models have six rigid pieces. A pet also has two ear pivots
// and keeps its breed markings, mood, and independent tail pose.
function companion(parent,kind,seed,breed,mood={}){
  const k=kinds[kind],cat=kind==='cat',coat=k.colours[Math.abs(seed)%k.colours.length]
  const fur=breed?.colour??coat,bib=breed?.patch??0xfff0d7,ink=0x211c28
  const stripe=new T.Color(fur).multiplyScalar(.46).getHex()
  const o=group(parent),torso=group(o),ears=[],legs=[]
  const length=k.body[0],height=k.legs,y=height+k.body[1]*.46,h=cat ? .137:.177
  const key='animal:'+kind+':'+coat
  const finish=(g,part)=>breed?batch(g):bake(g,key+part)
  orb(torso,fur,0,y,0,h*1.72,h*1.85,length*1.18)
  orb(torso,fur,0,y+.01,length*.29,h*1.88,h*1.94,length*.57)
  orb(torso,bib,0,y,-length*.37,h*1.55,h*1.99,h*1.44)
  if(cat){
    for(const z of [-.055,.046,.138])orb(torso,stripe,0,y+.066,z,.22,.134,.045)
  }else{
    orb(torso,breed?stripe:ink,0,y+.071,.056,.346,.268,.55)
    cyl(torso,0xcd3832,0,y+.12,-.298,.313,.058,.32)
    orb(torso,0xffbc2c,0,y+.078,-.455,.08,.08,.034)
  }
  const face=group(torso,0,y+h*1.02,-length*.55)
  face.scale.setScalar(h)
  orb(face,fur,0,0,0,2.18,1.93,1.86)
  orb(face,bib,0,-.32,-.59,1.62,1.09,cat ? .75:1.55)
  const nose=cat?-1.07:-1.39
  for(const d of [-1,1]){
    const ear=group(breed?o:torso,d*h*.67,y+h*1.55,-length*.55)
    ears.push(ear)
    if(breed?.ears==='floppy'||!breed&&!cat&&coat!==0x3a3a3a){
      orb(ear,stripe,d*.064,-.09,.007,.13,.321,.232).rotation.z=d*.18
    }else{
      const a=group(ear);a.rotation.z=-d*.24
      const size=breed?.ears==='small' ? .66:1
      spire(a,fur,0,.33*h*size,0,h*.93,h*1.32*size,h*.65)
      spire(a,0xf38779,0,.32*h*size,-.16*h,h*.55,h*.94*size,h*.42)
    }
    const eye=group(face,d*.433,.115,-.795)
    eye.scale.y=mood.eye??1
    orb(eye,ink,0,0,0,.45,.52,.217)
    orb(eye,cat?0xeabc31:0x9d602d,0,0,-.039,.379,.465,.186)
    orb(eye,0x151420,-d*.022,.018,-.117,.236,.396,.13)
    orb(eye,0xffffff,-.046,.102,-.18,.096,.107,.04)
    if(mood.brow)box(face,ink,d*.444,.439,-.73,.46,.075,.05).rotation.z=d*mood.brow
    orb(face,bib,d*.218,-.31,nose+.133,.58,.427,.373)
    if(cat)for(const slope of [-.16,.09]){
      box(face,0xfff3dd,d*.88,-.293+slope*.97,-.953,1.04,.022,.021).rotation.z=d*slope
    }
    box(face,ink,d*.108,-.434,nose-.052,.24,.033,.024).rotation.z=d*.31
  }
  orb(face,cat?0xe76b66:ink,0,-.218,nose-.083,.355,.234,.195)
  if(mood.mouth==='grin'||!breed&&!cat)orb(face,0xf97881,0,-.539,nose-.033,.31,.4,.167)
  if(mood.mouth==='teeth'||mood.mouth==='small'){
    const teeth=mood.mouth==='teeth'
    orb(face,ink,0,-.52,nose-.04,teeth ? .7:.21,.28,.1)
    if(teeth)box(face,0xffffff,0,-.49,nose-.104,.54,.093,.05)
  }
  finish(torso,'body')
  const tail=group(o,0,y+.046,length*.48)
  const tl=(breed?.tail??1)*k.tail[1]/6
  let ty=0,tz=0
  for(let i=0;i<6;i++){
    const angle=cat ? .56+i*.35:.27+i*.107,dy=tl*Math.sin(angle),dz=tl*Math.cos(angle)
    const w=(cat ? .061:.088)*(1-i*.045)
    cyl(tail,i===5?bib:i%2?fur:stripe,0,ty+dy/2,tz+dz/2,w,tl+.018,w).rotation.x=Math.PI/2-angle
    ty+=dy;tz+=dz
  }
  finish(tail,'tail')
  for(const side of [-1,1])for(const end of [-1,1]){
    const leg=group(o,side*h*.49,height+.027,end*length*.34)
    orb(leg,fur,0,-.04,0,h*.77,height*.95,h*.93)
    cyl(leg,fur,0,-height*.55,0,h*.52,height*.79,h*.52)
    orb(leg,bib,0,-height+.011,-.023,h*.72,.094,h*1.01)
    finish(leg,'leg');legs.push({leg,side,end})
  }
  if(breed)o.scale.set(breed.size,breed.size,breed.size*(breed.long||1))
  Object.assign(o.userData,{ground:0,tail,ears,animate(phase){
    const step=Math.sin(phase)
    for(const {leg,side,end} of legs)leg.rotation.x=side*end*step*.51
    o.position.y=o.userData.ground+.014*Math.abs(step)
    if(!breed)tail.rotation.y=.27*step
  },
  // B1082: petted it stands still, leans up into the hand and swings its tail, a cat slowly.
  pleased(t){
    for(const {leg} of legs)leg.rotation.x=0
    o.position.y=o.userData.ground
    tail.rotation.y=(cat ? .22:.55)*Math.sin(t*(cat?2.2:13));torso.rotation.z=.045*Math.sin(t*2.6)
  },
  calm(){torso.rotation.z=0}})
  return o
}

// Builds one animal facing -z, like the people. userData.animate(phase) bobs
// the legs while it walks. A pet's breed (B855, pet-rules.js) sets coat, patch, ears and tail.
export function animal(g,kind,seed=0,breed,mood){
  if(kind==='cat'||kind==='dog')return companion(g,kind,seed,breed,mood)
  const k=kinds[kind],[bl,bh,bd]=k.body,colour=k.colours[seed%k.colours.length]
  const o=group(g),y=k.legs+bh/2,ears=k.ears
  box(o,colour,0,y,0,bd,bh,bl)
  orb(o,colour,0,y+bh*.45,-bl/2-k.head*.4,k.head,k.head,k.head)
  const earList=[]
  if(ears==='long'){
    for(const d of [-1,1])earList.push(box(o,colour,d*k.head*.4,y+bh*.45+k.head*1.1,-bl/2-k.head*.4,.05,k.head*1.4,.04))
  }else if(ears){
    for(const d of [-1,1])earList.push(box(o,colour,d*k.head*.5,y+bh*.45+k.head*.9,-bl/2-k.head*.4,.05,.07,.04))
  }
  const tw=k.tail[0],tl=k.tail[1]
  const root=group(o,0,y+bh*.4,bl/2),tail=cyl(root,colour,0,Math.sin(.5)*tl/2,Math.cos(.5)*tl/2,tw,tl,tw);tail.rotation.x=Math.PI/2-.5
  const legs=[-1,1].flatMap(side=>[-1,1].map(end=>{
    const leg=group(o,side*bd*.35,k.legs,end*bl*.35)
    box(leg,colour,0,-k.legs/2,0,.06,k.legs,.06)
    leg.end=end;leg.side=side
    return leg
  }))
  o.userData.animate=phase=>{
    for(const leg of legs)leg.rotation.x=Math.sin(phase+(leg.end*leg.side>0?0:Math.PI))*.6
    o.position.y=o.userData.ground+Math.abs(Math.sin(phase))*(kind==='hare'?.18:.03)
  }
  o.userData.ground=0;o.userData.tail=root;o.userData.ears=earList
  return o
}

export function pigeon(g){
  const o=group(g)
  orb(o,0x9599ae,0,.132,0,.158,.17,.266)
  orb(o,0x287a7e,0,.18,-.087,.135,.152,.135)
  orb(o,0x525b78,0,.247,-.112,.128,.124,.127)
  box(o,0x343448,0,.239,-.186,.042,.033,.078).rotation.x=-.24
  box(o,0x44455b,0,.13,.145,.116,.036,.16).rotation.x=-.22
  for(const d of [-1,1]){
    orb(o,0xf59a37,d*.054,.259,-.13,.027,.039,.037)
    orb(o,0x151d27,d*.064,.259,-.13,.017,.024,.024)
    orb(o,0x75758a,d*.05,.145,.035,.086,.128,.226)
    box(o,0x424158,d*.087,.146,.069,.014,.096,.027).rotation.x=-.46
    box(o,0xcf5549,d*.032,.049,0,.014,.085,.014)
    box(o,0xcf5549,d*.032,.012,-.023,.024,.019,.069)
  }
  return bake(o,'animal:pigeon')
}

// A pigeon's flight away from a player who came too close: it takes off,
// flies about eight metres away from them and lands two seconds later.
export const scare=3.5,flightTime=2
export function flee(state,player,now){
  if(state.until>now)return state
  const dx=state.x-player.x,dz=state.z-player.z,d=Math.hypot(dx,dz)
  if(d>=scare)return state
  const away=d<1e-6?[1,0]:[dx/d,dz/d]
  return {from:[state.x,state.z],x:state.x+away[0]*8,z:state.z+away[1]*8,since:now,until:now+flightTime}
}
// Where a pigeon is during or after its flight: an arc between take-off and landing.
export function perch(state,now){
  if(!state.until||now>=state.until)return {x:state.x,z:state.z,y:0,flying:false}
  const f=(now-state.since)/flightTime
  return {x:state.from[0]+(state.x-state.from[0])*f,z:state.from[1]+(state.z-state.from[1])*f,y:Math.sin(f*Math.PI)*2.2,flying:true}
}
