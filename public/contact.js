// B1284, B1212: the contact shadows of what moves, and the light all contact shadows follow. One mesh for the whole
// city, placed anew every frame: a soft dark quad under each walker and player round the camera and under each car,
// bus, tram and parked car, its body's shade fading out past the sills and a darker patch where each tyre stands
// (contact-rules.js vehicleShape). One draw call however many there are. The tiles' pads under the street things
// (contact-pads.js) and the creases at walls and kerbs (grime.js) take the same light, set here each frame from the
// daylight, the cloud and the street lamps (contact-rules.js lightOf). On the low setting (quality.js level, tierOf)
// only plain blobs close by remain: no wheels, no foot ring, no crease, no parked cars.
// B964's dark pane under a far parked car stays: it is the body's underside, and it hides the middle of the car's quad
// here, so nothing is darkened twice; the B1618 pads are this light's too.
import {T} from './art.js'
import {sendUsed} from './effect-view.js'
import {G,onFrame,onSetup,testApi,scene,camera,town,net,p,w,floor} from './game.js'
import {skiing} from './ski.js'
import {decal} from './road-layers.js'
import {contactLight,contactShader} from './contact-pads.js'
import {creaseOn} from './grime.js'
import {lightOf,tierOf,vehicleShape,KINDS,BODY,lampNear,LAMP} from './contact-rules.js'
import {wheelSpots} from './tyres.js'
import {shapeType} from './cab-body.js'
import {hulls} from './thing-rules.js'
import {daylightAt} from './clock.js'
import {litAt} from './lit-rules.js'
import {windowsLit} from './night-rules.js'
import {today} from './weather.js'
import {level} from './quality.js'
import {wet} from './wet.js'
import * as mirror from './street-mirror.js'
import {REACH} from './street-mirror-rules.js'
import {parkedRow} from './parked-table.js' // B1982
import {close} from './near-ones.js' // B1982

const f=v=>(+v).toFixed(3)
// cShape: kind (0 a round or oval blob, 1 a vehicle), its core's half width and half length (a vehicle: its body's),
// dark; cWheel: a vehicle's wheels (half track, front and rear axle, -z ahead), and how near a lit lamp it stands.
const reach=KINDS.body.fade+.05,blob=KINDS.person.fade
const material=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:decal})
const uWheels={value:1}
material.onBeforeCompile=s=>{
  s.uniforms.uContactWheels=uWheels
  contactShader(s,`vec2 size=vContactShape.yz,quad=vContactShape.x<.5?size+${f(blob)}:size+${f(reach)};
	vec2 P=vContactAt*2.*quad;float dark=vContactShape.w,lit=uContactStrength+uContactLamp*vContactWheel.w;
	if(vContactShape.x<.5){
	  // A walker's feet or a bike's tyres: an oval, dark over its core and fading out round it. B1965: as far along it as
	  // across, else a scooter's was cut off straight at both ends.
	  float r=length(P/max(size,vec2(.01))),away=max(0.,1.-1./max(r,.001))*length(P)/${f(blob)};
	  contactAlpha=dark*lit*contactProfile(away,uContactSoft);
	}else{
	  // Under the body, dark within its sills, fading out past them.
	  vec2 d=abs(P)-size*vec2(${f(BODY.w)},${f(BODY.l)});float away=length(max(d,0.))/${f(KINDS.body.fade)};
	  contactAlpha=dark*lit*contactProfile(away,uContactSoft);
	  // Where each tyre stands: a patch along the road, darkest at its middle.
	  if(uContactWheels>.5){
	    vec4 wh=vContactWheel;float e=9.;
	    for(int i=0;i<4;i++){vec2 c=vec2(i%2==0?-wh.x:wh.x,i<2?wh.y:wh.z);e=min(e,length((P-c)/vec2(.15,.28)));}
	    contactAlpha=max(contactAlpha,${f(KINDS.wheel.dark)}*lit*contactProfile(max(0.,e-1.)*.2/${f(KINDS.wheel.fade)},uContactSoft));
	  }
	}`,'attribute vec4 cShape;attribute vec4 cWheel;varying vec4 vContactShape;varying vec4 vContactWheel;varying vec2 vContactAt;',
  'vContactShape=cShape;vContactWheel=cWheel;vContactAt=position.xz;')
  s.fragmentShader='uniform float uContactWheels;varying vec4 vContactShape;varying vec4 vContactWheel;varying vec2 vContactAt;\n'+s.fragmentShader
}
material.customProgramCacheKey=()=>'b1284moving'

