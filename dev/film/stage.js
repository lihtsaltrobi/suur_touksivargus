// B1999: what the film's chapters are staged with, on top of the trailer's camera (dev/trailer-page.js): people of the cast
// who stand, walk, look at each other and gesture while their own line is heard, scooters with numbers and lamps, a tram, the
// frozen bay. A chapter's scenes (ptk/<nr>-kaadrid.js) take everything from here.
import {T,box,cyl,orb,vehicle} from '/art.js'
import {G,scene,camera} from '/game.js'
import {headingOf} from '/facing.js'
import {setHead} from '/head-turn-rules.js'
import {express} from '/face-art.js'
import {keys,moods,MOST} from '/face-rules.js'
import {mouthAt} from '/__trailer/__V__-time.js'
import {studio} from '/buses.js'
import {actor as cast_,along as along_,strike,seen,known,thing as thing_,path,mix,smooth,ease,clamp,between,y,dress} from '/__trailer/__V__-page.js'
import {cast,dressUp} from '/__trailer/__V__-cast.js'
export {T,box,cyl,orb,vehicle,G,scene,camera,headingOf,setHead,strike,seen,path,mix,smooth,ease,clamp,between,y,dress,cast}

// Whoever and whatever this picture brings: what an earlier moment of the shot brought and this one does not is put out of
// sight (tidy), so a shot says only who is there now.
const here=new Set()
export const actor=(name,o)=>{here.add(name);return cast_(name,o)},along=(name,...o)=>{here.add(name);return along_(name,...o)}
export const thing=(name,make)=>{here.add('#'+name);const g=thing_(name,make);g.visible=true;return g}
export function tidy(){for(const [name,g] of known())if(!here.has(name)){if(name[0]==='#')g.visible=false;else cast_(name,{y:-900,moving:false})}}

const {sin,cos,PI,abs,floor,min,max,hypot,atan2}=Math,R=PI/180
export const wave=(t,k,s=0)=>sin(t*k+s)*.6+sin(t*k*1.73+s*2.1)*.4
// ---- Cameras.
// Looking at x,z from dist metres off, along the compass heading, pitch degrees down.
export const spot=(x,z,dist,heading,pitch,lift=1.5,fov=40)=>{const g=y(x,z)+lift,h=heading*R,p=pitch*R;return {at:[x-sin(h)*cos(p)*dist,g+sin(p)*dist,z+cos(h)*cos(p)*dist],look:[x,g,z],fov}}
// A place beside somebody at q {x,z,a}: metres to its right, up from the ground there and ahead.
export const off=(q,right,up,ahead,ground=true)=>{const x=q.x+cos(q.a)*right-sin(q.a)*ahead,z=q.z-sin(q.a)*right-cos(q.a)*ahead;return [x,(ground?y(x,z):q.y||0)+up,z]}
// Seen from beside q to a point beside q, both as [right,up,ahead].
// The same place as {x,z}, for people and things.
export const by=(q,right,ahead)=>({x:q.x+cos(q.a)*right-sin(q.a)*ahead,z:q.z-sin(q.a)*right-cos(q.a)*ahead})
export const frame=(q,from,to,fov=40)=>({at:off(q,...from),look:off(q,...to),fov})
// The camera in somebody's hands: it breathes. much: 1 is a calm hand.
export const hand=(view,t,much=1)=>{const d=hypot(...view.at.map((v,i)=>v-view.look[i]))*.0035*much;return {...view,at:view.at.map((v,i)=>v+.006*much*wave(t,.9,i*3)),look:view.look.map((v,i)=>v+d*wave(t,.7,i*5+1)),roll:(view.roll||0)+.0016*much*wave(t,.5,9)}}

// ---- Speech: who says what when, from the chapter and the clips' own lengths.
let lines=[],now=null,lips=false
export const mouths=on=>{lips=on} // chapter.lips: whether the mouths move with the words
export const script=(list)=>{lines=list}
export const scene_=name=>{now=name}
// 0..1: how much `who` is speaking t seconds into this shot; with id, only that line.
export function speaking(who,t){let k=0;for(const l of lines)if(l.shot===now&&l.who===who&&!l.off){const u=t-l.from;if(u>-.2&&u<l.dur+.15)k=max(k,smooth((u+.2)/.3)*smooth((l.dur+.15-u)/.35))}return k}

