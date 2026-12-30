import {T,box,orb,cyl,group,spire,bake,batch,models,painted} from './art.js'
import {still} from './still.js'
import {pet,modelled} from './animal-model.js'
import {wildlife,wild,caught,bird} from './wildlife-model.js'

// Cats, dogs, hares and squirrels walk the pavements; pigeons peck on the plaza and
// take off when a player comes close.

export const kinds={
  cat:{speed:1,body:[.5,.22,.2],legs:.2,head:.17,colours:[0x2b2b30,0xd98c3a,0xf0ece3],tail:[.02,.42],ears:true},
  dog:{speed:1.6,body:[.72,.34,.28],legs:.3,head:.24,colours:[0x8a5a2b,0x3a3a3a,0xe8d9b5],tail:[.03,.34],ears:true},
  hare:{speed:2.2,body:[.42,.26,.2],legs:.18,head:.16,colours:[0xab7a48,0xb09a7c],tail:[.08,.08],ears:'long'},
  squirrel:{speed:1.3,body:[.3,.16,.13],legs:.12,head:.12,colours:[0xb5482a,0x6f4a3a],tail:[.12,.36],ears:true}
}
const order=Object.keys(kinds)
export function animalKind(seed){
  return order[seed%order.length]
}

// Where a hand finds a cat or a dog made of balls: the top of its back over the ground, its length and its width. B1770: one
// from Blender knows its own (userData.girth), as a terrier is half a shepherd.
export function girth(kind,breed){
  const k=kinds[kind],h=kind==='cat' ? .137:.177,size=breed?.size??1
  return {back:(k.legs+k.body[1]*.46+h*.93)*size,long:k.body[0]*size*(breed?.long||1),wide:h*1.85*size}
}
// B1770: only where the models of animal-model.js could not be had.
// The street models have six rigid pieces. A pet also has two ear pivots
// and keeps its breed markings, mood, and independent tail pose.
function companion(parent,kind,seed,breed,mood={}){
  const k=kinds[kind],cat=kind==='cat',coat=k.colours[Math.abs(seed)%k.colours.length]
  const fur=breed?.colour??coat,bib=breed?.patch??0xfff0d7,ink=0x211c28
  const stripe=new T.Color(fur).multiplyScalar(.46).getHex()
  const o=group(parent),torso=group(o),ears=[],legs=[]
  const length=k.body[0],height=k.legs,y=height+k.body[1]*.46,h=cat ? .137:.177
  const key='animal:'+kind+':'+coat
  // B1710: a street animal's baked piece sits still on its pivot (still.js); a pet's are batched.
  const finish=(g,part)=>breed?batch(g):still(bake(g,key+part).children[0])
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
    o.rotation.x=0
    for(const {leg,side,end} of legs)leg.rotation.x=side*end*step*.51
    o.position.y=o.userData.ground+.014*Math.abs(step)
    if(!breed)tail.rotation.y=.27*step
  },
  // B1082: petted it stands still, leans up into the hand and swings its tail, a cat slowly.
  pleased(t){
    o.rotation.x=0
    for(const {leg} of legs)leg.rotation.x=0
    o.position.y=o.userData.ground
    tail.rotation.y=(cat ? .22:.55)*Math.sin(t*(cat?2.2:13));torso.rotation.z=.045*Math.sin(t*2.6)
  },
  calm(){torso.rotation.z=0},
  // B1186: a rest on its way (animal-ways-rules.js): a cat sits, the front raised on straight legs and the hind ones
  // folded forward under it, and sways its tail slowly; a dog puts its nose to the ground and wags. Needs
  // rotation.order YXZ (road-art.js).
  rest(t){
    const pitch=cat?.5:-.12
    o.rotation.x=pitch
    for(const {leg,end} of legs)leg.rotation.x=cat&&end>0?1.1-pitch:-pitch
    o.position.y=o.userData.ground+(cat?-.03:.015)
    tail.rotation.y=cat?.3*Math.sin(t*1.3):.5*Math.sin(t*12)
  }})
  if(!breed)joined(o,key+'whole')
  return o
}

