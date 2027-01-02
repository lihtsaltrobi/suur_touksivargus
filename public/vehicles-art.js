// B988: vehicles and rides (cars, the van, the motorbike, the scooter, skis and board), their wheels, wear and flat
// tyres, the crate and the office Octavia.
import {wheelSpots} from './tyres.js'
import {crushShown} from './crush-rules.js'
import {looks,brokenKey} from './glass-rules.js'
import {T,ink,yellow,mint,white,group,box,orb,cyl,form,sign,batch,bake,bakedGeometry,baking,wearing,takeOff,forgetIdle,models,shells,painted} from './prims-art.js'
import {cars} from './car-types.js'
import {spots} from './lamp-rules.js'
import {lenses,shine,darkLamps} from './car-shine.js'
import {blender,addParts,isIn,need,onceIn,onGone} from './sport-model.js'
import {dent,changeBody,forgetBent} from './dents.js'
import {vanGold,vanPaint} from './van-rules.js'
import {crank,rear} from './cycle-rules.js'
import {steering} from './hand-place-rules.js'
// Every paint keeps its own baked model for good, and other players choose the
// paint. Past the limit new paints get the default one, so memory stays bounded. B2127: room for every paint of the traffic (car-types.js)
// and 48 more.
const paintLimit=48+cars.reduce((n,c)=>n+(c.paints?.length||0),0),usedPaints=new Set()
// B1537: a wreck's lamps stay dark at night (car-shine.js).
const sheet=m=>{m.userData.sheet=true;return m} // prims-art.js turned()
const wrecked=sheet(shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true}),undefined,'b1537-wreck',darkLamps))
wrecked.like=painted // B2322: drawn as this one while its own program is not there yet (own/frame.js)
export const defaultPaint=0x3458ee
export function limitPaint(type,color){
  const key=type+color
  if(color===defaultPaint||usedPaints.has(key))return color
  // B2127: with many kinds of cars the limit is for those there are now, not for all there have been.
  if(usedPaints.size>=paintLimit)for(const k of usedPaints)if(!models.has(k)&&!models.has(k.replace(/^Car/,'car')))usedPaints.delete(k)
  if(usedPaints.size>=paintLimit)return defaultPaint
  usedPaints.add(key)
  return color
}
// body: another coachwork on the same wheels, by its name in bodies (the patrol cars, B1038).
export function vehicle(g,type,color=defaultPaint,wear=0,tyres=0,body=type,crush){
  const o=model(g,body,limitPaint(type,color),type)
  // B1616: a body with wheels and a size of its own (the ride-hailing hatch and estate) that rides as another type.
  if(body!==type&&wheelSpots[body])o.userData.body=body
  if(tyres)flats(o,type,tyres)
  // B920: wear is smooth (0..3, 3 a wreck); the body shows the nearest whole dent count. B1148: a car on four wheels
  // shows them on the side that was hit (crush-rules.js); what no side carries, and any other vehicle's, at the front.
  const shown=crushShown(wheelSpots[type]?crush:undefined,wear)
  if(shown){
    // B1783: its own body bent there (dents.js); a cycle has plates at its front wheel.
    if(cycleParts[type])dentCycle(o,type,shown[0]);else dent(o,body,shown,wear===3)
    if(wear===3){o.scale.y=.68;o.rotation.z=.103;o.traverse(m=>{if(m.material===painted)m.material=wrecked})}
  }
  // B929: shot rays look these up to spark on the bodywork.
  if(wheelSpots[type]){o.userData.shell=type;shells.add(o)}
  return o
}
// B2127: the real body for one that stood in, made in steps.
function* fitting(o,m,type,color){
  if(m.userData.off||!isIn(type))return
  const was=m.userData.model
  const geo=yield* wearing(type+color,()=>baking([rawModel(type,color)]))
  geo.userData.body=type
  if(!m.userData.off&&changeBody(o,m,was,geo))takeOff(was);else takeOff(geo)
}
onGone(type=>{forgetBent(type);forgetIdle(geo=>geo.userData.body===type)})
// Which types some car wears now.
export function worn(){const out=new Set();for(const {userData:q} of models.values())if(q.body&&q.wearers>0)out.add(q.body);return out}
// B1640: the whole baked body of a style in exactly this paint, as no driven car has it (parked-cars.js wholeShape): no
// paint limit, no dents, no shell for shots.
export const bareModel=(type,color)=>model(new T.Group(),type,color)
// B1647: the parts of a car's model as built, unbaked, their glass, lamps and paint sorted (car-shine.js lenses), for
// car-lite.js to thin out into its far stand-in.
let raw=false
export function rawModel(type,color){raw=true;try{return model(new T.Group(),type,color)}finally{raw=false}}
// B1982: the baked body of a car nobody wears yet, in steps before vehicle() puts it on: all at once it was 8 to 13 ms of
// one picture on a console. The answer gives back the hold on it, once the car is made.
export function* readyBody(type,color=defaultPaint){
  if(!bodies[type]||!isIn(type))return ()=>{}
  const paint=limitPaint(type,color),geo=yield* wearing(type+paint,()=>baking([rawModel(type,paint)]))
  geo.userData.body=type
  return ()=>takeOff(geo)
}
// B1149: the broken glass and lamps of a car (glass-rules.js) on its baked body: the same program with the state in two
// uniforms, one material per state that is seen (and per wreck or not), made once and shared by every such car.
const brokenLooks=new Map()
export function breakage(o,glass=0,lamps=0){
  const key=brokenKey(glass,lamps)
  if(!o||!key&&!o.userData.broken)return o
  o.traverse(m=>{
    const whole=m.userData.whole||(m.material===painted||m.material===wrecked?m.material:null)
    if(!whole)return
    m.userData.whole=whole
    if(!key){m.material=whole;return}
    const wreck=whole===wrecked,k=key+(wreck?'w':'')
    if(!brokenLooks.has(k)){
      const {panes,lamps:out}=looks(glass,lamps)
      brokenLooks.set(k,sheet(shine(new T.MeshStandardMaterial({vertexColors:true,flatShading:true}),undefined,'b1149-broken',wreck?darkLamps:undefined,
        {panes:new T.Vector4(...panes),lamps:new T.Vector4(...out)})))
      brokenLooks.get(k).like=painted
    }
    m.material=brokenLooks.get(k)
  })
  o.userData.broken=key
  return o
}
// B1717: broken glass and a wreck have shader programs of their own, and a crashed car was left out of the picture for up
// to a second, until the driver had built them (patient.js). These two unseen bodies stand in the scene from the start,
// so precompile.js makes both programs behind the loading screen.
export function brokenSamples(){
  const g=new T.Group(),one=new T.BufferGeometry()
  for(const k of ['position','normal','color'])one.setAttribute(k,new T.BufferAttribute(new Float32Array(9),3))
  for(const material of [painted,wrecked]){const m=new T.Mesh(one,material);m.frustumCulled=false;g.add(m);if(material===painted)breakage(m,1)}
  g.visible=false;g.name='Katkise auto proov'
  return g
}
// B1822: what one rides in the open crumples at its front wheel, by its own size: n bent plates.
function dentCycle(o,type,n){
  const [,z,r,,,x=0]=cycleParts[type].wheels[0],wide={Moto:.16,Quad:.34}[type]||.1,by=type==='Quad'?.12:.03,bent=group(o,0,0,z)
  for(let i=0;i<n;i++){const t=.5+i*.8,m=box(bent,i%2?0x534b55:0x39303e,(i%2?-x:x)+(i-1)*.025,r+(r+by)*Math.sin(t),-(r+by)*Math.cos(t),wide,.02,r*.6);m.rotation.set(t-1.2,0,.35-.3*i)}
}
// B872: flat tyres. The baked body leans into the flat corners and each flat
// gets a squashed tyre bulging on the road with its rim sunk low. Calling it
// again (a traffic car shot twice) replaces the previous look.
export function flats(o,type,mask){
  const spot=wheelSpots[o.userData.body||type]
  if(!spot)return o
  let {tilt,flat}=o.userData
  flat?.removeFromParent()
  if(!tilt){tilt=new T.Group();tilt.add(...o.children);o.add(tilt);o.userData.tilt=tilt}
  const [track,front,rear,size]=spot,on=[0,1,2,3].filter(i=>mask>>i&1),count=f=>on.filter(f).length
  const l=count(i=>!(i&1)),r=on.length-l,back=count(i=>i>1),ahead=on.length-back
  tilt.rotation.z=(l-r)*.06/track;tilt.rotation.x=(back-ahead)*.06/(rear-front);tilt.position.y=-.03*on.length
  flat=o.userData.flat=group(o)
  for(const i of on){
    const x=(i&1?1:-1)*(track+.02),z=i<2?front:rear
    cyl(flat,ink,x,size*.2,z,size*.4,.34,size*1.14).rotation.z=1.57
    cyl(flat,0x9aa3ad,x*1.02,size*.36,z,size*.56,.3,size*.56).rotation.z=1.57
  }
  return o
}
export function wheels(o,track,axle,size,spokes){
  for(const d of [-1,1])for(const q of [-1,1]){
    const hub=wheel(o,d*track,size/2,q*axle,size/2,Math.PI/spokes,q<0)
    cyl(hub,ink,0,0,0,size,.26,size).rotation.z=1.57
    cyl(hub,0xdce9f6,0,0,0,size*.67,.274,size*.67).rotation.z=1.57
    cyl(hub,0x444253,0,0,0,size*.57,.284,size*.57).rotation.z=1.57
    for(let i=0;i<spokes;i++)box(hub,0xdce9f6,d*.14,0,0,.024,size*.59,.05).rotation.x=i*Math.PI/spokes
  }
}
// B1381: the centre of one wheel that rolls about x; gap is the angle after which its spokes look the same again.
export function wheel(o,x,y,z,radius,gap,front=false){
  const hub=group(o,x,y,z);hub.userData.part={kind:'wheel',radius,gap,front};return hub
}
// B1302: two wipers at rest along the foot of a windscreen, given as the first two rows of its form().
export function wipers(o,[y0,w0,d0,z0=0],[y1,,d1,z1=0]){
  const a=z0-d0/2,b=z1-d1/2,tall=Math.hypot(y1-y0,b-a),slope=Math.atan2(b-a,y1-y0),long=Math.min(.64,tall*.8)
  for(const x of [-w0*.36,w0*.02]){
    const arm=group(o,x,y0+.07*Math.cos(slope)+.022*Math.sin(slope),a+.07*Math.sin(slope)-.022*Math.cos(slope))
    arm.rotation.x=slope;arm.userData.part={kind:'wiper',way:1}
    box(arm,ink,long/2,0,0,long,.028,.02);box(arm,ink,0,0,0,.06,.06,.03)
  }
}
const glass=0x323d61
export const bodies={
  // Skis and a snowboard under a rider standing on them (B845); the poles are in the skier's hands (ski-pose.js).
  Ski(o){
    for(const d of [-1,1]){
      box(o,0xd8342c,d*.12,.03,.05,.09,.03,1.7);box(o,0xd8342c,d*.12,.07,-.84,.09,.03,.14).rotation.x=.5
      box(o,white,d*.12,.049,.05,.028,.01,1.69)
      for(const z of [-.56,.63])box(o,ink,d*.12,.056,z,.082,.01,.14).rotation.y=.24
      for(const z of [-.12,.13])box(o,ink,d*.12,.071,z,.106,.056,.084)
    }
  },
  Board(o){
    box(o,0x2c8ae8,0,.035,0,.32,.035,1.5)
    for(const d of [-1,1]){
      const tip=group(o,0,.035,d*.74)
      tip.rotation.x=-d*.43
      box(tip,0x2c8ae8,0,0,d*.051,.311,.035,.114)
      box(tip,ink,0,0,d*.122,.257,.035,.048)
      box(o,ink,d*.155,.035,0,.014,.038,1.48)
      for(const z of [.47,.59])box(o,d>0?yellow:white,0,.055,z*d,.29,.012,.075).rotation.y=.34
      const binding=group(o,0,.074,d*.25,d*.17)
      box(binding,ink,0,0,0,.26,.046,.14)
      box(binding,0x152033,.111,.048,0,.036,.105,.15).rotation.z=-.2
      box(binding,yellow,-.04,.034,0,.045,.045,.147)
    }
  },
  // B1884: the supercar made in Blender (sport-model.js, tools/blender/orkaan.py; B1619 had a 911-like coupe here); the hand-built
  // wedge below stands in when that file could not be loaded.
  Sport(o,color){
    if(blender.Sport)return blenderBody(o,'Sport',color,[[.882,1.2,0,-1.26],[1.14,0,0,-.5]])
    // A low mid-engined wedge with a rear wing.
    const stripe=color===white?ink:white
    form(o,color,[[.14,1.8,4.35],[.31,1.99,4.54],[.55,1.99,4.4],[.76,1.85,3.54,.33]],-12)
    form(o,0x214065,[[.72,1.76,2.77,.27],[1.22,1.31,1.25,.36]],-12)
    form(o,color,[[1.19,1.36,1.36,.35],[1.27,1.2,1.13,.37]],-12)
    box(o,ink,0,.165,-2.2,1.86,.07,.21)
    box(o,ink,0,.342,-2.242,.91,.204,.071)
    box(o,ink,0,.3,2.22,1.62,.2,.12)
    box(o,ink,0,1.036,1.98,1.89,.06,.33)
    for(const d of [-1,1]){
      box(o,color,d*.94,1.055,1.98,.034,.145,.38)
      box(o,ink,d*.68,.87,1.98,.062,.36,.19)
      box(o,ink,d*.99,.482,.68,.054,.27,.54).rotation.x=.32
      box(o,stripe,d*1.001,.292,0,.025,.048,2.02)
      box(o,ink,d*.976,.179,0,.101,.1,2.27)
      box(o,color,d*.77,.964,.54,.07,.57,.1).rotation.z=d*.43
      box(o,0xb7e6ff,d*.716,1.091,.02,.033,.046,.83).rotation.z=d*.43
      box(o,ink,d*.957,.65,.235,.05,.05,.205)
      box(o,color,d*.921,.814,-.655,.243,.12,.17)
      box(o,ink,d*.642,.36,-2.241,.283,.17,.08)
      box(o,white,d*.667,.544,-2.174,.391,.095,.134).rotation.y=d*.14
      box(o,stripe,d*.154,.658,-1.815,.204,.024,.81).rotation.x=-.267
      box(o,stripe,d*.154,1.272,.363,.204,.017,1.13)
      for(const x of [.48,.74])cyl(o,0xff3638,d*x,.554,2.2,.17,.06,.17).rotation.x=1.57
      cyl(o,0xdce9f6,d*.48,.3,2.294,.126,.112,.126).rotation.x=1.57
    }
    wheels(o,.91,1.34,.69,5);wipers(o,[.72,1.76,2.77,.27],[1.22,1.31,1.25,.36])
  },
  // B1819: the seven-seater made in Blender (tools/blender/estate.py); without its file a tall upright one on the same
  // wheels with roof rails and a spare wheel.
  SUV(o,color){
    if(blender.SUV)return blenderBody(o,'SUV',color,[[1.27,1.3,0,-.95],[1.63,0,0,-.3]])
    wheels(o,.835,1.43,.74,4);o=group(o);o.scale.x=.97
    form(o,color,[[.4,1.88,4.4],[.56,2,4.55],[1.02,2,4.5],[1.16,1.9,4.3]],-12)
    form(o,glass,[[1.12,1.86,3.3,.42],[1.74,1.64,2.75,.5]],-12)
    form(o,color,[[1.7,1.68,2.85,.5],[1.82,1.56,2.65,.5]],-12)
    box(o,ink,0,.47,0,2.02,.16,4.3)
    box(o,ink,0,.86,-2.26,.95,.26,.06)
    for(let i=-3;i<=3;i++)box(o,0xb3c3cf,i*.13,.86,-2.298,.045,.21,.024)
    box(o,ink,0,.544,-2.264,1.958,.221,.158)
    box(o,white,0,.569,-2.351,.482,.124,.026)
    box(o,0x95acba,0,.391,-2.129,1.11,.135,.424)
    for(const z of [-.38,1.38])box(o,0xb3c3cf,0,1.94,z,1.53,.045,.085)
    for(const d of [-1,1]){
      box(o,ink,d*.7,1.9,.5,.06,.06,2.2)
      for(const z of [.086,1.21])box(o,color,d*.879,1.43,z,.091,.629,.131).rotation.z=d*.17
      for(const z of [-.1,1.035])box(o,ink,d*.993,1.018,z,.05,.062,.23)
      for(const z of [-.51,1.51])box(o,ink,d*.7,1.852,z,.072,.118,.098)
      box(o,0xaec4da,d*1.014,.414,0,.195,.076,1.934)
      box(o,0x96bad9,d*.892,1.643,.66,.025,.055,.94)
      box(o,yellow,d*.872,.751,-2.289,.112,.061,.04)
      box(o,white,d*.84,.989,2.29,.194,.069,.025)
      box(o,color,d*1.02,1.24,-.75,.2,.18,.16)
      box(o,white,d*.74,.88,-2.25,.36,.24,.07)
      box(o,0xff3638,d*.84,.98,2.25,.22,.36,.07)
    }
    cyl(o,ink,0,1.02,2.34,.72,.2,.72).rotation.x=1.57
    cyl(o,0xdce9f6,0,1.02,2.36,.38,.2,.38).rotation.x=1.57
    wipers(o,[1.12,1.86,3.3,.42],[1.74,1.64,2.75,.5])
  },
  // B1819: the estate made in Blender (tools/blender/estate.py); without its file a long, plain one on the same wheels.
  Estate(o,color){
    if(blender.Estate)return blenderBody(o,'Estate',color,[[1.04,1.2,0,-.91],[1.37,0,0,-.28]])
    wheels(o,.79,1.39,.65,4);o=group(o);o.scale.x=.97
    form(o,color,[[.22,1.78,4.5],[.4,1.9,4.7],[.76,1.9,4.62],[.92,1.8,4.4]],-12)
    form(o,glass,[[.89,1.77,3.45,.44],[1.4,1.5,2.75,.6]],-12)
    form(o,color,[[1.37,1.53,2.82,.6],[1.46,1.42,2.65,.6]],-12)
    box(o,ink,0,.6,-2.33,.8,.18,.05);box(o,ink,0,.36,0,1.93,.09,4.6)
    for(const y of [.56,.626])box(o,0xc0ccd6,0,y,-2.363,.766,.023,.025)
    box(o,white,0,.403,-2.368,.492,.124,.032)
    box(o,ink,0,1.054,2.112,.727,.047,.045).rotation.z=.082
    box(o,color,0,1.432,1.983,1.54,.063,.204)
    for(const d of [-1,1]){
      for(const z of [.5,1.5])box(o,color,d*.82,1.15,z,.08,.52,.11).rotation.z=d*.26
      box(o,ink,d*.62,1.5,.6,.05,.05,2.1)
      for(const z of [.32,1.32])box(o,ink,d*.935,.8,z,.04,.047,.212)
      box(o,0xe3ede9,d*.954,.6,0,.021,.044,2.13)
      box(o,0xe3ede9,d*.897,.91,.396,.028,.04,2.854)
      box(o,0x9ab9d1,d*.789,1.313,.972,.031,.051,.825)
      box(o,ink,d*.744,.423,-2.337,.213,.082,.064)
      box(o,yellow,d*.808,.65,-2.354,.072,.122,.025)
      box(o,white,d*.822,.787,2.355,.162,.062,.026)
      box(o,color,d*.92,.98,-.72,.22,.13,.17)
      box(o,white,d*.64,.64,-2.32,.42,.18,.06)
      box(o,0xd2262c,d*.82,.78,2.32,.2,.34,.06)
    }
    box(o,white,0,.6,2.34,.5,.12,.03)
    wipers(o,[.89,1.77,3.45,.44],[1.4,1.5,2.75,.6])
  }
}
// B1619: a Blender body (sport-model.js), its one wheel at each corner (turned round on the left, so its face looks out) rolling and
// steering like the others (parts.js), and wipers at the foot of the windscreen (screen:
// its lower and upper edge as wipers() takes them).
export function blenderBody(o,type,color,screen){
  const parts=blender[type],[track,front,rear,size]=wheelSpots[type]
  addParts(o,parts,'',color)
  for(const d of [-1,1])for(const z of [front,rear]){
    const hub=wheel(o,d*track,size/2,z,size/2,2*Math.PI/5,z<0)
    addParts(hub,parts,'wheel_')
    if(d<0)for(const m of hub.children)m.rotation.y=Math.PI
  }
  wipers(o,...screen)
}
// B1820: the panel van with what it wears over its paint: 'courier', 'ambulance', 'police' or nothing.
export function blenderVan(o,color,dress){
  blenderBody(o,'Van',color,[[1.31,1.5,0,-1.93],[2.13,0,0,-1.17]])
  if(dress)addParts(o,blender.Van,dress+'_',color)
}
// B1822: the kick scooters, the bicycles, the motorbike and the quad bike of cycles.glb (tools/blender/cycles.py): the pack of the body, each wheel
// [pack, z, radius] front first, its scale, how often its face repeats in a turn and its x, and the middle of the cranks. What
// turns with the handlebar and the stand (put away while one rides) are pieces of their own (parts.js).
export const cycleParts={
  Bolt:{pack:'',wheels:[['wheel',-.61,.155,1,5],['wheel',.61,.155,1,5]]},
  Kick:{pack:'kick',wheels:[['wheel',-.47,.108,.108/.155,5],['wheel',.47,.108,.108/.155,5]]}, // a courier's own
  Bike:{pack:'bike',wheels:[['spoked',-.56,.34,1,7],['spoked',.5,.34,1,7]],crank:crank.z},
  Cargo:{pack:'cargo',wheels:[['small',-1.02,.25,1,6],['spoked',.5+rear,.34,1,7]],crank:crank.z+rear},
  Moto:{pack:'moto',wheels:[['mfront',-.77,.33,1,5],['mrear',.77,.33,1,5]]},
  Quad:{pack:'quad',wheels:[-.64,.64].flatMap(z=>[.46,-.46].map(x=>['atv',z,.3,1,5,x]))}
}
export function blenderCycle(o,type,color){
  const parts=blender.Cycle,{pack,wheels,crank:middle}=cycleParts[type],{at,up}=steering[type]
  addParts(o,parts,pack&&pack+'_',color)
  const bar=group(o,...at);bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...up));bar.updateMatrix()
  addParts(bar,parts,pack+'steer_',color);const back=bar.matrix.clone().invert()
  for(const m of bar.children)m.applyMatrix4(back)
  bar.userData.part={kind:'steer'}
  const stand=addParts(new T.Group(),parts,pack+'stand_',color);if(stand.children.length){stand.userData.part={kind:'stand'};o.add(stand)}
  wheels.forEach(([name,z,r,s,n,x=0])=>{const hub=wheel(o,x,r,z,r,2*Math.PI/n,z<0);addParts(hub,parts,name+'_',color);for(const m of hub.children)m.scale.setScalar(s)})
  if(middle!=null){const gear=wheel(o,0,crank.y,middle,crank.radius,2*Math.PI);gear.userData.part.tell=true;addParts(gear,parts,'crank_',color)}
  return o
}
// One baked model a paint, the plain one for afar with it (thin()).
function cycleModel(o,type,color,key){
  if(!models.has(key)){
    blenderCycle(o,type,color);lenses(o,color,true,type)
    const far=addParts(new T.Group(),blender.Cycle,'lod1'+cycleParts[type].pack+'_',color);lenses(far,color,true,type)
    bake(o,key);models.get(key).userData.lite=bakedGeometry([far]);return o
  }
  return bake(o,key)
}
// B1822: shows the plain model of a scooter or a bicycle from d metres (a little later than back to the full one), so
// hundreds of rental ones cost a tenth of the triangles; nothing for a vehicle without one, or taken apart by parts.js.
export const plainFrom=32
const skins=new WeakMap()
export function thin(o,d){
  let s=skins.get(o)
  if(s===undefined){
    s=null;o.traverse(m=>{const lite=m.isMesh&&m.geometry.userData.lite;if(lite&&!s)s={m,full:m.geometry,lite}});skins.set(o,s)
  }
  if(!s||s.m.userData.whole)return
  const far=d>(s.m.geometry===s.lite?plainFrom-3:plainFrom)
  s.m.geometry=far?s.lite:s.full
}
// B1537: before a model is baked its glass, lamps and paint are sorted out, if the vehicle has lamps (lamp-rules.js).
function baked(o,key,kind,paint){
  if(raw||!models.has(key)){const lit=spots[kind];if(lit&&!lit.dark)lenses(o,paint,!lit.front[0],kind)}
  return raw?o:bake(o,key)
}
// B1819: the ordinary car is a compact five-door hatchback made in Blender (sport-model.js, tools/blender/car.py); this
// hand-built saloon stands in when the file cannot be had.
function plainCar(o,color){
  const glass=0x23476c,silver=0xdce9f6
  // Chamfered bodywork, sloping windscreen and rear quarter lights.
  form(o,color,[[.207,1.81,4.27],[.381,1.951,4.49],[.739,1.958,4.42],[.899,1.817,4.17]],-12)
  form(o,glass,[[.884,1.796,2.978,.127],[1.405,1.499,1.734,.201]],-12)
  form(o,color,[[1.383,1.533,1.811,.214],[1.464,1.436,1.686,.206]],-12)
  wheels(o,.921,1.35,.733,3);wipers(o,[.884,1.796,2.978,.127],[1.405,1.499,1.734,.201])
  for(const d of [-1,1]){
    box(o,ink,d*.964,.31,0,.065,.114,2.34)
    box(o,color,d*.931,.961,-.686,.243,.133,.178)
    const pillar=box(o,ink,d*.819,1.147,.06,.062,.543,.097);pillar.rotation.z=d*.27
    box(o,ink,0,.354,d*2.224,1.76,.094,.069)
    box(o,color,d*.761,1.15,1.289,.123,.783,.088).rotation.set(-.84,0,d*.241)
    box(o,color,d*.768,1.15,-.921,.091,.874,.064).rotation.set(.947,0,d*.209)
    for(const q of [-1,1]){
      box(o,ink,d*.977,.77,.486+q*.53,.021,.044,.204)
    }
    box(o,ink,d*.611,.676,-2.2,.554,.191,.062)
    box(o,white,d*.611,.687,-2.208,.49,.132,.066)
    box(o,0xffad29,d*.81,.656,-2.246,.077,.064,.022)
    box(o,silver,d*.974,.901,-.589,.168,.04,.019)
    box(o,silver,d*.908,.914,.16,.027,.029,2.21)
    box(o,ink,d*.715,.434,-2.215,.31,.093,.074)
    box(o,white,d*.761,.44,-2.254,.147,.037,.021)
    box(o,0x311e31,d*.633,.687,2.209,.54,.236,.065)
    for(const x of [.507,.734])cyl(o,0xff3638,d*x,.692,2.247,.182,.04,.182).rotation.x=1.57
    box(o,color,d*.583,.949,1.96,.104,.191,.187)
  }
  box(o,color,0,1.046,1.966,1.831,.084,.218)
  box(o,ink,0,.59,-2.215,.682,.194,.035)
  for(const y of [.527,.584,.641])box(o,silver,0,y,-2.234,.644,.014,.013)
  box(o,white,0,.412,-2.264,.47,.104,.019)
  box(o,0x166ce6,-.202,.412,-2.276,.053,.104,.014)
  box(o,white,0,.579,2.236,.483,.121,.023)
  box(o,0x166ce6,-.21,.579,2.252,.057,.12,.021)
  for(let i=-3;i<=3;i++)box(o,ink,i*.047+.025,.574,2.251,.027,.059,.009)
}
// B2443: what such a body wears that is no part of its one mesh, {type: o => …}: the board of a bus.
export const dressed={}
function model(g,type,color,kind=type){
  const o=group(g)
  // B1822: made in Blender, the scooter always in its green, the motorbike in its red; the hand-built one below stands in.
  if(cycleParts[type]&&blender.Cycle&&!raw){const paint=type==='Bolt'?mint:type==='Moto'?0xf44422:color;return cycleModel(o,type,paint,type+paint)}
  if(type==='Bolt'){
    box(o,ink,0,.15,0,.23,.09,1.27);box(o,mint,0,.205,0,.24,.055,.96)
    cyl(o,mint,0,.8,-.52,.087,1.25,.087).rotation.x=.12
    box(o,ink,0,1.4,-.45,.7,.08,.09)
    box(o,mint,0,1.4,-.45,.36,.1,.1)
    box(o,0x2a3749,0,.243,0,.207,.025,.83)
    for(const s of [-1,1]){
      box(o,ink,s*.09,.24,-.58,.034,.25,.08).rotation.x=.26
      box(o,0xffc634,s*.109,.26,-.58,.012,.105,.05).rotation.x=.26
      box(o,ink,s*.285,1.38,-.394,.13,.024,.094)
    }
    box(o,ink,0,.309,.57,.14,.048,.29).rotation.x=.16
    box(o,white,0,1.373,-.517,.121,.064,.06)
    for(const z of [-.61,.61]){
      cyl(o,ink,0,.15,z,.31,.11,.31).rotation.z=1.57
      cyl(o,mint,0,.15,z,.17,.12,.17).rotation.z=1.57
    }
    // The paint follows both sides of the steering column.
    const stem=group(o,0,.8,-.52)
    stem.rotation.x=.12
    box(stem,mint,0,0,0,.094,.92,.128)
    for(const side of [-1,1]){
      const logo=sign(stem,'TÕUKS',side*.048,.105,0,.36,.124,'#00aa71')
      logo.rotation.set(0,side*Math.PI/2,-Math.PI/2)
      box(stem,ink,side*.048,.47,0,.012,.056,.127)
      box(o,mint,side*.113,.161,0,.024,.071,.95)
      cyl(o,ink,side*.267,1.4,-.448,.095,.203,.095).rotation.z=1.57
    }
    for(const z of [-.61,.61])for(let i=-2;i<=2;i++){
      const a=i*.46
      box(o,ink,0,.15+.18*Math.cos(a),z+.18*Math.sin(a),.143,.031,.088).rotation.x=a
    }
    box(o,0xff3434,0,.296,.716,.11,.047,.03)
  }else if(type==='Moto'){
    if(models.has('Moto'))return bake(o,'Moto')
    const alloy=0xb6c7d4,red=0xf44422
    for(const z of [-.77,.77]){
      const hub=wheel(o,0,.323,z,.33,Math.PI/3)
      for(const d of [-1,1]){
        for(let i=0;i<3;i++)box(hub,alloy,d*.128,0,0,.018,.405,.037).rotation.x=i*Math.PI/3
        cyl(hub,ink,d*.148,0,0,.105,.047,.105).rotation.z=1.57
      }
      cyl(hub,ink,0,0,0,.661,.226,.661).rotation.z=1.57
      cyl(hub,white,0,0,0,.436,.234,.436).rotation.z=1.57
      cyl(hub,ink,0,0,0,.31,.248,.31).rotation.z=1.57
    }
    for(const d of [-1,1]){
      cyl(o,alloy,d*.237,.445,.024,.241,.077,.241).rotation.z=1.57
      for(let i=0;i<3;i++)box(o,0x697b90,d*.243,.579+i*.045,-.166,.053,.019,.283)
      box(o,red,d*.242,.611,.338,.046,.082,.603).rotation.x=.36
      cyl(o,ink,d*.313,1.228,-.56,.025,.261,.025).rotation.z=-d*.59
      box(o,ink,d*.393,1.34,-.46,.184,.111,.061)
      box(o,alloy,d*.393,1.34,-.425,.148,.08,.017)
      cyl(o,ink,d*.375,1.119,-.56,.09,.18,.09).rotation.z=1.57
      box(o,ink,d*.31,1.34,-.51,.03,.04,.13);box(o,yellow,d*.21,.976,-.674,.08,.08,.083)
    }
    for(let i=-2;i<=2;i++){
      const a=i*.34
      box(o,red,0,.323+.365*Math.cos(a),-.77+.365*Math.sin(a),.261,.045,.139).rotation.x=a
    }
    cyl(o,ink,0,1.012,-.69,.383,.226,.383).rotation.x=1.57
    cyl(o,alloy,.239,.39,.59,.151,.684,.151).rotation.x=1.33
    cyl(o,ink,.239,.476,.931,.097,.046,.097).rotation.x=1.33
    for(const z of [-.77,.77]){
      for(const d of [-1,1])cyl(o,0x596378,d*.139,.566,z*.787,.083,.592,.083).rotation.x=-Math.sign(z)*.595
    }
    form(o,ink,[[.223,.351,.638],[.62,.49,1.126],[.765,.429,1.181]],-8)
    orb(o,0xf44422,0,.821,-.28,.573,.455,.78)
    box(o,ink,0,.78,.26,.465,.126,.759)
    box(o,0xf44422,0,.763,.672,.42,.18,.35).rotation.x=-.16
    box(o,ink,0,1.117,-.56,.908,.067,.068)
    cyl(o,white,0,1.012,-.713,.315,.21,.315).rotation.x=1.57
    box(o,0xff283a,0,.831,.84,.285,.085,.062)
    return baked(o,'Moto',kind)
  }else if(type==='Van'){
    // B1820: made in Blender, in its paint; the gold one is the courier's. The hand-built one below stands in.
    if(blender.Van){
      const paint=raw?color:vanPaint(color),key='Van'+paint
      if(raw||!models.has(key))blenderVan(o,paint,paint===vanGold?'courier':'')
      return baked(o,key,kind,paint)
    }
    if(!raw&&models.has('Van'))return bake(o,'Van')
    const gold=vanGold
    form(o,gold,[[.247,1.96,4.73],[.86,2.01,4.79],[1.064,1.98,4.48]],-8)
    form(o,0x264f71,[[1.05,1.97,1.77,-1.32],[1.903,1.853,1.155,-1.043]],-8)
    form(o,white,[[1.882,1.92,1.264,-1.053],[2.12,1.83,1.055,-.93]],-8)
    form(o,white,[[.89,2.022,3.063,.837],[2.22,2.022,3.063,.837],[2.371,1.86,2.94,.83]],-8)
    box(o,ink,0,.37,0,1.92,.166,4.91)
    box(o,ink,0,.743,-2.397,1.02,.37,.056)
    for(const y of [.65,.751,.852])box(o,0x8798a6,0,y,-2.433,.93,.032,.018)
    box(o,white,0,.403,-2.466,.485,.116,.036)
    box(o,ink,0,1.597,2.371,.033,1.44,.027)
    for(const d of [-1,1]){
      box(o,ink,d*.727,.778,-2.378,.394,.233,.068)
      box(o,white,d*.727,.797,-2.407,.33,.14,.046)
      box(o,0xf44137,d*.834,.893,2.378,.146,.595,.071)
      box(o,0x344964,d*.461,1.753,2.377,.811,.726,.032)
      box(o,ink,d*1.037,1.307,-1.692,.255,.063,.078)
      box(o,ink,d*1.149,1.426,-1.68,.125,.297,.161)
      box(o,0xaccfe8,d*.947,1.705,-1.086,.032,.059,.771)
      box(o,ink,d*1.011,.913,-.839,.033,.059,.223)
      box(o,ink,d*1.007,.519,.03,.028,.091,2.03)
      box(o,gold,d*1.012,1.033,.846,.017,.23,2.63)
      // Parcel emblem and speed lines on both sliding doors.
      box(o,gold,d*1.023,1.685,.51,.027,.692,.692).rotation.x=.785
      box(o,white,d*1.045,1.675,.51,.023,.421,.45)
      box(o,ink,d*1.06,1.801,.51,.018,.184,.087)
      for(let i=0;i<3;i++)box(o,gold,d*1.02,1.57+i*.12,1.44,.022,.054,.91-i*.16)
    }
    wheels(o,.958,1.52,.76,3);wipers(o,[1.05,1.97,1.77,-1.32],[1.903,1.853,1.155,-1.043])
    return baked(o,'Van',kind)
  }else if(bodies[type]){
    // B2127: a body whose file is not in (sport-model.js) stands in under a name of its own, and gets the real one when that comes.
    const there=need(type)||raw,key=type+color+(there?'':'~')
    if(raw||!models.has(key))bodies[type](o,color)
    baked(o,key,kind,color)
    if(!raw){const m=o.children[0];m.geometry.userData.body=type;if(!there)onceIn(type,()=>fitting(o,m,type,color));dressed[type]?.(o)}
    return o
  }else{
    const key='car'+color
    if(!raw&&models.has(key))return bake(o,key)
    if(blender.Car)blenderBody(o,'Car',color,[[1.04,1.1,0,-1.0],[1.4,0,0,-.37]])
    else{const g=group(o);g.scale.x=.92;plainCar(g,color)} // as narrow as the one from Blender
    return baked(o,key,kind,color)
  }
  batch(o);return o
}
export function crate(g){
  const o=group(g)
  box(o,0xc97f3f,0,.55,0,1.08,1.08,1.08)
  for(const v of [-1,1]){
    for(const u of [-1,1]){
      box(o,0xffc779,v*.5,.55,u*.5,.1,1.1,.1)
      box(o,0x834c32,0,.55+u*.44,v*.54,1.1,.09,.04)
    }
    box(o,0xffc779,0,.55,v*.54,.12,1.2,.04).rotation.z=.785
    for(const y of [.11,.99])box(o,0x834c32,v*.541,y,0,.041,.09,1.1)
    for(const u of [-.25,0,.25]){
      box(o,0x9d542b,v*.541,.55,u,.008,.79,.016)
      if(v===1)box(o,0x9d542b,u,1.092,0,.017,.007,1.08)
    }
    box(o,white,v*.552,.591,0,.021,.296,.44)
    for(let i=0;i<6;i++)box(o,ink,v*.566,.59,(i-2.5)*.05,.01,.183,i%2?.033:.014)
    for(const d of [-1,1])for(const y of [.11,.99])box(o,ink,d*.499,y,v*.568,.047,.047,.018)
  }
  batch(o);return o
}
// KHB's black Škoda Octavia: a long liftback with the plate 999 FSB. It is a
// single car in the office scene, so it keeps its plate textures and is
// batched with the tile instead of baked.
export function octavia(g){
  const o=group(g),paint=0x141619,glass=0x323d61,silver=0xdce9f6
  form(o,paint,[[.22,1.83,4.69],[.4,1.97,4.75],[.78,1.98,4.6],[.93,1.86,4.3]],-8)
  form(o,glass,[[.9,1.82,3.05,.18],[1.4,1.56,1.95,.12],[1.47,1.46,1.75,.1]],-8)
  form(o,paint,[[1.38,1.56,1.95,.12],[1.49,1.45,1.6,.1]],-8)
  form(o,paint,[[1.46,1.42,.3,1.1],[1.22,1.76,.5,1.62],[1,1.86,.4,2.12]],-8)
  form(o,glass,[[1.44,1.36,.28,1.12],[1.26,1.66,.42,1.58]],-8)
  box(o,ink,0,.62,-2.34,.8,.28,.05)
  for(let i=-1;i<=1;i++)box(o,silver,i*.26,.62,-2.36,.05,.26,.02)
  box(o,silver,0,.76,-2.35,1.74,.03,.02)
  for(const d of [-1,1]){
    box(o,ink,d*.975,.31,0,.065,.114,2.6)
    box(o,paint,d*.94,.96,-.75,.243,.133,.178)
    box(o,white,d*.63,.7,-2.33,.5,.15,.06)
    box(o,0xc4202a,d*.64,.8,2.33,.52,.17,.06)
    for(const q of [-1,1]){
      cyl(o,ink,d*.93,.363,q*1.42,.733,.258,.733).rotation.z=1.57
      cyl(o,silver,d*.93,.363,q*1.42,.49,.272,.49).rotation.z=1.57
      cyl(o,0x444253,d*.93,.363,q*1.42,.42,.282,.42).rotation.z=1.57
      for(let i=0;i<5;i++)box(o,silver,d*1.08,.363,q*1.42,.024,.43,.04).rotation.x=i*Math.PI/5
    }
  }
  sign(o,'999 FSB',0,.52,2.36,.52,.12,'#ffffff','#111111')
  sign(o,'999 FSB',0,.52,-2.36,.52,.12,'#ffffff','#111111').rotation.y=Math.PI
  sign(o,'ŠKODA',0,1.02,2.33,.3,.08,'#141619','#dce9f6')
  batch(o);return o
}