// ---- People. o: {x,z} where, to: whom or what they face ([x,z] or a name), gaze: whom they look at (a name or [x,y,z]),
// pose and k: how they stand (vilks-poses.js), talk: the gesture while they speak ('' none), phone, on: metres above ground.
const eyes=new Map(),places=new Map(),puffs=new Map()
const point=q=>typeof q==='string'?places.get(q):q&&(q.length===3?{x:q[0],y:q[1],z:q[2]}:{x:q[0],z:q[1]})
export function person(name,t,{to=null,a=null,gaze=null,pose='stand',k=1,pt=t,talk='talk',lean=0,breath=1,on=0,tilt=0,mood=null,...o}={}){
  const q=cast[name.split(' ')[0]]||{},near=o.near;places.set(name,{x:o.x,z:o.z,y:(o.y??y(o.x,o.z,near)+on)+1.56})
  const f=point(to);if(f)a=headingOf(f.x-o.x,f.z-o.z);a??=0
  const g=actor(name,{y:y(o.x,o.z,near)+on,...q,...o,a});delete g.gloves
  const s=speaking(name,t)
  if(o.moving)strike(name,Float32Array.from(figureOf(pose,pt,B)),pt,pose==='stand'?0:k) // walking: the game's own legs
  else strike(name,s>.02&&talk&&!o.phone?blend(pose,talk,pt,t,s*.8*(o.much??1),k):blend(pose,pose,pt,t,0,k),t,1)
  eyes.set(name,{gaze,tilt,s,t,breath,lean,mood});return g
}
// Two poses in one, as the twenty numbers of vilks-poses.js.
import {pose as numbers,size as many,mix as blendPoses} from '/vilks-poses.js'
const A=new Float32Array(many),B=new Float32Array(many),S=new Float32Array(many)
// Poses of the film's own, over the game's standing one: only what differs, as (t) → numbers.
import {names} from '/vilks-poses.js'
export const own={ // a chapter may add its own
  reach:t=>({aR:1.02+.03*sin(t*2),oR:.02,fR:.28,bx:-.16,hx:-.22}), // a hand on the handlebar
  brush:t=>({aR:.82+.05*sin(t*11),oR:.05+.16*sin(t*11),fR:.3,bx:-.42,hx:-.1,lL:.22,lR:.1,sL:-.2,sR:-.2,dy:-.03}), // wipes snow off something low
  stoop:()=>({aL:.35,aR:.45,fL:.5,fR:.5,bx:-.62,hx:.12,lL:.3,lR:.15,sL:-.3,sR:-.3,dy:-.05}), // reads something low
  work:t=>({dy:-.42,bx:-.45,lL:1.75,lR:1.75,sL:-2.1,sR:-2.1,aL:1.05+.05*sin(t*3),aR:1.05+.09*sin(t*4.1),fL:.35,fR:.4+.1*sin(t*4.1),hx:-.18}), // squats over a small thing
  cold:t=>({aL:.62,aR:.66,oL:-.2,oR:-.2,fL:1.3,fR:1.25,bx:-.06,bz:.012*sin(t*21),dy:-.01+.01*sin(t*6)}), // arms round oneself
  haul:t=>({bx:.22,aL:1.05,aR:1.15,oL:.02,oR:.02,fL:.2,fR:.15,lL:.3*sin(t*5),lR:-.3*sin(t*5),sL:-.3*max(0,cos(t*5)),sR:-.3*max(0,-cos(t*5))}),
  hush:t=>({aR:1.3,oR:.6,fR:.06,hx:-.12,hy:-.25,bx:-.05,bz:-.03}), // lays a hand on a lamp beside
  seat:t=>({dy:-.46,lL:1.5,lR:1.5,sL:-1.5,sR:-1.5,aL:.62,aR:.62,oL:-.2,oR:-.12,fL:.75,fR:.75,bx:.012*sin(t*1.5)}), // sits, hands in the lap
  tied:t=>({dy:-.46,lL:1.5,lR:1.5,sL:-1.5,sR:-1.5,aL:.62,oL:-.2,fL:.8,aR:1.25,oR:-.1,fR:.35,bx:.012*sin(t*1.5)}), // the same, the right hand held to a pole in front
  search:t=>({dy:-.46,lL:1.5,lR:1.5,sL:-1.5,sR:-1.5,by:.55,bx:-.12,hx:-.3,aL:.85+.12*sin(t*5),aR:1.0+.12*sin(t*4+1),oL:.25,oR:.05,fL:.9,fR:.7+.2*sin(t*6)}), // goes through a neighbour's pockets
  hands:t=>({aL:.75,aR:.78,oL:-.12,oR:-.12,fL:1.15,fR:1.1+.05*sin(t*3),hx:-.32,bx:-.05}), // looks at something small held in both hands
  greet:t=>({aR:.6,oR:.85,fR:1.9,foR:.1+.16*sin(t*6.5),hx:.02}), // half a wave, at the shoulder
  heart:t=>({aR:.42,oR:.12,fR:1.75,foR:-1.0,aL:.5,oL:-.2,fL:1.35,bx:-.03+.012*sin(t*1.6),hx:-.06}), // a hand on the heart
  pocket:()=>({aL:.12,aR:.12,oL:.2,oR:.2,fL:.85,fR:.85,foL:-.35,foR:-.35}), // hands in the pockets
  pull:t=>({aR:2.45,oR:.12,fR:.35,bx:.04,hx:.12}), // a cord overhead
  still:t=>({bx:.012*sin(t*1.5),aL:.06,aR:.06,fL:.16,fR:.16}),
}
const figureOf=(name,t,to)=>{const f=own[name];if(!f)return numbers(name,t,to);numbers('stand',t,to);const o=f(t);for(const k in o)to[names.indexOf(k)]=o[k];return to}
function blend(a,b,ta,tb,k,whole){
  numbers('stand',ta,S);figureOf(a,ta,A);blendPoses(S,A,whole,A)
  if(k){figureOf(b,tb,B);if(A[14]>1)for(const i of [0,3,14,15,16,17,18,19])B[i]=A[i];blendPoses(A,B,k,A)} // who sits goes on sitting while the hands talk
  return Float32Array.from(A)
}
// Along a path at s metres; what else as for person().
export function walk(name,t,way,s,{side=0,pose='stand',k=1,...o}={}){const q=way.at(s);return person(name,t,{x:q.x+cos(q.a)*side,z:q.z-sin(q.a)*side,a:q.a,moving:true,pose,k,...o})}
export function ride(name,t,way,s,o={}){
  const {side=0,gaze,mood,...rest}=o,q=cast[name]||{},p=along(name,way,s,{ride:'Bolt',side,...q,...rest});delete p.gloves;strike(name,'stand',t,0) // no pose from before
  places.set(name,{x:p.x,z:p.z,y:p.y+1.7});eyes.set(name,{gaze,tilt:0,s:speaking(name,t),t,breath:1,rides:true,mood});return p
}
// After the game has posed them: gloves, breath in the cold. Late (after its own eyes): the heads.
let steam=null
export const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
function soft(){if(steam)return steam;const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,1,32,32,31);r.addColorStop(0,'#fff');r.addColorStop(.4,'#fff7');r.addColorStop(1,'#fff0');q.fillStyle=r;q.fillRect(0,0,64,64);return steam=new T.CanvasTexture(c)}
export const sprite=(g,color,opacity=0,add=false)=>{const o=new T.Sprite(new T.SpriteMaterial({map:soft(),color,transparent:true,depthWrite:false,opacity,fog:false,blending:add?T.AdditiveBlending:T.NormalBlending}));o.userData.keep=true;g.add(o);return o}
const world=new T.Vector3(),ahead=new T.Vector3()
export function posed(cold){
  for(const [name,e] of eyes){const o=seen(name),q=cast[name.split(' ')[0]];if(o?.body&&q)dressUp(q,o);if(o&&e.mood)express(o,e.mood)}
  if(cold)for(const [name,e] of eyes){
    const o=seen(name);if(!o?.body||!e.breath)continue
    const g=thing('aur '+name,g=>{for(let i=0;i<7;i++)sprite(g,0xdfe6f2).userData.i=i}),h=o.body.userData.joints.head
    h.updateWorldMatrix(true,false)
    // Calm: one breath in three seconds. While speaking the mouth steams all the time: who speaks is seen without lips.
    for(const m of g.children){const i=m.userData.i,own=(name.length*.37)%1,u=i<4?((e.t/3.1+own-i*.028)%1+1)%1*2.6:((e.t*1.25+i/3)%1+1)%1,life=clamp(u)
      const loud=i<4?.16*(1-e.s*.6):.3*e.s
      world.set(0,1.6-.02,-.2-.42*life).applyMatrix4(h.matrixWorld);m.position.set(world.x,world.y+.1*life*life,world.z)
      m.scale.setScalar(.07+.27*life);m.material.opacity=u<1?loud*sin(PI*min(1,life*1.02))*e.breath:0}
  }
}
// A head is turned, it does not jump: towards where it wants to look, nearly there in half a second.
const turned=new Map()
export function heads(){
  for(const [name,e] of eyes){
    const o=seen(name),h=o?.body?.userData.joints.head;if(!h)continue
    const g=point(e.gaze);let yaw=h.rotation.y,pitch=h.rotation.x // nobody in particular: as the pose or the phone has it
    if(g){const p=places.get(name),dx=g.x-p.x,dz=g.z-p.z,a=headingOf(dx,dz)-o.rotation.y;yaw=clamp(atan2(sin(a),cos(a)),-1.15,1.15);pitch=clamp(atan2((g.y??p.y)-p.y,hypot(dx,dz)),-.6,.5)}
    const was=turned.get(name),dt=was?e.t-was.t:-1,k=was&&was.o===o&&dt>=0&&dt<.3?1-Math.exp(-7*dt):1
    const now={o,t:e.t,yaw:mix(was?.yaw??yaw,yaw,k),pitch:mix(was?.pitch??pitch,pitch,k)};turned.set(name,now)
    setHead(h,now.yaw+(g?.05*wave(e.t,.8,name.length):0)+e.s*.07*sin(e.t*2.9),now.pitch+e.tilt+e.s*.05*sin(e.t*5.3))
  }
}
// ---- Moods of the film's own: the game's are made to be read across a street, from an arm's length less says more.
const part=(a,k,o={})=>keys.map((q,i)=>o[q]??mix(moods.calm[i],moods[a][i],k))
Object.assign(moods,{smile:part('happy',.5,{high:.86,open:.15,even:1,half:.05,corner:.011}),worry:part('fear',.5,{open:.1,even:1,half:.034,corner:-.005}),sad:part('hurt',.5,{high:.8,open:.1,even:1,half:.036,corner:-.007}),shock:part('fear',.85,{open:.7,even:1,half:.03})})
// ---- Mouths. The game's own talking is five syllables a second whatever is said; here the mouth has the shape of the letter that is
// heard (voice.py's marks), and is shut in every pause. After the game's faces (faces.js), so for the picture at hand only.
const M=Object.fromEntries(keys.map((k,i)=>[k,i])),mouthed=new Set(),taller=new T.Matrix4()
export function talk(){
  if(!lips)return
  for(const [name,e] of eyes){
    const f=seen(name)?.body?.userData.face,l=lines.find(l=>l.shot===now&&l.who===name&&!l.off&&e.t>l.from-.12&&e.t<l.from+l.dur+.12);if(!f?.skeleton)continue
    if(!l){if(mouthed.delete(name)&&!e.mood)f.show(false);continue}
    const m=mouthAt(l,e.t-l.from)||{open:0,wide:0},k=smooth((e.t-l.from+.12)/.12)*smooth((l.from+l.dur+.12-e.t)/.12),was=f.now,n=[...was]
    n[M.even]=mix(n[M.even],1,k);n[M.half]=mix(n[M.half],(e.mood?n[M.half]:.04)*(1+(m.wide>0?.22:.42)*m.wide),k)
    n[M.open]=mix(n[M.open],min(MOST,.12+2.6*m.open),k);n[M.down]+=.006*m.open*k;n[M.brow]+=.004*e.s*max(0,wave(e.t,2.1,name.length))
    f.now=n;f.said=0;f.show(true)
    if(f.on){f.pose();const h=1+.8*m.open*k,y0=f.rest.mouth[2].y+.003;for(let i=2;i<7;i++)f.joints[i].local.premultiply(taller.set(1,0,0,0,0,h,0,y0*(1-h),0,0,1,0,0,0,0,1))} // a jaw that drops: wider open than the game's own faces go
    f.now=was;mouthed.add(name)
  }
}
export const wipe=()=>{here.clear();eyes.clear();places.clear();dark()}

