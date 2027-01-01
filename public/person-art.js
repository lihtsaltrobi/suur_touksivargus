// B988: the character model: people, their clothes, hair and gear, and the walking pose.
import {dyes,hats,GOLDCAP,shapeOfGear,jewelFor,kits,brawn,fitOf,shades,frameOf,baseScale,shapeAt,limbsOf} from './appearance.js'
import {closed} from './eyes-rules.js'
import {pose as breathing,calm} from './breath-rules.js'
import {weld,wearing,samples,Limbs} from './weld.js'
import {faceOn,eyesIn} from './face-art.js'
import {Strands,looseHead,looseBag,looseJacket} from './loose-art.js'
import {still as unmoved,lift,freeOf} from './loose-rules.js'
import {ears as earColors,earInside,socks as sockColors} from './devs-rules.js'
import {carmine} from './valka-rules.js'
import {blue as finnBlue} from './parnu-rules.js'
import {T,ink,yellow,white,colors,group,box,orb,cyl,spire,form,bake,baking,wearing as worn,models,painted} from './prims-art.js'
import {join as merge,lidPaint} from './weld.js'
import {late,finish} from './build-steps.js'
import {still} from './still.js'
import {Shoulders} from './shoulders.js'
import {hinge,hipHeight} from './hinge.js'
import {carry} from './company-art.js' // B2313
import {folkFor,hang,headOf,gaze,earsAt,chain,faces} from './person-model.js'
const outline=new T.MeshBasicMaterial({color:0x1e2332,side:T.BackSide,transparent:true,opacity:.66})
// B1710: the figures and street walkers built here, for unseen.js: one out of the picture is drawn, and its matrices
// made, without its limbs. Weak, so a figure thrown away is not kept for it. Players and acts (person() with an
// outline) are not among them.
export const people=new Set()
export const loosely=new Set() // B1289: those with something loose on them, as weakly
export const figureSamples=()=>samples(outline) // B1739
// B1385: anybody who is neither a player nor a walker: officers, sellers, passengers. person() alone stays in some
// sixty pieces, each an order of its own to the graphics card, twice with its shadow. Here it is one (B1739).
export const figure=(g,look,profile,ankles)=>finish(figureSteps(g,look,profile,ankles))
// B1982: a new look takes some milliseconds: whoever can wait makes it in steps (build-steps.js) in a group that is not in the
// scene, or not shown, and hangs it up once it is done.
export function* figureSteps(g,look,profile,ankles){const o=yield* personSteps(g,look,profile,ankles,faceOf(look,profile));if(late())yield;o.userData.join();people.add(new WeakRef(o));return o}
export const pedestrian=(g,look,profile,single,ankles)=>finish(walkerSteps(g,look,profile,single,ankles))
export function* walkerSteps(g,look,profile={},single=true,ankles=false){
  // Merge each rigid body part separately. Keep the joints for walking and falls.
  // B1982: six walkers of seven look like one already made: their shape is there, so only their joints are, without the pieces.
  const key='walker'+look+JSON.stringify(profile)+(ankles?'ankles':''),shaped=single&&models.has(key)
  const actor=yield* personSteps(g,look,profile,ankles,faceOf(look,profile),shaped)
  if(late())yield
  if(shaped&&!models.has(key)){actor.removeFromParent();return yield* walkerSteps(g,look,profile,single,ankles)} // its last wearer has gone meanwhile
  people.add(new WeakRef(actor))
  if(profile.with&&!shaped)carry(profile.with,actor.userData.joints,{box,cyl,orb,form})
  const {body,arms,forearms,legs,shins,flaps,head,feet=[]}=actor.userData.joints,{eyes,face}=actor.userData,own=head?[head]:[]
  eyes.lids.removeFromParent();body.remove(...arms,...flaps,...own);eyes.look=eyes.pupils=eyes.folk=actor.userData.sewn=null // the pupils are baked into the head
  legs.forEach((leg,i)=>leg.remove(shins[i]))
  arms.forEach((arm,i)=>arm.remove(forearms[i]))
  feet.forEach((foot,i)=>shins[i].remove(foot))
  const parts=[body,...own,...arms,...legs,...shins,...forearms,...flaps,...feet,...actor.children.filter(q=>q.userData.cloth)]
  if(single){
    // B1293: the marks of the face, whose joints are the head's while it is calm.
    // B1290: and of what hangs loose, whose joints are at rest those of the limb it hangs on.
    if(face)eyesIn(face)
    const extras=[face,actor.userData.loose?.strands,actor.userData.shoulders].filter(e=>e?.marks.length),bones=[...parts,...extras.flatMap(e=>e.limbs)],first=parts.length
    parts.push(...extras.flatMap(e=>e.marks))
    // B1351: one draw for a street walker. Keep the existing joint hierarchy
    // and blinking eyelids. Only the geometry is shared between walkers.
    const geo=yield* worn(key,()=>baking(parts))
    for(const part of parts)part.clear()
    const mesh=still(new T.SkinnedMesh(geo,painted))
    const joints=new Limbs(bones);wearing(joints,first,extras)
    mesh.bind(joints,unmovedBy);mesh.bindMatrix=unmovedBy // B1982: one for all, nobody writes in it; and one ball
    mesh.castShadow=mesh.receiveShadow=mesh.userData.walker=true
    // A conservative bound about the hips covers every stride and a fall.
    mesh.boundingSphere=around
    if(actor.userData.shoulders)actor.userData.shoulders.wide=null // only for the corners, which are in their places
    actor.add(mesh)
  }else parts.forEach((part,i)=>still(bake(part,key+'-'+i).children[0]))
  body.add(...arms,...flaps,...own);(head||body).add(eyes.lids)
  legs.forEach((leg,i)=>leg.add(shins[i]))
  arms.forEach((arm,i)=>arm.add(forearms[i]))
  feet.forEach((foot,i)=>shins[i].add(foot))
  return actor
}
const unmovedBy=new T.Matrix4(),around=new T.Sphere(new T.Vector3(0,hipHeight,0),2.4)
export {hinge,hipHeight}
const dark=c=>new T.Color(c).multiplyScalar(.72).getHex()
// B1292, B1710: the lids of skin with their lashes, shown during a blink: one mesh (four pieces in a group before), the
// same paint as the welded limbs. Made once for each skin and hair.
const lidShapes=new Map()
function eyelids(body,skin,hair,folk){
  const key=skin+','+(folk?folk.wear.head:hair)
  if(!lidShapes.has(key)){
    const g=new T.Group()
    if(folk)hang(g,folk,'lids',{skin},0,folk.head)
    else for(const d of [-1,1]){
      orb(g,skin,d*.072,1.733,-.168,.066,.068,.032)
      box(g,hair,d*.072,1.712,-.1835,.044,.007,.004)
    }
    lidShapes.set(key,merge(g.children.map(m=>{m.updateMatrix();return {m,matrix:m.matrix}})))
  }
  const lids=still(new T.Mesh(lidShapes.get(key),lidPaint))
  lids.castShadow=lids.receiveShadow=true;lids.visible=false
  body.add(lids);return lids
}
// B1495: a shape laid along the foot instead of standing up. Each ring gives how far ahead of the ankle it is
// (the toes point to -z), its width, its height and the height of its middle, so a sole can slope.
function along(shin,color,rings,n=8){
  const m=form(shin,color,rings,n);m.rotation.x=-Math.PI/2;return m
}
// The ankle joins the calf (whose last ring is at -.365) to a bare foot.
const ankle=(shin,skin,low)=>form(shin,skin,[[low,.115,.13],[-.36,.143,.155]])
// B1495: a pump. The heel stands raised on a heel block behind the ankle and the sole slopes down to the ball of
// the foot, where the toes lie flat. The instep shows. The ground is at -.49, the heel of the sole at -.40.
function heels(shin,shoe,skin){
  ankle(shin,skin,-.43)
  along(shin,skin,[[-.1,.08,.05,-.355],[-.075,.115,.11,-.36],[0,.125,.13,-.375],[.07,.13,.085,-.425],[.13,.14,.05,-.445],[.21,.12,.035,-.455]])
  along(shin,dark(shoe),[[-.125,.085,.022,-.389],[-.1,.105,.022,-.402],[-.04,.115,.022,-.433],[.03,.15,.022,-.469],[.06,.165,.022,-.479],
    [.17,.16,.022,-.479],[.235,.11,.022,-.479],[.26,.05,.022,-.479]],-8)
  // The heel cup and the toe cap, low at the sides.
  along(shin,shoe,[[-.132,.07,.04,-.362],[-.105,.11,.06,-.37],[-.05,.13,.055,-.397],[-.02,.13,.045,-.415]])
  along(shin,shoe,[[0,.135,.031,-.43],[.06,.165,.06,-.44],[.15,.165,.055,-.4425],[.22,.13,.045,-.4475],[.258,.06,.03,-.455]])
  form(shin,dark(shoe),[[-.49,.032,.032,.095],[-.455,.036,.036,.093],[-.405,.06,.055,.09]])
}
// B1495: a bare foot of its own size on a sole of the foot's outline, with straps over the toes, over the instep
// and round the heel.
function sandals(shin,shoe,skin){
  ankle(shin,skin,-.44)
  along(shin,skin,[[-.115,.075,.045,-.4425],[-.1,.09,.075,-.428],[-.06,.105,.11,-.41],[0,.11,.13,-.4],[.06,.115,.085,-.4225],
    [.13,.13,.05,-.44],[.19,.13,.035,-.4475],[.225,.1,.028,-.451],[.24,.06,.02,-.455]])
  along(shin,shoe,[[-.128,.08,.025,-.4775],[-.105,.1,.025,-.4775],[-.04,.105,.025,-.4775],[.03,.115,.025,-.4775],
    [.12,.148,.025,-.4775],[.2,.145,.025,-.4775],[.24,.115,.025,-.4775],[.26,.055,.025,-.4775]],-8)
  along(shin,shoe,[[.135,.145,.06,-.44],[.165,.145,.054,-.442]])
  along(shin,shoe,[[.025,.128,.13,-.405],[.055,.13,.105,-.418]])
  form(shin,shoe,[[-.435,.14,.23,.02],[-.41,.14,.23,.02]])
}
// The skirt pivots at the hips, independently of the torso. Read both legs
// after any walking, seating, jump or fall pose, including on baked walkers.
function dressSkirt(actor,[left,right],shins,color){
  const skirt=group(actor),delta=new T.Vector3(),inv=new T.Quaternion()
  skirt.name='dress-skirt'
  still(form(skirt,color,[[-.405,.865,.689],[-.31,.766,.585],[-.15,.647,.447],[-.047,.58,.356]],12))
  still(form(skirt,white,[[-.399,.871,.701],[-.372,.852,.682]],12))
  skirt.updateMatrix=function(){
    this.position.lerpVectors(left.position,right.position,.5)
    this.quaternion.slerpQuaternions(left.quaternion,right.quaternion,.5)
    // Flare in the direction of the stride. The legs share a 41.5 cm thigh.
    inv.copy(this.quaternion).invert()
    delta.set(0,-.415,0).applyQuaternion(left.quaternion).applyQuaternion(inv)
    // Pull the hem above a bent knee instead of passing through the calf.
    const tuck=Math.min(1,Math.max(Math.abs(shins[0].rotation.x),Math.abs(shins[1].rotation.x)))
    this.scale.set(1+Math.abs(delta.x)*2.5,1-.225*tuck,1+Math.abs(delta.z)*2.6)
    T.Group.prototype.updateMatrix.call(this)
  }
}
// B1823: the skirts of the new figure and its long coat below the belt. The waist stays with the body; of the cloth below it
// the front goes with the leg that is ahead and the back with the one behind, so both legs are always inside. A long
// skirt's hem follows the feet in the same way. All of these limbs share the body's space at rest, so that one surface
// can hang on several of them (weld.js, userData.hold).
// For each: where the cloth leaves the body, where the hem begins, its half width and how far below the hips that is.
const drapes={3:{waist:.90,wide:.27,deep:.20},4:{waist:.90,hem:.42,wide:.285,deep:.415},8:{waist:.90,wide:.30,deep:.41},9:{waist:.90,wide:.28,deep:.45}}
const shift=new T.Matrix4(),hip=new T.Vector3(),tilt=new T.Quaternion(),size=new T.Vector3(),pitches=[0,0],feetAt=[0,0],across=new T.Vector3(1,0,0),sway=new T.Quaternion(),swayed=new T.Euler(0,0,0,'ZYX'),below=new T.Vector3()
// own: for one leg only (half a coat), else for both.
// together: half a coat over a long skirt opens no further than the skirt does.
// B1289: spring: the cloth's own swing (loose-rules.js), about the hips and only away from the legs; all noughts for anybody
// but the nearest.
function drape(actor,body,legs,shins,kind,own,spring,together=own==null){
  const {waist,hem,wide,deep}=drapes[kind]
  const limb=(front,low)=>{
    const g=group(actor),most=front?Math.max:Math.min;g.name='drape';g.userData.cloth=true
    g.updateMatrix=function(){
      let out=0
      legs.forEach((leg,i)=>{
        down.set(0,-1,0).applyQuaternion(leg.quaternion);pitches[i]=Math.atan2(-down.z,-down.y)
        if(own==null||own===i)out=Math.max(out,Math.abs(leg.position.x+down.x*deep))
        if(low){const p=pitches[i];feetAt[i]=.415*Math.sin(p)+.42*Math.sin(p+shins[i].rotation.x)}
      })
      const seat=smooth((Math.min(...pitches)-.7)/.6),p=together?most(...pitches):pitches[own]
      const pitch=together||(p>0)===front?p:p*(.35+.65*smooth((Math.abs(p)-.7)/.6))
      const free=spring.p||spring.r||spring.t?freeOf(pitches[0],pitches[1]):0,swung=free?lift(spring,front,free):0
      if(free)out+=Math.abs(spring.r)*free*deep
      const fold=front?0:smooth((-Math.min(shins[own??0].rotation.x,shins[own??1].rotation.x)-.8)/1.2)
      hip.lerpVectors(legs[0].position,legs[1].position,.5)
      size.set(Math.max(1,(out+.105)/wide),low?1:1-.12*seat-(hem?0:.3*fold),1-.08*seat)
      if(low){
        below.set(0,-.415*Math.cos(pitch+swung),-.415*Math.sin(pitch+swung))
        tilt.setFromAxisAngle(across,Math.asin(Math.max(-1,Math.min(1,(most(...feetAt)-.415*Math.sin(pitch))/.42)))+.6*swung)
        shift.makeTranslation(0,.415-hipHeight,0)
      }else{tilt.setFromAxisAngle(across,pitch+swung);shift.makeTranslation(0,-hipHeight,0)}
      if(free){sway.setFromEuler(swayed.set(0,spring.t*free,spring.r*free));tilt.premultiply(sway);if(low)below.applyQuaternion(sway)}
      if(low)hip.add(below)
      this.matrix.compose(hip,tilt,size).multiply(shift);this.matrixWorldNeedsUpdate=true
    }
    return g
  }
  const upper=[limb(true),limb(false)],lower=hem&&[limb(true,true),limb(false,true)]
  return {at:upper[0],hold:({y,z})=>y>=waist?body:(hem&&y<hem?lower:upper)[z<0?0:1]}
}
// B1507: the long coat below the waist is two halves, one over each leg, hinged at the hips inside the body. Each
// swings part of the way with its own thigh (all the way once the thigh comes up to sitting) and grows deeper as the
// leg moves inside it, so the coat parts in front and behind over a stride instead of the legs going through it.
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t),turn=new T.Quaternion(),down=new T.Vector3()
function coatFlaps(body,legs,shins,color,[y0,w0,d0]){
  return legs.map((leg,i)=>{
    const side=i?1:-1,flap=group(body,0,hipHeight,0)
    form(flap,color,[[-.55,.72,.56],[-.31,.72,.54],[-.18,.69,.5],[y0-hipHeight,w0,d0],[.04,w0*.9,d0*.9]],6,side)
    flap.updateMatrix=function(){
      // Where the thigh points, in the body: forward (pitch) and out to its own side (spread).
      down.set(0,-1,0).applyQuaternion(turn.copy(body.quaternion).invert().multiply(leg.quaternion))
      const pitch=Math.atan2(-down.z,-down.y),spread=Math.max(0,Math.asin(Math.min(1,side*down.x))-.07)
      const seat=smooth((Math.abs(pitch)-.6)/.8),swing=pitch*(.7+.3*seat),kick=smooth((-shins[i].rotation.x-.7)/.6)*(1-seat)
      this.rotation.set(swing,0,side*.8*spread)
      // Room for the thigh where it swings further than the coat; the hem rises over a calf folded back. Over the
      // lap the coat is narrower and flatter, so it stays off the seat, and ends at the knee.
      this.scale.set(1-.12*seat,1-.15*kick-.2*seat,(1+Math.abs(pitch-swing)*1.4)*(1-.4*seat))
      T.Group.prototype.updateMatrix.call(this)
    }
    return flap
  })
}
// B1765: ankles: the shoes hang on joints of their own (joints.feet), for one who rides a kick scooter; on foot the shoe is
// one with the shin.
const ankleAt=.4
// The shaft of a boot goes up inside the trousers.
const shaft={key:'shaft',fn(v){const k=1-.34*Math.min(1,Math.max(0,(v.y+.385)/.035));v.x*=k;v.z=.02+(v.z-.02)*k}}
// How the build of a body widens what is worn on its trunk; undefined for the build the pieces are made in.
function wideOf(bulk,{girth,shape}){
  if(bulk===1&&girth===1&&!shape)return
  return {key:[bulk,girth,shape].join(),fn(v){
    const keep=Math.min(1,Math.max(0,(v.y-1.40)/.06))*Math.min(1,Math.max(0,(.2-Math.hypot(v.x,v.z))/.08)),[a,b]=shapeAt(shape,v.y),up=Math.min(1,Math.max(0,(v.y-1.05)/.2))
    v.x*=1+((1+(bulk-1)*up)*girth*a-1)*(1-keep);v.z*=1+((1+(bulk-1)*.7*up)*girth**1.1*b-1)*(1-keep)
  }}
}
// Which face somebody of the street has (B1823): always the same for the same looks. The players have the common one.
export function faceOf(look,profile={}){
  if(profile.face!=null)return profile.face // B2313: the young have the common one, without a beard
  const {model,skin,hair,hairColor}=profile,n=faces[model===1?1:0]
  let h=17;for(const v of [look,skin,hair,hairColor,...fitOf(profile)])h=(h*31+(v??0)+7)%9973
  return h%n
}
// B2426: the colours one knows a figure by from afar.
export function coloursOf(look=0,profile={}){
  const kit=kits[profile.kit]?.[1]!=null?kits[profile.kit]:null,coat=kit?kit[1]:profile.coat??colors[look%colors.length]
  return {coat:kit?coat:shades[fitOf(profile)[1]]?.[1]??coat,hair:(dyes[profile.hairColor??profile.skin??look]??dyes[0])[1],skin:skinTones[profile.skin??look%4],woman:profile.model===1}
}
const skinTones=[0xffad73,0x9c5e40,0xffc28d,0xc58254]
export const person=(g,look,profile,ankles,face)=>finish(personSteps(g,look,profile,ankles,face))
// shaped: only the joints and what hangs on them, for a figure whose baked shape is there (walkerSteps).
export function* personSteps(g,look=0,profile={},ankles=false,face=0,shaped=false){
  const woman=profile.model===1,style=profile.hair??0,gear=profile.mask===1?0:shapeOfGear(profile.gear??look)
  // B863: gym clothes replace the outfit, and workouts fill out the arms and chest.
  const kit=kits[profile.kit]?.[1]!=null?kits[profile.kit]:null,tank=!!kit?.[3],bulk=brawn(profile.gym)
  const bagType=profile.bag??0,jewel=profile.jewel??jewelFor(profile.model),hat=hats.includes(gear)
  // People stand about 1.8 m tall, in scale with the real building heights and 4.4 m cars.
  const o=group(g),coat=kit?kit[1]:profile.coat??colors[look%colors.length],skin=skinTones[profile.skin??(look%4)]
  // B1074: the height a player chose scales the figure whole; a woman's default is shorter than a man's.
  const frame=frameOf(profile),[sx,sy,sz]=baseScale[woman?1:0]
  o.scale.set(sx*frame.h,sy*frame.h,sz*frame.h)
  const hair=dyes[profile.hairColor??profile.skin??look]?.[1]??dyes[0][1],trim=0x282639
  // B857: top, bottom and shoes are separate slots (see appearance.js); gym clothes are a tee or tank with leggings.
  // Colour 0 is the jacket colour, so players still tell each other apart.
  const [top,tc,bottom,bc,feet,sc]=kit?[tank?3:1,0,1,0,0,6]:fitOf(profile)
  const paint=i=>shades[i]?.[1]??coat
  const topColor=paint(tc),low=kit?kit[2]:paint(bc),shoe=paint(sc)
  const hoodie=top===0,dress=top===8,suit=top===10,skirt=bottom>2,shorts=bottom===2,trousers=bottom<2||suit
  const thigh=suit?topColor:skirt?skin:low,calf=suit?topColor:skirt||shorts?skin:low
  // B1823: the figure made in Blender, for the clothes and the hair it covers: then the pieces below are its own.
  const folk=folkFor({woman,style,gear,top,bottom,feet,scarf:profile.scarf,face}),wool=profile.scarf===2?finnBlue:carmine
  if(folk)folk.shaped=shaped
  const tones={skin,hair,coat:topColor,low,shoe,hat:gear===5?0xa13d3f:gear===6?0xe2aa57:profile.gear===GOLDCAP?0xf0b54a:coat,band:coat,scarf:wool,scarfw:white,stripe:[yellow,0xf2c14e].includes(topColor)?0x333556:0xffcb32,sock:sockColors[profile.socks]?.[0],
    // Under a skirt the top of a leg, under a long one all of it to below the knee, is as the skirt.
    under:dress||top===9?topColor:low,upper:bottom===4&&!dress?low:skin}
  const legs=[],arms=[],forearms=[],shins=[],flaps=[],shoes=[],body=group(o),sleeves=[]
  const strands=new Strands(),loose={cloth:null,strands} // B1289: the springs of what hangs on this figure (loose.js), those it has
  for(const d of [-1,1]){
    if(late())yield
    const leg=group(o,d*.116,.91,0),side=d<0?0:1;legs.push(leg)
    if(folk)hang(leg,folk,'thigh',tones,side)
    else if(dress)form(leg,topColor,[[-.42,.181,.18],[-.24,.218,.204],[-.04,.214,.22]])
    else form(leg,thigh,[[-.43,.2,.19],[-.35,.245,.224,-.015],[-.15,.274,.285],[-.018,.205,.226]])
    if(!folk&&!dress&&top!==9&&(bottom===0||suit)){ // B1507: no trouser pockets under the long coat, their corners stood out of it
      const pocket=box(leg,suit?trim:0x474158,d*.115,-.24,.006,.062,.187,.18)
      pocket.rotation.z=d*.075
      box(leg,suit?topColor:trim,d*.124,-.18,.006,.063,.05,.19)
    }
    const shin=group(leg,0,-.415,0);shins.push(shin)
    if(folk)hang(shin,folk,'shin',tones,side)
    else form(shin,calf,[[-.365,.143,.155],[-.31,.214,.21,.012],[-.24,.194,.214],[-.1,.234,.237,.018],[.042,.193,.18]])
    // B1410: knee socks over a bare calf, a little wider than it, with two stripes at the top.
    const sock=sockColors[profile.socks]
    if(sock&&folk){if(folk.wear.shin==='shin3'&&!dress)hang(shin,folk,'sock',{...tones,stripe:sock[1]},side)}
    else if(sock&&calf===skin&&!dress){
      form(shin,sock[0],[[-.37,.155,.167],[-.31,.226,.222,.012],[-.24,.206,.226],[-.1,.246,.249,.018],[-.05,.24,.236,.018]])
      for(const y of [-.075,-.125])cyl(shin,sock[1],0,y,.017,.252,.026,.254)
    }
    if(!folk&&trousers&&feet!==2)cyl(shin,suit?topColor:trim,0,-.342,0,.171,.075,.174)
    // Shoes: 0 trainers, 1 shoes, 2 boots, 3 heels, 4 sandals (a bare foot on a sole, with straps).
    const foot=ankles?group(shin,0,-ankleAt,0):shin
    if(ankles)shoes.push(foot)
    if(folk)hang(foot,folk,'shoe',tones,side,feet===2&&trousers&&!dress?shaft:undefined)
    else if(feet===3)heels(foot,shoe,skin)
    else if(feet===4)sandals(foot,shoe,skin)
    else{
      form(foot,shoe,[[-.46,.204,.36,-.055],[-.408,.21,.362,-.06],[-.383,.185,.27,-.036],[-.333,.16,.185]])
      form(foot,feet?shoe:white,[[-.49,.201,.36,-.058],[-.451,.217,.38,-.058]])
      if(!feet)box(foot,white,d*.092,-.414,-.043,.014,.028,.143).rotation.x=.26
      else if(feet===2)cyl(shin,shoe,0,-.29,0,.205,.26,.21)
    }
    // B1823's shoe has its sole 11 mm lower than the hand-built ones: up to the same height, so that it is not in the deck.
    if(ankles)for(const m of foot.children)m.position.y+=ankleAt+(folk?.0113:0)
    // B854: the elbow sits halfway down the arm so a guard can bring the fists up to the face.
    const arm=group(body,d*.268*(1+(bulk-1)*.5),1.455,0);arms.push(arm)
    const fore=group(arm,0,-.31,0);forearms.push(fore)
    // The tee, the top and the dress have short sleeves, the tank none.
    if(folk){
      sleeves.push(hang(arm,folk,'arm',tones,side))
      for(const name of ['fore','hand'])hang(fore,folk,name,tones,side)
    }else if(top===1||top===2||top===3||dress){
      form(arm,skin,[[-.33,.16,.17,.02],[-.25,.17,.17,.03]])
      form(fore,skin,[[-.255,.13,.14,-.045],[-.212,.17,.18,-.025],[-.08,.15,.17,.012],[.03,.16,.17,.02]])
      form(arm,top===3?skin:topColor,[[-.3,.225,.21,.044],[-.16,.192,.192],[.002,.214,.203],[.072,.125,.146]])
      orb(fore,skin,0,0,.02,.15,.15,.16)
    }else{
      form(arm,topColor,[[-.33,.222,.21,.04],[-.16,.192,.192],[.002,.214,.203],[.072,.125,.146]])
      form(fore,topColor,[[-.255,.13,.14,-.045],[-.212,.205,.211,-.025],[-.08,.175,.21,.012],[.03,.215,.21,.04]])
      orb(fore,topColor,0,0,.035,.205,.2,.2)
      cyl(fore,top===4?white:top===5?topColor:trim,0,-.255,-.046,.129,.054,.143)
    }
    if(!folk){
      orb(fore,skin,0,-.342,-.065,.125,.196,.137)
      orb(fore,skin,-d*.04,-.328,-.119,.062,.105,.067)
    }
    // Thicker about the bone only (x and z), so the arm keeps its length and its joints.
    if(bulk>1)for(const m of [...arm.children,...fore.children])if(m.isMesh){m.scale.x*=bulk;m.scale.z*=bulk}
    if(!folk)orb(body,skin,d*.156,1.733,0,.07,.111,.084)
  }
  if(late())yield
  const torso=(woman?[[.81,.61,.397],[.895,.634,.41],[1.025,.573,.39],[1.16,.5,.36],[1.36,.573,.385],[1.455,.599,.36],[1.55,.416,.31]]:[[.821,.574,.367],[.9,.567,.372],[.945,.61,.41],[1.025,.552,.349],[1.265,.54,.36],[1.445,.641,.386],[1.55,.429,.31]])
    .map(([y,w,d])=>y>1.2?[y,w*bulk,d*(1+(bulk-1)*.7)]:[y,w,d])
    // B1074, B1078: the weight widens the torso (deeper than wide, as a belly does), the shape moves it.
    .map(([y,w,d])=>{const [a,b]=shapeAt(frame.shape,y);return [y,w*frame.girth*a,d*frame.girth**1.1*b]})
  if(folk){
    // The muscles, the weight and the shape widen the clothes as they do the torso above; the neck and what lies round it stay.
    const wide=chain(folk.body,wideOf(bulk,frame));const trunk=hang(body,folk,'torso',tones,0,wide)
    // B1962: the arms begin inside it, whatever it is widened to.
    const shoulders=o.userData.shoulders=new Shoulders(body,arms,wide)
    sleeves.forEach((list,side)=>{for(const m of list)shoulders.put(m,side)})
    if(top===5)looseJacket(strands,body,trunk)
    if(folk.wear.waist)hang(body,folk,'waist',tones,0,wide)
    // Cloth over the legs is never narrower than the legs, which keep their width on a thin body.
    const over=wide&&{key:'over'+wide.key,fn(v){const {x,z}=v;wide.fn(v);if(v.y<.9){v.x=Math.max(Math.abs(x),Math.abs(v.x))*Math.sign(x);v.z=Math.max(Math.abs(z),Math.abs(v.z))*Math.sign(z)}}}
    if(folk.wear.flap||folk.wear.skirt)loose.cloth=unmoved()
    const cloth=(slot,kind,own,bend=over)=>{const {at,hold}=drape(o,body,legs,shins,kind,own,loose.cloth,own==null||!!folk.wear.skirt);for(const m of hang(at,folk,slot,tones,own??0,bend))m.userData.hold=hold}
    if(folk.wear.flap)for(const i of [0,1])for(const slot of i?['flap']:['flap','tail'])cloth(slot,9,i)
    if(folk.wear.skirt)cloth('skirt',dress?8:bottom,undefined,top===9?{key:'under'+(wide?.key||''),fn(v){over?.fn(v);const k=v.y<.9?.86:.92;v.x*=k;v.z*=k}}:over)
  }else if(dress){
    form(body,topColor,[[.759,.58,.382],[.826,.637,.426],...torso.slice(1)],10)
    dressSkirt(o,legs,shins,topColor)
  }else if(top===2)form(body,topColor,[[.9,.6,.4],...torso.slice(2)],10)
  else if(top===9){
    form(body,topColor,torso,10)
    flaps.push(...coatFlaps(body,legs,shins,topColor,torso[0]))
    for(const d of [-1,1]){
      const lapel=box(body,trim,d*.1,1.43,-.19,.06,.2,.02);lapel.rotation.z=-d*.5
      for(const y of [.82,1.05])orb(body,ink,d*.07,y,-.205,.035,.035,.02)
    }
    form(body,0xe7dccb,[[1.47,.16,.04,-.18],[1.56,.2,.04,-.17]])
  }else form(body,topColor,torso,10)
  // Short tops show the trousers' waistband (the cropped top needs it to close the gap).
  const [y0,w0,d0]=torso[0]
  if(folk);
  else if(!skirt&&!suit&&top>0&&top<7&&!dress)form(body,low,[[y0-.01,w0*1.03,d0*1.03],[top===2?.93:.88,w0*1.03,d0*1.03]],10)
  if(folk);
  else if(top===4)for(const d of [-1,1]){
    box(body,topColor,d*.085,1.535,-.165,.11,.05,.035).rotation.z=d*.6
    orb(body,ink,0,1.05+d*.12+.12,-.19,.025,.025,.02)
  }else if(top===5){
    box(body,white,0,1.39,-.19,.13,.24,.02)
    for(const d of [-1,1]){
      const lapel=box(body,dark(topColor),d*.09,1.4,-.195,.06,.24,.02);lapel.rotation.z=-d*.35
      orb(body,ink,0,1.02+d*.07,-.2,.03,.03,.02)
    }
  }else if(top===6){
    box(body,0xb8bec8,0,1.17,-.193,.022,.66,.02)
    cyl(body,dark(topColor),0,1.52,0,.34,.07,.32)
  }else if(top===7)form(body,white,[1.27,1.33].map(y=>[y,(woman?.56:.57)*bulk,woman?.39:.38]),10)
  // Skirts: short and pleated, or down to the ankles. The dress already covers a short one.
  if(folk);
  else if(bottom===3&&!dress){
    form(body,low,[[.62,.72,.58],[.76,.64,.5],[.96,.6,.43]],10)
    for(let i=0;i<7;i++){
      const a=i*.5-1.5,pleat=box(body,dark(low),.33*Math.sin(a),.69,-.28*Math.cos(a),.02,.15,.02)
      pleat.rotation.y=a
    }
  }else if(bottom===4&&!dress)form(body,low,[[.1,.84,.7],[.4,.76,.62],[.7,.66,.5],[.96,.6,.43]],10)
  if(folk);
  else if(dress)form(body,0x2b2433,[[.97,.643,.45],[1.032,.609,.425]],10)
  // B1497: the long coat's belt is a thin band just outside the coat at the waist. It used to be a box whose
  // corners stood out of the round coat and through the arms.
  else if(top===9)form(body,0x2b2433,[.978,1.022].map(y=>{
    const i=torso.findIndex(r=>r[0]>=y),[y0,w0,d0]=torso[i-1],[y1,w1,d1]=torso[i],k=(y-y0)/(y1-y0)
    return [y,(w0+(w1-w0)*k)*1.03,(d0+(d1-d0)*k)*1.03]
  }),10)
  else if(top>8)box(body,suit?trim:0x2b2433,0,1,0,woman?.6:.58,.06,woman?.42:.4)
  if(suit&&!folk)for(const y of [1.12,1.27,1.42])orb(body,ink,0,y,-.19,.03,.03,.02)
  if(late())yield
  // B1109: the head of the new figure is a joint of its own (head-turn-rules.js); the neck stays with the body.
  const head=folk?group(body):null,onHead=head||body
  const hung=folk&&headOf(head,body,folk,tones,{style,gear,jewel,hood:hoodie,wide:chain(folk.body,wideOf(bulk,frame))})
  if(folk&&profile.mask===1)for(const k of ['hair','high','gear']){for(const m of [hung[k]].flat())m?.removeFromParent?.();if(hung[k])hung[k]=[]} // B2122: under the knitted mask
  if(folk)looseHead(strands,{head,body,hung,style,woman})
  if(!folk){
    cyl(body,skin,0,1.58,0,.2,.19,.19)
    form(body,skin,[[1.589,.173,.205,-.038],[1.664,.308,.304,-.022],[1.806,.354,.35],[1.908,.28,.28]],10)
  }
  // B1292: whites, pupils that move and lids of skin that show during a blink.
  // B1710: the pupils keep their matrices between looks (look() below makes them again); the lids are one mesh.
  if(late())yield
  const pupils=[],lids=eyelids(onHead,skin,hair,folk)
  if(folk)for(const name of ['iris','pupil'])for(const side of [0,1])for(const m of hang(head,folk,name,tones,side)){gaze(folk,side,0,0,m);pupils.push(still(m))}
  else for(const d of [-1,1]){
    orb(body,0xfdf6ee,d*.072,1.733,-.162,.053,.056,.022)
    pupils.push(still(orb(body,ink,d*.072,1.733,-.168,.029,.044,.02)))
    box(body,hair,d*.072,1.781,-.162,.063,.014,.017).rotation.z=d*.09
    if(hoodie)cyl(body,white,d*.087,1.357,-.188,.013,.23,.013)
  }
  if(!folk){
    form(body,hair,[[1.69,.258,.224,.069],[1.81,.396,.411,.013],[1.944,.398,.401],[1.99,.186,.166]],10)
    orb(body,hair,0,1.948,.029,.374,.193,.349)
  }
  if(folk);
  else if(style===1){
    form(body,hair,[[1.54,.445,.299,.105],[1.73,.46,.346,.082],[1.922,.398,.333,.053]])
    for(const d of [-1,1])orb(body,hair,d*.175,1.743,-.039,.111,.403,.217)
  }else if(style===2){
    orb(body,coat,0,1.89,.216,.2,.17,.157)
    orb(body,hair,0,1.737,.292,.242,.455,.196).rotation.x=-.37
    orb(body,hair,0,1.525,.371,.186,.244,.157).rotation.x=-.4
  }else if(style===3){
    const bun=group(body,0,hat?1.83:1.975,hat ? .24 : .12)
    cyl(bun,coat,0,0,0,.241,.077,.221)
    orb(bun,hair,0,.104,.024,.316,.291,.328)
  }else if(style===4){
    form(body,hair,[[1.19,.41,.09,.334],[1.28,.51,.144,.303],[1.53,.48,.187,.219],[1.81,.429,.273,.096],[1.95,.35,.292,.036]],10)
    for(const d of [-1,1]){
      const strand=group(body,d*.169,0,0)
      form(strand,hair,[[1.32,.081,.048,-.218],[1.43,.115,.096,-.194],[1.64,.113,.156,-.105],[1.85,.108,.216,-.032],[1.947,.064,.125,-.018]])
    }
  }else if(style===5){
    for(let i=0;i<9;i++){
      const a=i*2.4
      orb(body,hair,.164*Math.sin(a),1.925+.04*(i%3),.15*Math.cos(a),.22,.212,.226)
      if(Math.cos(a)>-.45)orb(body,hair,.202*Math.sin(a),1.74,.19*Math.cos(a),.22,.32,.233)
    }
  }else if(style===6){
    for(const d of [-1,1]){
      for(let i=0;i<6;i++)orb(body,hair,d*(.154+i*.013),1.822-i*.081,.112+i*.037,.174-i*.01,.164,.16)
      cyl(body,coat,d*.222,1.35,.309,.118,.058,.118)
      spire(body,hair,d*.226,1.26,.322,.127,.158,.13)
    }
  }else if(style===7){
    for(const d of [-1,1]){
      orb(body,coat,d*.166,1.986,.046,.169,.16,.17)
      orb(body,hair,d*.231,2.033,.062,.27,.249,.255)
      orb(body,hair,d*.162,1.764,-.088,.065,.247,.086)
    }
  }
  // B1410: cat ears, flat cones tilted out with a pink inside, standing out of the hair; none under a hat.
  const ear=earColors[profile.ears]
  if(ear!=null&&!hat)for(const d of [-1,1]){
    spire(onHead,ear,d*.15,folk?earsAt[style]:2.085,.04,.16,.19,.15).rotation.z=-d*.3
    spire(onHead,earInside,d*.152,folk?earsAt[style]-.01:2.075,-.04,.09,.125,.02).rotation.z=-d*.3
  }
  if(woman&&!folk){
    for(const d of [-1,1])box(body,hair,d*.082,1.751,-.163,.056,.012,.014).rotation.z=d*.18
    box(body,0x9e4947,0,1.661,-.16,.062,.015,.013)
  }
  if(jewel&1&&!folk)for(const d of [-1,1]){
    orb(body,yellow,d*.177,1.696,0,.048,.067,.046)
    if(woman)orb(body,yellow,d*.18,1.63,0,.04,.05,.04)
  }
  if(jewel&2&&!folk){
    for(let i=-3;i<=3;i++)orb(body,yellow,.17*Math.sin(i*.42),1.535-.012*Math.abs(i),-.15*Math.cos(i*.42)-.02,.036,.036,.036)
    orb(body,0xd8f3ff,0,1.47,-.19,.06,.07,.04)
  }
  // B1519: a scarf in the Latvian flag's carmine and white, 2:1:2, round the neck with one end down the chest.
  // B1594: scarf 2 is a Finnish tourist's, blue and white.
  if(profile.scarf&&!folk){
    const band=wool
    cyl(body,band,0,1.555,0,.34,.04,.32)
    cyl(body,white,0,1.583,0,.33,.016,.31)
    cyl(body,band,0,1.609,0,.31,.036,.29)
    box(body,band,.07,1.43,-.2,.085,.2,.025).rotation.z=.08
    box(body,white,.071,1.43,-.214,.087,.04,.004).rotation.z=.08
  }
  for(let i=0;!folk&&!style&&i<11;i++){
    const a=2.4*i
    const lock=spire(body,hair,.144*Math.sin(a),1.931+.024*(i%4),.15*Math.cos(a),.16,.157,.15)
    lock.rotation.set(.85*Math.cos(a),.15*i,-.88*Math.sin(a))
  }
  if(folk);
  else if(gear===1){
    cyl(body,coat,0,1.926,.004,.444,.133,.443)
    orb(body,coat,0,1.998,.004,.46,.231,.46)
    orb(body,white,0,2.112,0,.129,.117,.124)
  }else if(gear===2){
    for(const side of [-1,1])orb(body,ink,.079*side,1.738,-.175,.152,.093,.041)
    box(body,ink,0,1.756,-.175,.316,.019,.016)
    if(profile.gear===undefined)orb(body,hair,0,1.95,.208,.252,.24,.247)
  }else if(gear===3){
    cyl(body,ink,0,1.922,0,.452,.167,.437)
    orb(body,tones.hat,0,1.999,0,.448,.201,.445)
    orb(body,ink,0,1.86,-.188,.387,.054,.336)
  }else if(gear===4){
    for(const side of [-1,1]){
      orb(body,0xcfe9f2,.079*side,1.738,-.172,.12,.08,.03)
      box(body,ink,.079*side,1.779,-.18,.13,.018,.016)
      box(body,ink,.079*side,1.699,-.18,.11,.014,.016)
      box(body,ink,.172*side,1.765,-.09,.012,.018,.18)
    }
    box(body,ink,0,1.745,-.182,.05,.016,.016)
  }else if(gear===5){
    const beret=orb(body,0x7a2335,.04,2.03,.01,.5,.16,.48)
    beret.rotation.z=-.2
    cyl(body,0x7a2335,0,1.95,0,.41,.06,.4)
    cyl(body,ink,-.01,2.11,.01,.03,.05,.03)
  }else if(gear===6){
    cyl(body,0xe7cf8f,0,1.93,0,.92,.025,.9)
    cyl(body,0xe7cf8f,0,2.02,0,.43,.2,.43)
    orb(body,0xe7cf8f,0,2.11,0,.43,.08,.43)
    cyl(body,coat,0,1.97,0,.445,.06,.445)
  }
  // B2122: a knitted mask over the head, a slit for the eyes.
  if(profile.mask===1&&folk){
    // The modelled head is smaller and lower: a knitted hood in two parts, open round the eyes, closed behind.
    const knit=0x23262e,seam=0x343946
    form(onHead,knit,[[1.47,.31,.30,0],[1.53,.375,.39,-.008],[1.59,.405,.425,-.008],[1.607,.398,.418,-.008]],12)
    form(onHead,knit,[[1.688,.398,.418,-.008],[1.71,.405,.43,-.006],[1.785,.4,.425,0],[1.862,.33,.35,.006],[1.915,.18,.19,.01]],12)
    form(onHead,seam,[[1.686,.406,.428,-.008],[1.7,.408,.432,-.008]],12)
    orb(onHead,knit,0,1.648,.075,.41,.2,.31)
  }else if(profile.mask===1&&!folk){
    orb(body,0x23262e,0,1.79,-.004,.43,.5,.45)
    box(body,skin,0,1.752,-.205,.27,.058,.05)
    for(const side of [-1,1])box(body,ink,.072*side,1.752,-.228,.052,.036,.016)
  }
  // Folded hood, then the bag: 0 canvas satchel, 1 handbag, 2 shoulder bag, 3 none.
  if(hoodie&&!folk){
    form(body,coat,[[1.246,.155,.095,.205],[1.386,.419,.205,.204],[1.524,.563,.291,.137],[1.584,.441,.246,.13]])
    orb(body,0x885317,0,1.567,.191,.321,.082,.141)
  }
  if(bagType===0){
    // B1823: under the hood of the new figure, which reaches further back.
    const bag=folk?group(body,-.042,1.075,.232):group(body,-.042,1.154,.218);bag.rotation.z=.62
    box(body,trim,folk?-.02:0,folk?1.15:1.216,folk?.168:.201,.079,folk?.66:.767,.044).rotation.z=-.612
    if(!folk)box(body,trim,.171,1.449,.23,.089,.059,.042).rotation.z=-.612
    form(bag,trim,[[-.097,.31,.095],[-.06,.388,.149],[.078,.387,.154],[.116,.319,.113]])
    box(bag,0x5c4a4b,0,.039,.076,.304,.015,.013)
    box(bag,white,.082,-.029,.076,.073,.034,.014)
    if(folk)looseBag(strands,0,body,bag.children)
  }else if(bagType===1){
    // A small handbag hanging from the right hand.
    const purse=group(forearms[1],.02,-.43,-.08)
    box(purse,0x8c2f3c,0,-.1,0,.11,.2,.27)
    box(purse,0x6a2230,0,-.03,0,.115,.05,.275)
    box(purse,yellow,-.06,-.04,0,.012,.03,.05)
    for(const z of [-.08,.08])box(purse,0x6a2230,0,.05,z,.02,.14,.02)
    if(folk)looseBag(strands,1,forearms[1],purse.children)
  }else if(bagType===2){
    // A tote over the left shoulder, hanging at the hip.
    const tote=folk?group(arms[0],-.15,-.49,.02):group(arms[0],-.17,-.42,.02)
    form(tote,0xc98a4e,[[-.17,.1,.36],[.15,.09,.4]])
    box(tote,0x5a3a2a,-.05,.06,0,.004,.05,.4)
    for(const z of [-.1,.1])box(tote,0x5a3a2a,.06,.3,z,.03,.32,.04).rotation.z=-.35
    if(folk)looseBag(strands,2,arms[0],tote.children)
  }
  // B1074, B1078: the weight and the shape thicken the limbs about the bone; parts off the middle move out with them.
  const thick=limbsOf(frame)
  for(const [list,f] of [[legs,thick.legs],[shins,thick.shins],[shoes,thick.shins],[arms,thick.arms],[forearms,thick.forearms]])if(f!==1)
    for(const limb of list)for(const m of limb.children)if(m.isMesh){m.scale.x*=f;m.scale.z*=f;m.position.x*=f;m.position.z*=f}
  // The shoulders sit as far out as the torso is wide there; the hips spread less, so the stance stays natural.
  for(const a of arms)a.position.x*=frame.girth*shapeAt(frame.shape,1.45)[0]
  for(const l of legs)l.position.x*=frame.girth**.5*(frame.shape===1?1.05:1)
  // One spring for the cloth, whether it hangs on the legs' joints or its own.
  if(loose.cloth)strands.springs.cloth=loose.cloth
  Object.assign(loose,strands.springs)
  if(strands.marks.length||loose.cloth){o.userData.loose=loose;loosely.add(new WeakRef(o))}
  o.userData.sewn={o,look,profile,ankles,face:folk?face:null,strands,pupils,lids}
  o.userData.outline=outlined;o.userData.join=joinedUp
  o.userData.joints={body,legs,shins,arms,forearms,flaps,...head&&{head},...ankles&&{feet:shoes}}
  // B1475: hair, skin, top and bottom, for the plain figure a far walker is drawn as (throng-art.js).
  o.userData.palette=[hair,skin,topColor,dress||top===9?topColor:skirt?low:thigh]
  if(folk)o.userData.face=faceOn(head,hung.face,folk.at.eye,pupils,lids) // B1293: the brows and the mouth move with a mood
  o.userData.eyes=new Eyes(lids,Math.random()*97,pupils,folk)
  o.userData.animate=animate
  return o
}
// B1982: what a figure can do is told once, for all of them, and asks the figure's own things (userData: joints, eyes, sewn). As functions
// made for each one they kept all it was made from as well, five of them for each of a tile's thirty walkers.
class Eyes{
  constructor(lids,seed,pupils,folk){this.lids=lids;this.seed=seed;this.pupils=pupils;this.folk=folk;this.at=undefined}
  // asleep keeps them shut: a knockout, or a player who is away.
  blink(t,asleep=false){this.lids.visible=asleep||closed(t,this.seed)}
  look(x,y){this.pupils.forEach((m,i)=>{if(this.folk)gaze(this.folk,i%2,x,y,m);else m.position.set((i*2-1)*.072+x*.0105,1.733+y*.008,-.168);m.updateMatrix()})}
}
function sew(data,outline){
  if(!data.sewn)return // a street walker is one piece already
  // B1739: one mesh and one outline, turned by the joints (B1385 had one of each for a limb); the lids are their own.
  const {o,look,profile,ankles,face,strands,pupils,lids}=data.sewn,{body,head,arms,forearms,legs,shins,flaps,feet=[]}=data.joints
  const skirts=o.children.filter(q=>q.userData.cloth||q.name==='dress-skirt'),loose=new Set([...arms,...forearms,...shins,...feet,...pupils,lids,...flaps,head])
  weld((face!==null?'folk '+(face||'')+' ':'')+(outline?'':'plain ')+(ankles?'ankles ':'')+JSON.stringify([look,profile]),o,[body,...head?[head]:[],...arms,...forearms,...legs,...shins,...feet,...flaps,...skirts],loose,outline,hipHeight,pupils,[data.face,strands,data.shoulders].filter(e=>e?.marks.length))
}
function outlined(){sew(this,outline)}
function joinedUp(){sew(this)}
// B1291: breath is the figure's own breathing (breath-rules.js) when sync.js keeps one; otherwise a calm one.
// B1100: reach scales the swing of the legs and arms with the length of the step (footfall-rules.js).
function animate(t,moving,ride,carry,breath,reach=1){
  const {body,legs,shins,arms,forearms}=this.joints
  this.eyes.blink(t)
  const phase=t*11,walking=moving&&!ride,standing=!walking&&!ride
  const b=breathing(breath||{phase:t*2*Math.PI*calm/60,effort:0})
  // B1100: a longer stride lowers the hips as the legs spread (about 5 cm at a walk), so the back foot keeps nearer the ground.
  const sink=walking?.55*(Math.cos(.42)-Math.cos(Math.max(.42,.52*reach-.1)))*Math.abs(Math.sin(phase)):0
  body.position.set(0,(walking?.019*Math.cos(phase*2):b.rise)-sink,0)
  // Only while it sinks (and once back): the legs keep wherever other poses (npc-motion.js, cycle-pose.js) put them.
  legs.forEach(l=>{const u=l.userData;if(sink){u.hip??=l.position.y;l.position.y=u.hip-sink;u.sunk=true}else if(u.sunk){l.position.y=u.hip;u.sunk=false}})
  body.rotation.y=walking?.105*Math.sin(phase):0;body.rotation.x=standing?-b.lean:0;body.rotation.z=0
  forearms.forEach(f=>f.rotation.set(0,0,0))
  legs.forEach((l,i)=>{
    const stride=phase+i*Math.PI,side=i?1:-1
    l.rotation.z=side*.067
    l.rotation.x=walking?.52*reach*Math.sin(stride)+.1:ride?side*.25:side*.055
    shins[i].rotation.x=walking?-.67*Math.min(1.3,reach)*Math.max(0,Math.cos(stride)):-.055
    if(ride==='Moto'){
      l.rotation.x=1.16;shins[i].rotation.x=-1.52;l.rotation.z=side*.37
    }
    arms[i].rotation.z=side*(ride?.035:.129+(standing?b.shoulders:0))
    arms[i].rotation.x=ride==='Moto'?1.16:ride||carry?1.32:walking?-.52*reach*Math.sin(stride):.03
    // Knees bent over skis or a board: poles forward on skis, arms out for balance on a board.
    if(ride==='Ski'||ride==='Board'){
      l.rotation.x=.45;shins[i].rotation.x=-.85
      arms[i].rotation.x=ride==='Ski'?.5:.25;arms[i].rotation.z=side*(ride==='Ski'?.2:.75)
    }
  })
}