// B1704: a street animal is six to ten pieces, each a draw. Far off, where it is a few pixels (unseen.js), it is drawn
// as one: its pieces as they stand joined into one mesh, one shape a coat. Made with the animal, before it moves.
const wholes=new WeakMap()
export const wholeOf=o=>wholes.get(o) // as a list of children, to stand in for the animal's own
function joined(o,key){
  if(!models.has(key)){
    o.updateMatrixWorld(true)
    const inv=o.matrixWorld.clone().invert(),m=new T.Matrix4(),v=new T.Vector3(),pos=[],tint=[]
    o.traverse(q=>{
      if(!q.isMesh)return
      const {position,color}=q.geometry.attributes;m.multiplyMatrices(inv,q.matrixWorld)
      for(let i=0;i<position.count;i++){v.fromBufferAttribute(position,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);tint.push(color.getX(i),color.getY(i),color.getZ(i))}
    })
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    geo.computeVertexNormals();models.set(key,geo)
  }
  const mesh=still(new T.Mesh(models.get(key),painted))
  mesh.castShadow=mesh.receiveShadow=true
  // Its place in the scene follows the animal's although it is not among its children.
  mesh.parent=o;wholes.set(o,[mesh])
}

// Builds one animal facing -z, like the people. userData.animate(phase) bobs
// the legs while it walks. A pet's breed (B855, pet-rules.js) sets coat, patch, ears and tail.
export function animal(g,kind,seed=0,breed,mood){
  if(kind==='cat'||kind==='dog'){
    if(!modelled())return companion(g,kind,seed,breed,mood)
    const o=pet(g,kind,seed,breed,mood)
    if(!breed)joined(o,o.userData.look+'whole')
    return o
  }
  const k=kinds[kind],hare=kind==='hare',fur=k.colours[Math.abs(seed)%k.colours.length]
  if(wildlife()){
    const o=wild(g,kind,fur)
    o.userData.animate(0);joined(o,kind+'-'+fur+'-whole')
    return o
  }
  // B1824: only where the models of wildlife-model.js could not be had, like the fish and the pigeon of balls below.
  const o=group(g),body=group(o),tail=group(o,0,.142,.135),ears=[],legs=[]
  const cream=0xffe6c6,dark=0x291e29,shade=hare?0x685141:0x81321f
  const finish=(part,label)=>still(bake(part,kind+'-'+fur+'-'+label).children[0])
  // Work in squirrel units so the same pivots fit both coats and sizes.
  if(hare)o.scale.set(1.48,1.52,1.42)
  orb(body,fur,0,.184,.033,.183,.182,.304)
  orb(body,fur,0,.204,-.071,.153,.177,.169)
  orb(body,cream,0,.169,-.095,.128,.145,.135)
  orb(body,fur,0,.266,-.148,.161,.155,.172)
  orb(body,cream,0,.238,-.206,.125,.082,.086)
  orb(body,dark,0,.255,-.245,.034,.024,.021)
  for(const d of [-1,1]){
    orb(body,dark,d*.057,.284,-.207,.034,.039,.037)
    orb(body,0xffffff,d*.062,.292,-.22,.013,.013,.012)
    const ear=group(o,d*.041,.309,-.131)
    const h=hare?.159:.069
    orb(ear,hare?shade:fur,0,h*.45,0,.05,h*1.17,.039)
    orb(ear,0xffad98,0,h*.43,-.014,.028,h*.82,.017)
    ear.rotation.z=-d*.19
    finish(ear,'ear');ears.push(ear)
    for(const end of [-1,1]){
      const rear=end>0,leg=group(o,d*.061,.138,end*.092)
      if(rear)orb(leg,fur,0,.02,0,.087,.164,.129)
      orb(leg,fur,0,-.055,0,.048,.155,.047)
      orb(leg,cream,0,-.12,-.021,.053,.041,rear?.116:.072)
      finish(leg,rear?'haunch':'paw')
      legs.push({leg,end,side:d})
    }
  }
  finish(body,'body')
  if(hare){
    orb(tail,cream,0,.062,.064,.091,.092,.101)
  }else{
    // Plume bends back over the spine. The three lobes move together.
    orb(tail,shade,0,.062,.059,.079,.173,.091).rotation.x=.47
    orb(tail,fur,0,.157,.075,.132,.231,.135).rotation.x=-.19
    orb(tail,fur,0,.244,.011,.133,.137,.231).rotation.x=.29
    orb(tail,cream,0,.261,-.073,.092,.089,.092)
  }
  finish(tail,'tail')
  Object.assign(o.userData,{ground:0,tail,ears,animate(phase){
    const step=Math.sin(phase),lift=Math.abs(step)
    o.rotation.x=0
    // Hares tuck both hind legs together. Squirrels alternate diagonal paws.
    for(const {leg,end,side} of legs)leg.rotation.x=end*(hare?step:side*step)*.6
    o.position.y=o.userData.ground+lift*(hare?.18:.03)
    for(const ear of ears)ear.rotation.x=(hare?.32:.08)+lift*.23
    tail.rotation.x=step*(hare?.12:.31)
    tail.rotation.y=step*(hare?.06:.23)
  },
  // B1186: a rest on its way: it sits up on its haunches, ears up, a squirrel with its tail raised behind it.
  rest(t){
    const pitch=hare?.45:.8
    o.rotation.x=pitch
    for(const {leg,end} of legs)leg.rotation.x=end>0?-pitch:-pitch*.4
    o.position.y=o.userData.ground+(hare?.045:.055)
    for(const ear of ears)ear.rotation.x=-.15+.06*Math.sin(t*(hare?3:7))
    tail.rotation.x=hare?0:-.5;tail.rotation.y=hare?0:.12*Math.sin(t*2)
  }})
  o.userData.animate(0)
  joined(o,kind+'-'+fur+'-whole')
  return o
}