// ---- Scooters. n: the number on the stem; lamp 0..1; snow: how much lies on it.
const plate=new Map()
function digits(n){if(!plate.has(n)){const c=document.createElement('canvas');c.width=256;c.height=96;const q=c.getContext('2d');q.fillStyle='#f6f3e6';q.fillRect(0,0,256,96);q.fillStyle='#14181f';q.font='800 84px DM, Liberation Sans';q.textAlign='center';q.textBaseline='middle';q.fillText(n,128,52);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;plate.set(n,t)}return plate.get(n)}
export function scooter(name,{x,z,a=0,n='',lamp=0,snow=0,lift=0,tilt=0,rear=1,beam=0,flat=true}){
  const g=thing(name,g=>{
    vehicle(g,'Bolt',0x29c46a)
    if(n)for(const d of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(.24,.09),new T.MeshStandardMaterial({map:digits(n),roughness:.6}));m.position.set(d*.119,.235,.02);m.rotation.y=d*PI/2;m.userData.flat=true;g.add(m)}
    if(n){const m=new T.Mesh(new T.PlaneGeometry(.17,.064),new T.MeshStandardMaterial({map:digits(n),roughness:.6}));m.position.set(0,1.12,-.575);m.rotation.set(-.12,PI,0);m.userData.flat=true;g.add(m)}
    if(snow){const w=0xeef3fa;orb(g,w,0,.27,.1,.21,.09*snow,.8);orb(g,w,0,1.47,-.45,.6,.07*snow,.12);orb(g,w,0,.34,.58,.13,.07*snow,.3)}
    const l=sprite(g,0xfff1cf,0,true);l.name='lamp';l.position.set(0,1.29,-.63)
    const r=sprite(g,0xff2a1c,0,true);r.name='taga';r.position.set(0,.36,.76)
  })
  g.position.set(x,y(x,z)+lift,z);g.rotation.set(0,a,0,'YXZ');g.rotation.z=tilt
  const l=g.getObjectByName('lamp'),r=g.getObjectByName('taga');l.material.opacity=lamp;l.scale.setScalar(.18+.3*lamp);r.material.opacity=.8*lamp*rear;r.scale.setScalar(.2)
  return g
}
// Real lights: a few that are in the scene from the first shot to the last and only change place and strength. A light more or
// less gives every material of the town a new program, and since B1982 those of a town built before it are never drawn again.
const lamps=window.__filmLamps??=(()=>{const g=new T.Group();g.name='film lamps';scene.add(g);const l={point:[],spot:[]}
  for(let i=0;i<4;i++){const q=new T.PointLight(0xffffff,0,12,1.6);g.add(q);l.point.push(q)}
  for(let i=0;i<2;i++){const q=new T.SpotLight(0xffffff,0,30,.42,.7,1.3);g.add(q,q.target);l.spot.push(q)}
  return l})()