const MOST=700
let mesh=null,shape=null,wheel=null
const at=new T.Matrix4(),place=new T.Vector3(),turn=new T.Quaternion(),size=new T.Vector3(),lean=new T.Euler(0,0,0,'YXZ')
// Switched off (state.on false) for a picture of the same frame without them; forced (state.level) to show the low
// setting; the readings of the last frame (count, light).
const state={on:true,level:null,count:0,light:null,tier:null}
onSetup(()=>{
  const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  shape=new T.InstancedBufferAttribute(new Float32Array(MOST*4),4);wheel=new T.InstancedBufferAttribute(new Float32Array(MOST*4),4)
  shape.setUsage(T.DynamicDrawUsage);wheel.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('cShape',shape);geo.setAttribute('cWheel',wheel)
  mesh=new T.InstancedMesh(geo,material,MOST);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name='Kontaktvarjud liikuval';mesh.count=0;mesh.frustumCulled=false;mesh.userData.byBox=true;mesh.renderOrder=1;mesh.castShadow=mesh.receiveShadow=false
  scene.add(mesh)
})
// Lit lamp heads in 10 m cells, gathered from the tiles now and then (they only change as tiles come and go).
let lamps=new Map(),gathered=-1
const cell=(i,j)=>i*131072+j // B1732: a number, not a text made nine times for each thing in each frame after dark
function gather(){
  lamps=new Map()
  for(const t of town.tiles.values())for(const l of t.lamps||[]){const k=cell(Math.floor(l[0]/10),Math.floor(l[2]/10));(lamps.get(k)||lamps.set(k,[]).get(k)).push(l)}
}
function lampAt(x,z){
  let best=Infinity
  const i=Math.floor(x/10),j=Math.floor(z/10)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const list=lamps.get(cell(i+a,j+b));if(list)for(const l of list){const d=Math.hypot(l[0]-x,l[2]-z);if(d<best)best=d}}
  return best<LAMP.far?lampNear(best):0
}
// The vehicle shapes, once a type.
const shapes=new Map(),lengths=new Map() // length -> the same by type (B1982: no text put together for each in every picture)
function shapeOf(type,length){
  const of=length?lengths.get(length)||lengths.set(length,new Map()).get(length):shapes,made=of.get(type)
  if(made)return made
  {
    const h=hulls[type],spots=wheelSpots[type]
    const s=h?vehicleShape(h.size,spots):type==='Bus'?vehicleShape([2.55,12],wheelSpots.Bus):vehicleShape([2.4,length||9.6],null)
    s.axles=[s.wheels[1][0],s.wheels[0][1],s.wheels[2][1]] // half track, front, rear
    of.set(type,s);return s
  }
}
// B1265: whether water lies near the camera: it mirrors what is by it in dry weather too.
function byWater(){
  if(!town)return false
  const {x,z}=camera.position
  for(const t of town.tiles.values())if((t.sea?.length||t.ponds?.length)&&Math.abs(t.x-x)<190&&Math.abs(t.z-z)<190)return true
  return false
}
let n=0,lampy=false,range=70,most=MOST
function put(x,y,z,q,kind,hw,hl,dark,wh){
  if(n>=most)return
  const dx=x-camera.position.x,dz=z-camera.position.z
  if(dx*dx+dz*dz>range*range)return
  const quadW=kind?hw+reach:hw+blob,quadL=kind?hl+reach:hl+blob
  at.compose(place.set(x,y,z),q,size.set(quadW*2,1,quadL*2))
  at.toArray(mesh.instanceMatrix.array,n*16)
  const s=shape.array,v=wheel.array,i=n*4
  s[i]=kind;s[i+1]=hw;s[i+2]=hl;s[i+3]=dark
  v[i]=wh?wh[0]:0;v[i+1]=wh?wh[1]:0;v[i+2]=wh?wh[2]:0;v[i+3]=lampy?lampAt(x,z):0
  n++
}
const flat=new T.Quaternion()
const person=(x,y,z)=>put(x,y+.02,z,flat,0,KINDS.person.core,KINDS.person.core,KINDS.person.dark,null)
function car(type,o,dark=KINDS.body.dark,length){
  const s=shapeOf(type,length)
  // A bike, a scooter or a board: an oval along it.
  if(!(hulls[type]?.size?.[0]>=1.1)&&type!=='Bus'&&type!=='Tram'){
    const h=hulls[type]?.size||[.5,1.5],l=o.lies
    if(l){turn.setFromEuler(lean.set(0,l.a,0));return put(l.x,l.y+.03,l.z,turn,0,.34,h[1]*.4,KINDS.person.dark,null)} // B1997: it lies on its side (rides.js)
    turn.setFromEuler(lean.set(0,o.rotation.y,0))
    return put(o.position.x,o.position.y+.02,o.position.z,turn,0,h[0]*.25,h[1]*.42,KINDS.person.dark,null)
  }
  // B2332: one on its side or its roof darkens the road it lies on, not a pane beside it.
  const q=o.quaternion,up=1-2*(q.x*q.x+q.z*q.z)
  if(up<.8)return over(o,s,Math.abs(up),dark)
  put(o.position.x,o.position.y+.03,o.position.z,q,1,s.w,s.l,dark,s.axles)
}
const HIGH=1.5
function over({position:{x,y,z},quaternion:q},s,up,dark){
  const X=x+2*(q.x*q.y-q.w*q.z)*HIGH/2,Y=y+(1-2*(q.x*q.x+q.z*q.z))*HIGH/2,Z=z+2*(q.y*q.z+q.w*q.x)*HIGH/2
  const nx=-2*(q.x*q.z+q.w*q.y),nz=2*(q.x*q.x+q.y*q.y)-1,flatly=Math.hypot(nx,nz),ground=floor(X,Z,Y),high=Y-ground
  if(high>3)return
  turn.setFromEuler(lean.set(0,flatly>.2?Math.atan2(-nx,-nz):0,0))
  put(X,ground+.09,Z,turn,1,HIGH/2+(s.w-HIGH/2)*up,Math.max(HIGH/2,s.l*flatly),dark*Math.min(1,Math.max(0,(3-high)/2)),null)
}
// B1887: a skier's stays on the snow and lies along the slope, fainter the higher they fly.
function skier(o){
  const {x,z}=o.position,a=o.rotation.y,dx=Math.sin(a),dz=Math.cos(a),y=floor(x,z),up=o.position.y-y
  if(up>4)return
  turn.setFromEuler(lean.set(-Math.atan((floor(x+dx,z+dz)-floor(x-dx,z-dz))/2),a,Math.atan((floor(x+dz,z-dx)-floor(x-dz,z+dx))/2)))
  put(x,y+.12,z,turn,0,.14,.6,KINDS.person.dark*(1-up/4),null)
}
// B1965: whoever flies or jumps: theirs stays on the ground below too, fainter the higher they are (it hung in the air under
// a glider's feet). Whether they are off it.
function aloft(q,o){
  if(q.glide===undefined&&!q.jump)return false
  const {x,y,z}=o.position,ground=floor(x,z,y)+.08,up=y-ground
  if(up<.25)return false
  if(up<4){turn.setFromEuler(lean.set(0,o.rotation.y,0));put(x,ground+.02,z,turn,0,KINDS.person.core,q.ride?.6:KINDS.person.core,KINDS.person.dark*(1-up/4),null)}
  return true
}
// B1996: a vehicle in the middle of a jump: the same on the road under it, without its tyres.
function under(type,o){
  const {x,y,z}=o.position,ground=floor(x,z,y-.9)+.09,up=y-ground,s=shapeOf(type)
  if(up>4)return
  turn.setFromEuler(lean.set(o.fly.road,o.rotation.y,0))
  put(x,ground+.05,z,turn,1,s.w,s.l,KINDS.body.dark*(1-up/4),null)
}
function update(){
  n=0
  if(!mesh)return
  const minutes=G.minutes??720,day=daylightAt(minutes),tier=tierOf(state.level??level())
  const light=lightOf({day,cloud:today.cloud,lamps:litAt(minutes)})
  const on=state.on&&!w.game&&p.room==='city'
  const L=contactLight
  L.uContactStrength.value=light.strength;L.uContactSoft.value=light.soft;L.uContactLamp.value=tier.low?0:light.lamp
  L.uContactRing.value=tier.ring?1:0;L.uContactOn.value=on?1:0
  creaseOn.value=on&&tier.crease?1:0;uWheels.value=tier.wheels?1:0
  state.light=light;state.tier=tier
  range=tier.range;most=Math.min(MOST,tier.most);lampy=light.lamp>.01
  if(lampy&&(gathered<0||G.elapsed-gathered>2)){gather();gathered=G.elapsed}
  mirror.begin(camera,on&&(wet.state.value.x>.02||byWater()),level(),windowsLit(minutes).home,day) // B1249: the wet ground mirrors what is gone through here
  if(on&&town){
    // The players first: their own figure is the one looked at most.
    for(const q of [p,...(w.others||[])]){
      const o=G.actors.get(q===p?'me':q.id)
      if(!o?.visible||q.room&&q.room!=='city')continue
      if(skiing(q.ride))skier(o)
      else if(q.ride==='Horse'){if(!o.going?.aloft){const {x,y,z}=o.position,s=Math.sin(o.rotation.y)*.55,c=Math.cos(o.rotation.y)*.55;for(const d of [1,-1])person(x-s*d,y,z-c*d)}} // B1800: under its fore and its hind legs
      else if(q.ride){if(o.aloft)under(shapeType(q.ride,q.cab,q.color),o);else if(!aloft(q,o))car(shapeType(q.ride,q.cab,q.color),o);mirror.vehicle(q.ride,o.position.x,o.position.y,o.position.z,o.rotation.y,q.color);if(o.body?.visible)mirror.person(o,o.body,Math.max(0,o.body.position.y))}
      else{if(!aloft(q,o))person(o.position.x,o.position.y,o.position.z);mirror.person(o,o.body)}
    }
    const cx=camera.position.x,cz=camera.position.z,r2=range*range,near=(x,z)=>(x-cx)**2+(z-cz)**2<=r2
    // B1982: of the walkers and the cars those near only (near-ones.js); nobody reaches further here (contact-rules.js tierOf).
    const {walkers,cars}=close()
    for(const rec of walkers){const a=rec.actor;if(a.visible&&!a.userData.unseen&&a.parent){person(a.position.x,a.position.y,a.position.z);mirror.person(a)}}
    for(const c of cars){const a=c.actor;if(a?.visible&&!a.userData.unseen&&a.parent){car(shapeType(c.type,c.taxi,c.color),a);mirror.vehicle(c.type,a.position.x,a.position.y,a.position.z,a.rotation.y,c.color)}}
    if(tier.parked)for(const t of town.tiles.values()){
      if(Math.abs(t.x-cx)>150+range||Math.abs(t.z-cz)>150+range)continue // a tile wholly out of reach
      // Not yet sorted (undefined) draws as far (parked-real.js).
      if(!t.standing?.length)continue
      const row=parkedRow(t)
      for(let i=0;i<row.ground;i++)if(near(row.x[i],row.z[i])){
        const q=row.cars[i]
        if(q.is==='real'||q.is==='taken')continue
        turn.setFromEuler(lean.set(q.tilt||0,q.a,q.roll||0))
        const s=shapeOf(q.type);put(q.x,q.y+.03,q.z,turn,1,s.w,s.l,KINDS.body.dark,s.axles)
        mirror.vehicle(q.type,q.x,q.y,q.z,q.a,q.color)
      }
    }
    const wide=Math.max(range,REACH)+80 // B1982: the buses and trams of the whole town are not gone through part by part
    for(const v of town.transit?.live||[])if(!(Math.abs(v.x-cx)>wide||Math.abs(v.z-cz)>wide))for(const o of v.parts)if(o.visible!==false&&o.parent){car(v.k.rail?'Tram':'Bus',o,KINDS.body.dark,v.k.length);mirror.vehicle(v.k.rail?'Tram':'Bus',o.position.x,o.position.y,o.position.z,o.rotation.y,v.k.color,v.k.length)}
    if(tier.parked)for(const [id,o] of G.parked){const v=net.state[o.sharedAs??='ride:'+id];if(v?.type&&o.visible&&o.parent){if(!o.drowned)car(shapeType(v.type,v.taxi,v.color),o);if(!o.lies)mirror.vehicle(v.type,o.position.x,o.position.y,o.position.z,o.rotation.y,v.color)}}
  }
  mirror.end()
  mesh.count=n;state.count=n
  if(n)sendUsed(n,mesh.instanceMatrix,shape,wheel)
}
onFrame(700,update)
testApi({contact:{state,set(o={}){Object.assign(state,o);update();return {on:state.on,level:state.level}}}})