// Every kind of fish-rules.js gets a model. Weight changes the scale,
// never the geometry cache key. The tail has its own pivot at the peduncle.
const catches=new Map([
  ['särg',[0x91acc1,0xe8522d,.153]],
  ['ahven',[0x78914b,0xff722c,.195]],
  ['linask',[0x75803f,0x684a2e,.178]],
  ['haug',[0x547951,0xba933c,.109]],
  ['karpkala',[0xc38938,0x915626,.222]],
  // B1943: the sea and the river. The last ones: how wide, high and long against the shape, and how far it is rolled over.
  ['latikas',[0x9a957c,0x55534d,.222,[.72,1.22,.95]]],
  ['koha',[0x7f8a70,0xb9b08c,.195,[.85,.72,1.14]]],
  ['säinas',[0x8fa0a6,0xc8402c,.153,[1.05,1.12,1]]],
  ['luts',[0x5f5337,0x4f4430,.178,[.95,.66,1.25]]],
  ['räim',[0x6f9fb3,0x9fb4bd,.153,[.7,.8,.95]]],
  ['tuulehaug',[0x4aa39c,0x3f8f88,.109,[.55,.6,1.2]]],
  ['meriforell',[0x8d9aa5,0x6d7a84,.153,[1.1,1.1,1.15]]],
  ['lest',[0x84714a,0x9c7f45,.178,[.42,1.55,.95],1.35]],
  ['ümarmudil',[0x6d6450,0x5d5646,.195,[1.3,.8,.82]]],
  // B2105
  ['rääbis',[0x6f93a8,0xa9b9c2,.153,[.72,.86,1]]],
  ['peipsi tint',[0xa7b8a8,0xc3cbbd,.153,[.6,.62,.95]]],
  ['siig',[0x7d929c,0x8d9aa0,.153,[.95,.98,1.12]]],
  ['angerjas',[0x4c4f38,0x5a5b40,.178,[.42,.36,1.75]]],
  ['vimb',[0x4d5358,0xd96a35,.153,[.9,1.05,1.1]]],
  ['lõhe',[0x6f8596,0x6a7680,.153,[1.18,1.16,1.22]]],
  ['silm',[0x3f4a4c,0x5b6361,.178,[.36,.3,1.7]]],
  ['jõeforell',[0x8a7a3f,0xb5703a,.153,[1.1,1.1,1.05]]],
  ['koger',[0xb08a3a,0x8a5a2c,.153,[1.02,1.42,.86]]],
  ['hõbekoger',[0x9aa3a2,0x7b8280,.153,[1,1.32,.9]]],
  ['roosärg',[0xb79a4c,0xd63a22,.153,[1,1.28,.95]]],
  ['kiisk',[0x8a8558,0x7b7850,.195,[.9,.8,.86]]],
  ['turb',[0x7f8a86,0xd0603a,.153,[1.22,1.05,1.12]]],
  ['harjus',[0x7a8794,0x8b5f86,.195,[.82,.86,1.05]]],
  ['tõugjas',[0x7d949c,0x9c6a58,.153,[1,1.1,1.25]]],
  ['säga',[0x464a40,0x3b3d36,.178,[1.35,.86,1.35]]]
])
// cm: its true length (B1943); without it the size follows from the weight as before.
export function catchFish(parent,name,kg,cm){
  const palette=catches.get(name)
  if(!palette||!Number.isFinite(kg)||kg<=0)return null
  const o=group(parent),[,,,build,roll=0]=palette,inner=build?group(o):o,body=group(inner),tail=group(inner,0,0,.179)
  if(build){inner.scale.set(...build);inner.rotation.z=roll;tail.scale.z=1/build[2]**.5}
  if(wildlife())caught(body,tail,name)
  else fishOfBalls(body,tail,name,palette)
  bake(body,'pond-body-'+name)
  bake(tail,'pond-tail-'+name)
  o.scale.setScalar(cm?Math.max(.42,cm*.0225/(build?.[2]||1)):Math.min(1.9,.61+.45*Math.cbrt(kg)))
  o.userData.animate=t=>{tail.rotation.y=.56*Math.sin(t*21);o.rotation.z=.14*Math.sin(t*12)}
  return o
}
function fishOfBalls(body,tail,name,[back,fin,h]){
  const cream=0xffefcf,ink=0x1b2537,pike=name==='haug'
  orb(body,back,0,0,0,.121,h,.432)
  orb(body,cream,0,-h*.244,0,.105,h*.453,.381)
  orb(body,back,0,.002,-.14,.122,h*.77,pike?.311:.196)
  for(const d of [-1,1]){
    orb(body,0xffc241,d*.051,.019,-.173,.02,.034,.034)
    orb(body,ink,d*.061,.019,-.173,.01,.021,.022)
    orb(body,fin,d*.056,-.024,-.054,.022,.035,.094).rotation.x=.36
    if(name==='ahven')for(let i=-1;i<=1;i++)box(body,0x35442c,d*(.059-.008*i*i),.027,i*.07,.012,.097,.022).rotation.x=.19
    if(pike)for(let i=-2;i<=2;i++)orb(body,cream,d*(.06-.004*i*i),.006*(i%2),i*.054,.008,.013,.021)
    orb(tail,fin,0,d*.028,.052,.022,.064,.119).rotation.x=-d*.58
  }
  spire(body,fin,0,h*.46,pike?.104:.022,.023,h*.62,.148).rotation.x=.42
}

export function pigeon(g){
  if(wildlife())return bird(g)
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