const used={point:0,spot:0},next=kind=>{const q=lamps[kind][used[kind]++];if(!q)throw Error('too many lights ('+kind+')');return q}
export function light(at,color,power,far=12,decay=1.6){const q=next('point');q.position.set(...at);q.color.set(color);q.intensity=power;q.distance=far;q.decay=decay;return q}
export function beam(at,to,color=0xfff0cc,power=40,far=30,angle=.42){const q=next('spot');q.position.set(...at);q.target.position.set(...to);q.target.updateMatrixWorld();q.color.set(color);q.intensity=power;q.distance=far;q.angle=angle;return q}
export const dark=()=>{used.point=used.spot=0;for(const l of [...lamps.point,...lamps.spot])l.intensity=0}

// A few flakes in the still air round the view: n of them, falling and drifting by t. Greyer than snow, for they are in the dark.
export function flurry(t,view,n=700,{color=0xa9b4cb,size=.028,wide=14}={}){
  const g=thing('helbed',g=>{const p=new Float32Array(1400*3);const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.Points(q,new T.PointsMaterial({map:soft(),color,size,transparent:true,opacity:.8,depthWrite:false}));m.frustumCulled=false;m.userData.flat=true;g.add(m)})
  const m=g.children[0],p=m.geometry.attributes.position,[X,Y,Z]=view.at,dx=view.look[0]-X,dz=view.look[2]-Z,d=hypot(dx,dz)||1,cx=X+dx/d*wide*.45,cz=Z+dz/d*wide*.45,r=i=>{const v=sin(i*127.1)*43758.5453;return v-floor(v)},wrap=(v,c)=>c+((v-c)%wide+1.5*wide)%wide-wide/2
  for(let i=0;i<1400;i++){const v=.55+.5*r(i+.3);if(i<n)p.setXYZ(i,wrap(r(i)*wide+t*.35*v+.25*sin(t*.9+i),cx),wrap(r(i+.7)*wide-t*v,Y+1.5),wrap(r(i+.5)*wide+.2*t+.25*sin(t*.7+i*2),cz));else p.setXYZ(i,0,-999,0)}
  p.needsUpdate=true;return g
}

