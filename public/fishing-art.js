// B1943: what fishing draws: the rod that bends, the line, the float, the mark of the cast, the signs on the water, the
// junk, and the old angler with his bucket, his board and the reeds or piles a fish makes for. Loaded and built only near one of the waters.
import {T,group,cyl,box,orb,form,bake,batch,sign,ink,white} from './art.js'
import {resident} from './care-art.js'

const seg=.8,parts=3
// The rod in three pieces, each turned a little more against the one below: bend(k) with k 0..1. tip(v): where it ends.
export function rod(root){
  const g=group(root),pole=group(g),pieces=[],bob=group(g);let at=pole
  for(let i=0;i<parts;i++){
    const s=group(at,0,i?seg:0,0),a=.034-.011*i,b=.023-.011*i;pieces.push(s)
    form(s,0x296872,[[0,a,a],[seg,Math.max(.006,b),Math.max(.006,b)]],6)
    cyl(s,0xffc448,0,seg*.96,0,a*2+.012,.016,a*2+.012)
    if(!i){cyl(s,0xbf8144,0,.1,0,.08,.3,.08);cyl(s,ink,.06,.3,0,.12,.09,.06).rotation.z=Math.PI/2;cyl(s,0xffc448,.112,.3,0,.089,.017,.046).rotation.z=Math.PI/2}
    bake(s,'fishing-rod-'+i);at=s
  }
  form(bob,0xe64232,[[-.087,.049,.049],[0,.148,.148],[.074,.063,.063]])
  cyl(bob,white,0,0,0,.15,.035,.15);cyl(bob,ink,0,.108,0,.018,.118,.018);cyl(bob,0xffc448,0,.162,0,.026,.057,.026)
  bake(bob,'fishing-float')
  const line=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(13*3),3)),new T.LineBasicMaterial({color:0xf2f6fa}))
  line.userData.own=true;line.frustumCulled=false;g.add(line)
  return {g,pole,bob,line,pieces,
    bend(k){for(let i=1;i<parts;i++)pieces[i].rotation.x=-k*(.32+.3*i)},
    tip(v){v.set(0,seg,0);pieces[parts-1].updateWorldMatrix(true,false);return pieces[parts-1].localToWorld(v)},
    // From a to b, hanging by `sag` metres in the middle.
    string(a,b,sag){
      const q=line.geometry.attributes.position
      for(let i=0;i<13;i++){const k=i/12;q.setXYZ(i,a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k-sag*4*k*(1-k),a.z+(b.z-a.z)*k)}
      q.needsUpdate=true
    }}
}
const flat=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false})
const hoop=new T.RingGeometry(.82,1,28).rotateX(-Math.PI/2),disc=new T.CircleGeometry(1,20).rotateX(-Math.PI/2)
const lay=(root,geo,mat)=>{const m=new T.Mesh(geo,mat);m.renderOrder=4;root.add(m);return m}
// Where the bait will fall: a ring that shrinks onto a dot.
export function mark(root){
  const g=group(root),a=lay(g,hoop,flat(0xffcf21,.95)),b=lay(g,disc,flat(0xffcf21,.8));b.scale.setScalar(.13)
  g.userData.animate=t=>a.scale.setScalar(.5+.12*Math.sin(t*7));return g
}
// The back of a fish at the surface, its head to -z.
export function back(root){
  const g=group(root);orb(g,0x35505a,0,0,0,.2,.22,.8);box(g,0x2a4048,0,.12,.06,.02,.14,.18).rotation.x=-.5;box(g,0x2a4048,0,.03,.46,.02,.2,.2);batch(g);return g
}
// The sign of the fish below: small rings, fine bubbles, or a back that turns the water over.
export function signOf(root,kind){
  const g=group(root),list=[]
  if(kind==='rings')for(let i=0;i<4;i++){const m=lay(g,hoop,flat(white,0)),a=i*2.4;m.position.set(Math.cos(a)*(.35+.3*i),0,Math.sin(a)*(.35+.3*i));list.push(m)}
  else if(kind==='bubbles')for(let i=0;i<9;i++)list.push(orb(g,0xffffff,Math.cos(i*2.4)*.13*i,0,Math.sin(i*2.4)*.13*i,.1,.1,.1))
  else{
    const back=group(g,.75,-.03,0);form(back,0x35505a,[[-.3,.01,.01],[-.1,.12,.12],[.1,.13,.13],[.42,.01,.03]],7).rotation.x=Math.PI/2
    box(back,0x2a4048,0,.09,.05,.015,.1,.13).rotation.x=-.5;list.push(back);for(let i=0;i<2;i++)list.push(lay(g,hoop,flat(white,0)))
  }
  g.userData.animate=t=>{
    if(kind==='rings')list.forEach((m,i)=>{const k=(t*.7+i*.31)%1;m.scale.setScalar(.06+.42*k);m.material.opacity=.75*(1-k)})
    else if(kind==='bubbles')list.forEach((m,i)=>{const k=(t*.9+i*.37)%1;m.scale.setScalar(.03+.075*k);m.position.y=-.03+.07*k;m.visible=k<.93})
    else{const a=t*1.3;list[0].position.set(Math.cos(a)*.75,-.05+.05*Math.sin(t*1.9),Math.sin(a)*.75);list[0].rotation.y=-a;list.slice(1).forEach((m,i)=>{const k=(t*.45+i*.5)%1;m.scale.setScalar(.25+1.15*k);m.material.opacity=.7*(1-k)})}
  }
  return g
}
// What is no fish.
export function junk(root,name){
  const g=group(root)
  if(name==='kummik'){cyl(g,0x3e6b3a,0,.12,0,.17,.3,.17);box(g,0x3e6b3a,0,-.05,-.08,.16,.12,.32);box(g,0x20261f,0,-.12,-.08,.18,.04,.34)}
  else if(name==='ostukäru'){const c=0xaab4bd;for(const y of [-.1,.1,.3])for(const s of [-1,1]){box(g,c,s*.26,y,0,.03,.03,.8);box(g,c,0,y,s*.4,.52,.03,.03)}for(let i=-2;i<=2;i++)for(const s of [-1,1])box(g,c,s*.26,.1,i*.18,.02,.42,.02);box(g,0xd2473d,0,.36,.5,.56,.05,.05)}
  else{cyl(g,ink,0,0,0,.05,.3,.05).rotation.z=Math.PI/2;for(const s of [-1,1])cyl(g,0x3ddc97,s*.19,0,0,.065,.15,.065).rotation.z=Math.PI/2;box(g,ink,.05,.05,0,.1,.07,.06)}
  batch(g);g.userData.animate=t=>{g.rotation.z=.1*Math.sin(t*3)};return g
}
// B2105: how the anglers of the later waters look; the first three are in care-art.js.
const looks={
  peipsi:{model:0,skin:0,hair:0,hairColor:6,gear:2,bag:3,jewel:0,fit:[7,5,1,2,2,2]},vorts:{model:0,skin:1,hair:0,hairColor:3,gear:4,bag:3,jewel:0,fit:[6,8,1,1,2,2]},
  parnu:{model:0,skin:0,hair:0,hairColor:4,gear:3,bag:3,jewel:0,fit:[10,8,1,2,2,2]},narva:{model:0,skin:0,hair:0,hairColor:6,gear:1,bag:3,jewel:0,fit:[7,3,1,2,2,10]},
  haapsalu:{model:0,skin:1,hair:0,hairColor:6,gear:3,bag:3,jewel:0,fit:[4,7,1,1,2,10]},sorve:{model:0,skin:0,hair:0,hairColor:3,gear:4,bag:3,jewel:0,fit:[10,11,1,2,2,2]},
  ahja:{model:0,skin:0,hair:0,hairColor:1,gear:4,bag:2,jewel:0,fit:[6,10,1,2,2,2]},nikerjarv:{model:0,skin:2,hair:0,hairColor:6,gear:2,bag:3,jewel:0,fit:[0,8,0,1,2,2]},
  kasmu:{model:0,skin:1,hair:0,hairColor:6,gear:3,bag:3,jewel:0,fit:[6,3,1,1,1,2]}
}
// The old angler of a place and his things. lift(q): the ground; at(u,v): a point of the place; a: the way out.
export function corner(root,id,s,{at,lift,water,a,ice}){
  const g=group(root),put=(o,q,y=lift(q),r=a)=>{o.position.set(q.x,y,q.z);o.rotation.y=r;return o},[u,v]=s.man
  const m=at(u,v),man=put(group(g),m);man.body=resident(man,{kind:id,who:s.who,look:looks[id]})
  const things=group(g),b=put(group(things),at(u+(u<-3?.75:0),v+(u<-3?.3:.9)))
  cyl(b,0x2f74c0,0,.17,0,.34,.32,.34);cyl(b,0x1c3a55,0,.32,0,.29,.03,.29);box(b,0xaec8de,.04,.35,.02,.05,.05,.3).rotation.x=.7
  if(id!=='tiik'){ // the pond's board stands by its jetty (fishing.js)
    const w=put(group(things),at(id==='jogi'?-5.6:1.45,id==='jogi'?-2.4:-4.6),undefined,a+Math.PI)
    for(const d of [-.7,.7])box(w,0x5f452c,d,.6,0,.08,1.3,.08)
    sign(w,'KALAPÜÜK',0,1.15,-.05,1.5,.34,'#1f3b5c','#ffffff').rotation.y=Math.PI;sign(w,'KALAPÜÜK',0,1.15,.05,1.5,.34,'#1f3b5c','#ffffff')
  }
  // What a hooked fish makes for.
  if(!ice){
    const r=group(things)
    if(s.snag==='pilliroog')for(let i=0;i<34;i++){
      const q=at(s.side*(3.1+(i*.618%1)*2.2),3.4+(i*.382%1)*3.6),h=1+.7*(i*.73%1);const c=cyl(r,i%3?0x7d9a4c:0xa8a25a,q.x,water(q)+h/2-.25,q.z,.03,h,.03);c.rotation.z=.12*Math.sin(i*3)
      if(i%4===0)cyl(r,0x6b4426,q.x,water(q)+h-.3,q.z,.07,.2,.07)
    }else if(s.snag==='kivid')for(let i=0;i<8;i++){
      const q=at(s.side*(3+(i*.618%1)*2.4),3.2+(i*.382%1)*Math.min(4.5,s.reach[1]-4)),w=.7+.7*(i*.73%1),c=orb(r,[0x8b8a86,0x77787a,0x9a948a][i%3],q.x,water(q)-.08,q.z,w,.55*w,.8*w);c.rotation.y=i*1.3
    }else for(let i=0;i<5;i++){const q=at(s.side*(3+(i%2)*.8),5+i*1.3);cyl(r,0x5a4632,q.x,water(q)-.1,q.z,.28,2.2,.28);cyl(r,0x3b2d20,q.x,water(q)+.95,q.z,.31,.08,.31)}
    batch(r)
  }
  batch(b);return {g,man}
}
