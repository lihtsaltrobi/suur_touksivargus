import {box,orb,cyl,group} from './art.js'

// City animals in the same blocky style as everything else. Cats, dogs,
// hares and squirrels walk the pavements; pigeons peck on the plaza and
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

// Builds one animal facing -z, like the people. userData.animate(phase) bobs
// the legs while it walks. A pet's breed (B855, pet-rules.js) sets coat, patch, ears and tail.
export function animal(g,kind,seed=0,breed){
  const k=kinds[kind],[bl,bh,bd]=k.body,colour=breed?.colour??k.colours[seed%k.colours.length]
  const o=group(g),y=k.legs+bh/2,ears=breed?.ears??k.ears
  box(o,colour,0,y,0,bd,bh,bl)
  orb(o,colour,0,y+bh*.45,-bl/2-k.head*.4,k.head,k.head,k.head)
  if(breed){
    // Chest and muzzle in the patch colour.
    box(o,breed.patch,0,y-bh*.1,-bl/2-.005,bd*.8,bh*.7,.08)
    box(o,breed.patch,0,y+bh*.35,-bl/2-k.head*.85,k.head*.5,k.head*.4,k.head*.3)
  }
  const earList=[]
  if(ears==='floppy'){
    for(const d of [-1,1])earList.push(box(o,colour,d*k.head*.52,y+bh*.45,-bl/2-k.head*.4,.05,k.head*.8,.09))
  }else if(ears==='small'){
    for(const d of [-1,1])earList.push(box(o,colour,d*k.head*.45,y+bh*.45+k.head*.75,-bl/2-k.head*.4,.04,.04,.04))
  }else if(ears==='long'){
    for(const d of [-1,1])earList.push(box(o,colour,d*k.head*.4,y+bh*.45+k.head*1.1,-bl/2-k.head*.4,.05,k.head*1.4,.04))
  }else if(ears){
    for(const d of [-1,1])earList.push(box(o,colour,d*k.head*.5,y+bh*.45+k.head*.9,-bl/2-k.head*.4,.05,.07,.04))
  }
  const tw=k.tail[0],tl=k.tail[1]*(breed?.tail??1)
  // The tail hangs from a pivot at its root so a pet (B856) can wag, raise or tuck it.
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
  if(breed)o.scale.set(breed.size,breed.size,breed.size*(breed.long||1))
  return o
}

export function pigeon(g){
  const o=group(g)
  box(o,0x7b7f8a,0,.11,0,.1,.1,.18)
  orb(o,0x5c6472,0,.2,-.1,.07,.07,.07)
  box(o,0xf0a030,0,.19,-.16,.02,.02,.04)
  return o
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