// ---- A tram of two sections along a straight way: s metres to its nose.
export function tram(name,way,s,{kind='old',ref='2',dest='Kopli',warm=1}={}){
  const k=studio(kind),L=k.length,step=L+.4
  for(let i=0;i<k.sections;i++){
    const g=thing(name+i,g=>{k.make(g,ref,dest,i);if(warm)for(const d of [-1,1]){const l=sprite(g,0xffe2ab,0,true);l.name='sees'}}),q=way.at(s-L/2-i*step)
    g.position.set(q.x,y(q.x,q.z)-.05,q.z);g.rotation.y=q.a
  }
  return way.at(s)
}
// ---- The bay under ice: a wide sheet over the sea, with drifts and cracks drawn on it. level: its height.
let icy=null
export function ice(x,z,{size=900,level=-11}={}){
  const g=thing('jää',g=>{
    if(!icy){const c=document.createElement('canvas');c.width=c.height=1024;const q=c.getContext('2d');q.fillStyle='#b9c8d6';q.fillRect(0,0,1024,1024);let s=5;const r=()=>(s=(s*16807)%2147483647)/2147483647
      for(let i=0;i<900;i++){const X=r()*1024,Y=r()*1024,w=30+r()*170,h=6+r()*26;for(const [dx,dy] of [[0,0],[1024,0],[-1024,0],[0,1024],[0,-1024]]){q.save();q.translate(X+dx,Y+dy);q.scale(w,h);const e=q.createRadialGradient(0,0,0,0,0,1);const v=r()>.42?'235,242,250':'120,142,165';e.addColorStop(0,`rgba(${v},.32)`);e.addColorStop(1,`rgba(${v},0)`);q.fillStyle=e;q.fillRect(-1,-1,2,2);q.restore()}}
      q.strokeStyle='#5d7386';for(let i=0;i<26;i++){let X=r()*1024,Y=r()*1024,a=r()*6.28;q.lineWidth=.6+r()*1.6;q.beginPath();q.moveTo(X,Y);for(let k=0;k<14;k++){a+=(r()-.5)*.9;X+=cos(a)*22;Y+=sin(a)*22;q.lineTo(X,Y)}q.stroke()}
      icy=new T.CanvasTexture(c);icy.wrapS=icy.wrapT=T.RepeatWrapping;icy.colorSpace=T.SRGBColorSpace;icy.anisotropy=8}
    const map=icy.clone();map.needsUpdate=true;map.repeat.set(size/38,size/38)
    const m=new T.Mesh(new T.PlaneGeometry(size,size).rotateX(-PI/2),new T.MeshStandardMaterial({map,roughness:.75}));m.receiveShadow=true;m.userData.flat=true;g.add(m)
  });g.position.set(x,level,z);return g
}
