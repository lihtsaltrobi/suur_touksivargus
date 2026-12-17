import {dyes,hats,jewelFor,kits,brawn,fitOf,shades} from './appearance.js'
import * as T from './vendor/three.module.min.js'
import {wheelSpots} from './tyres.js'
import {closed} from './eyes-rules.js'
import {releaseMaterial} from './material-release.js'
import {weld} from './weld.js'
export {T}
export const ink=0x202838, yellow=0xffbc18, mint=0x0ae08b, white=0xfff9e9
const boxGeo=new T.BoxGeometry(),ballGeo=new T.DodecahedronGeometry(.5),tube=new T.CylinderGeometry(.5,.5,1,12),cone=new T.ConeGeometry(.5,1,8)
const mats=new Map()
function part(g,geo,c,x,y,z,w,h,d){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.92}))
  const o=new T.Mesh(geo,mats.get(c))
  o.position.set(x,y,z);o.scale.set(w,h,d)
  o.castShadow=o.receiveShadow=true
  g.add(o);return o
}
export const box=(g,c,...args)=>part(g,boxGeo,c,...args)
export const orb=(g,c,...args)=>part(g,ballGeo,c,...args)
export const cyl=(g,c,...args)=>part(g,tube,c,...args)
export const spire=(g,c,...args)=>part(g,cone,c,...args)
export function group(g,x=0,y=0,z=0,a=0){
  const o=new T.Group();o.position.set(x,y,z);o.rotation.y=a;g.add(o);return o
}
// B1385: with a cell (metres) every square of that size gets meshes of its own, so that the squares behind the camera
// or beyond the fog are not sent to the graphics card at all (unseen.js).
export function batch(g,cell=0){
  g.updateWorldMatrix(true,true)
  // B1350: the 300 m city tiles are centred on multiples of 300. Centre
  // the 100 m cells too, so both tile edges are cuts instead of half cells.
  const half=cell/2
  const inv=g.matrixWorld.clone().invert(),bins=new Map()
  g.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||![boxGeo,ballGeo,tube,cone].includes(o.geometry))return
    const {12:x,14:z}=o.matrixWorld.elements,key=cell?o.geometry.id+','+Math.floor((x+half)/cell)+','+Math.floor((z+half)/cell):o.geometry.id
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(o)
  })
  for(const list of bins.values()){
    const geo=list[0].geometry
    if(!mats.has(0xffffff))mats.set(0xffffff,new T.MeshStandardMaterial({flatShading:true}))
    // B1385: a shape of its own. Two of these on one shape make the graphics card set up all their data again
    // for each other, every frame.
    const mesh=new T.InstancedMesh(geo.clone(),mats.get(0xffffff),list.length);mesh.userData.tileGeometry=true
    mesh.castShadow=mesh.receiveShadow=true
    list.forEach((o,i)=>{
      mesh.setMatrixAt(i,o.matrixWorld.premultiply(inv));mesh.setColorAt(i,o.material.color)
      o.userData.thing?.parts.push({mesh,i}) // B1384: to find a lamp post again when a car hits it
      o.removeFromParent()
    })
    g.add(mesh)
  }
}
export function dispose(g){
  g.removeFromParent()
  g.traverse(o=>{
    // B1360: release shot targets with their tile or actor, even if nobody fires.
    if(o.userData.shell)shells.delete(o)
    if(o.userData.held)heldGuns.delete(o)
    if(o.isInstancedMesh)o.dispose()
    if(o.isSkinnedMesh&&o.userData.walker)o.skeleton.dispose()
    if(o.userData.tileGeometry)o.geometry.dispose()
    if(o.userData.own){
      if(!o.userData.sharedMap)o.material.map?.dispose()
      releaseMaterial(o.material)
      if(!o.isSprite)o.geometry.dispose()
    }
  })
}
export function sign(g,label,x,y,z,w,h,bg='#172537',fg='#ffffff',sprite=false){
  const c=document.createElement('canvas');c.width=768;c.height=Math.round(768*h/w)
  const ctx=c.getContext('2d')
  ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(0,0,c.width,c.height,sprite?c.height/2:6);ctx.fill()
  ctx.fillStyle=fg;ctx.font='1000 '+c.height*.65+'px DM, Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(label,c.width/2,c.height*.52,c.width*.88)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mesh=sprite?new T.Sprite(new T.SpriteMaterial({map})):new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true}))
  mesh.userData.own=true;mesh.position.set(x,y,z);mesh.scale.set(w,h,1);g.add(mesh);return mesh
}
export function tree(g,x,y,z,s=1){
  const root=group(g,x,y,z);root.scale.setScalar(s)
  cyl(root,0x69423a,0,1.71,0,.329,3.42,.329)
  for(let i=0;i<5;i++){
    const a=2.4*i,x=Math.sin(a),z=Math.cos(a)
    const b=cyl(root,0x724636,x*.43,2.88,z*.43,.166,1.86,.166)
    b.rotation.set(.56*z,0,-.56*x)
    orb(root,i%2?0x437a38:0x608f31,x*.981,3.81+.13*i,z*.981,2.47,2.37,2.48)
    orb(root,i%2?0x99be32:0x80ae29,x*.917,4.773+.18*i,z*.871,2.034,1.982,2.183)
  }
  orb(root,0xb4cd36,0,5.69,0,2.53,1.981,2.219)
}
export const colors=[yellow,0xff5469,0x13d09e,0x4988ff]
const outline=new T.MeshBasicMaterial({color:0x1e2332,side:T.BackSide,transparent:true,opacity:.66})
// Each ring gives height, width, depth and optional forward offset in metres.
// Cache the silhouettes. Animated joints keep their own transforms.
const shapes=new Map()
export function form(parent,color,rings,n=8){
  const car=n<0,key=JSON.stringify([rings,n]);n=Math.abs(n)
  if(!shapes.has(key)){
    const vertices=[],faces=[]
    for(const [y,w,d,z=0] of rings){
      const base=vertices.length/3
      for(let i=0;i<n;i++){
        const a=(i+.5)*Math.PI*2/n
        const corner=t=>car?Math.sign(t)*(Math.abs(t)>.7?1:.87):t
        vertices.push(w*.5*corner(Math.sin(a)),y,z+d*.5*corner(Math.cos(a)))
        const j=base+i,k=base+(i+1)%n
        if(base)faces.push(j-n,k-n,j,k-n,k,j)
      }
    }
    const last=vertices.length/3-n
    for(let i=1;i<n-1;i++)faces.push(0,i+1,i,last,last+i,last+i+1)
    const geo=new T.BufferGeometry()
    geo.setIndex(faces);geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.computeVertexNormals();geo.computeBoundingBox();shapes.set(key,geo)
  }
  return part(parent,shapes.get(key),color,0,0,0,1,1,1)
}
// Merge rigid parts and reuse their geometry across the city.
const models=new Map(),painted=new T.MeshStandardMaterial({vertexColors:true,flatShading:true})
function bakedGeometry(parts){
  const coords=[],colors=[],v=new T.Vector3(),pieces=[],ends=[]
  for(const o of parts){
    o.updateMatrixWorld()
    const inv=o.matrixWorld.clone().invert()
    o.traverse(m=>{
      if(!m.isMesh)return
      const {index,attributes:{position}}=m.geometry,mat=inv.clone().multiply(m.matrixWorld)
      // B1381: a group with userData.part may move on its own close by (parts.js), so remember its vertices.
      const held=m.parent.userData.part,count=(index||position).count
      if(held&&pieces.at(-1)?.group===m.parent)pieces.at(-1).count+=count
      else if(held)pieces.push({...held,group:m.parent,matrix:inv.clone().multiply(m.parent.matrixWorld),from:coords.length/3,count})
      for(let i=0;i<(index||position).count;i++){
        v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mat)
        coords.push(v.x,v.y,v.z);m.material.color.toArray(colors,colors.length)
      }
    })
    ends.push(coords.length/3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  if(pieces.length)geo.userData.pieces=pieces.map(({group,...piece})=>piece)
  if(parts.length>1){
    // Each vertex belongs to just one rigid limb, in that limb's local space.
    const index=new Uint8Array(4*ends.at(-1)),weight=new Uint8Array(index.length)
    let k=0
    ends.forEach((end,i)=>{for(;k<end;k++){index[4*k]=i;weight[4*k]=1}})
    geo.setAttribute('skinIndex',new T.BufferAttribute(index,4))
    geo.setAttribute('skinWeight',new T.BufferAttribute(weight,4))
  }
  return geo
}
export function bake(o,key){
  if(!models.has(key))models.set(key,bakedGeometry([o]))
  o.clear()
  const mesh=new T.Mesh(models.get(key),painted)
  mesh.castShadow=mesh.receiveShadow=true;o.add(mesh);return o
}
// B1385: anybody who is neither a player nor a walker: officers, sellers, passengers. person() alone stays in some
// sixty pieces, each an order of its own to the graphics card, twice with its shadow. Here it is one for each limb.
export function figure(g,look,profile){const o=person(g,look,profile);o.userData.join();return o}
export function pedestrian(g,look,profile={},single=false){
  // Merge each rigid body part separately. Keep the joints for walking and falls.
  const actor=person(g,look,profile)
  const {body,arms,forearms,legs,shins}=actor.userData.joints,{eyes}=actor.userData
  body.remove(...arms,eyes.lids);eyes.look=null // the pupils are baked into the head
  legs.forEach((leg,i)=>leg.remove(shins[i]))
  arms.forEach((arm,i)=>arm.remove(forearms[i]))
  const parts=[body,...arms,...legs,...shins,...forearms],key='walker'+look+JSON.stringify(profile)
  if(single){
    // B1351: one draw for a street walker. Keep the existing joint hierarchy
    // and blinking eyelids. Only the geometry is shared between walkers.
    if(!models.has(key))models.set(key,bakedGeometry(parts))
    for(const part of parts)part.clear()
    const mesh=new T.SkinnedMesh(models.get(key),painted)
    mesh.bind(new T.Skeleton(parts,parts.map(()=>new T.Matrix4())),new T.Matrix4())
    mesh.castShadow=mesh.receiveShadow=mesh.userData.walker=true
    // A conservative bound about the hips covers every stride and a fall.
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,hipHeight,0),2.4)
    actor.add(mesh)
  }else parts.forEach((part,i)=>bake(part,key+'-'+i))
  body.add(...arms,eyes.lids)
  legs.forEach((leg,i)=>leg.add(shins[i]))
  arms.forEach((arm,i)=>arm.add(forearms[i]))
  return actor
}
// B1084: the torso group sits at the feet, but the legs hang from the hips at
// .91 m. Shift it so a lean or a roll turns it about the hips and the waist stays
// on the legs; the walk bob (position.y) is kept. Yaw alone moves nothing.
export const hipHeight=.91
export function hinge(body,h=hipHeight){
  const {x,y,z,w}=body.quaternion
  body.position.x=-h*2*(x*y-w*z)
  body.position.z=-h*2*(y*z+w*x)
  body.position.y+=h*2*(x*x+z*z)
}
// The skirt pivots at the hips, independently of the torso. Read both legs
// after any walking, seating, jump or fall pose, including on baked walkers.
function dressSkirt(actor,[left,right],shins,color){
  const skirt=group(actor),delta=new T.Vector3(),inv=new T.Quaternion()
  skirt.name='dress-skirt'
  form(skirt,color,[[-.405,.865,.689],[-.31,.766,.585],[-.15,.647,.447],[-.047,.58,.356]],12)
  form(skirt,white,[[-.399,.871,.701],[-.372,.852,.682]],12)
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
export function person(g,look=0,profile={}){
  const woman=profile.model===1,style=profile.hair??0,gear=profile.gear??look
  // B863: gym clothes replace the outfit, and workouts fill out the arms and chest.
  const kit=kits[profile.kit]?.[1]!=null?kits[profile.kit]:null,tank=!!kit?.[3],bulk=brawn(profile.gym)
  const bagType=profile.bag??0,jewel=profile.jewel??jewelFor(profile.model),hat=hats.includes(gear)
  // People stand about 1.8 m tall, in scale with the real building heights and 4.4 m cars.
  const o=group(g),coat=kit?kit[1]:colors[look%colors.length],skin=[0xffad73,0x9c5e40,0xffc28d,0xc58254][profile.skin??(look%4)]
  o.scale.setScalar(.9)
  const hair=dyes[profile.hairColor??profile.skin??look]?.[1]??dyes[0][1],trim=0x282639
  if(woman)o.scale.set(.93,.95,.97)
  // B857: top, bottom and shoes are separate slots (see appearance.js); gym clothes are a tee or tank with leggings.
  // Colour 0 is the jacket colour, so players still tell each other apart.
  const [top,tc,bottom,bc,feet,sc]=kit?[tank?3:1,0,1,0,0,6]:fitOf(profile)
  const paint=i=>shades[i]?.[1]??coat,dark=c=>new T.Color(c).multiplyScalar(.72).getHex()
  const topColor=paint(tc),low=kit?kit[2]:paint(bc),shoe=paint(sc)
  const hoodie=top===0,dress=top===8,suit=top===10,skirt=bottom>2,shorts=bottom===2,trousers=bottom<2||suit
  const thigh=suit?topColor:skirt?skin:low,calf=suit?topColor:skirt||shorts?skin:low
  const legs=[],arms=[],forearms=[],shins=[],body=group(o)
  for(const d of [-1,1]){
    const leg=group(o,d*.116,.91,0);legs.push(leg)
    if(dress)form(leg,topColor,[[-.42,.181,.18],[-.24,.218,.204],[-.04,.214,.22]])
    else form(leg,thigh,[[-.43,.2,.19],[-.35,.245,.224,-.015],[-.15,.274,.285],[-.018,.205,.226]])
    if(!dress&&(bottom===0||suit)){
      const pocket=box(leg,suit?trim:0x474158,d*.115,-.24,.006,.062,.187,.18)
      pocket.rotation.z=d*.075
      box(leg,suit?topColor:trim,d*.124,-.18,.006,.063,.05,.19)
    }
    const shin=group(leg,0,-.415,0);shins.push(shin)
    form(shin,calf,[[-.365,.143,.155],[-.31,.214,.21,.012],[-.24,.194,.214],[-.1,.234,.237,.018],[.042,.193,.18]])
    if(trousers&&feet!==2)cyl(shin,suit?topColor:trim,0,-.342,0,.171,.075,.174)
    // Shoes: 0 trainers, 1 shoes, 2 boots, 3 heels, 4 sandals (a bare foot with a sole and straps).
    form(shin,feet===4?skin:shoe,[[-.46,.204,.36,-.055],[-.408,.21,.362,-.06],[-.383,.185,.27,-.036],[-.333,.16,.185]])
    form(shin,feet?shoe:white,[[-.49,.201,.36,-.058],[-.451,.217,.38,-.058]])
    if(!feet)box(shin,white,d*.092,-.414,-.043,.014,.028,.143).rotation.x=.26
    else if(feet===2)cyl(shin,shoe,0,-.29,0,.205,.26,.21)
    else if(feet===3)box(shin,dark(shoe),0,-.47,.13,.05,.07,.05)
    else if(feet===4)for(const z of [-.13,0])box(shin,shoe,0,-.43,z,.215,.02,.035)
    // B854: the elbow sits halfway down the arm so a guard can bring the fists up to the face.
    const arm=group(body,d*.268*(1+(bulk-1)*.5),1.455,0);arms.push(arm)
    const fore=group(arm,0,-.31,0);forearms.push(fore)
    // The tee, the top and the dress have short sleeves, the tank none.
    if(top===1||top===2||top===3||dress){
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
    orb(fore,skin,0,-.342,-.065,.125,.196,.137)
    orb(fore,skin,-d*.04,-.328,-.119,.062,.105,.067)
    // Thicker about the bone only (x and z), so the arm keeps its length and its joints.
    if(bulk>1)for(const m of [...arm.children,...fore.children])if(m.isMesh){m.scale.x*=bulk;m.scale.z*=bulk}
    orb(body,skin,d*.156,1.733,0,.07,.111,.084)
  }
  const torso=(woman?[[.81,.61,.397],[.895,.634,.41],[1.025,.573,.39],[1.16,.5,.36],[1.36,.573,.385],[1.455,.599,.36],[1.55,.416,.31]]:[[.821,.574,.367],[.9,.567,.372],[.945,.61,.41],[1.025,.552,.349],[1.265,.54,.36],[1.445,.641,.386],[1.55,.429,.31]])
    .map(([y,w,d])=>y>1.2?[y,w*bulk,d*(1+(bulk-1)*.7)]:[y,w,d])
  if(dress){
    form(body,topColor,[[.759,.58,.382],[.826,.637,.426],...torso.slice(1)],10)
    dressSkirt(o,legs,shins,topColor)
  }else if(top===2)form(body,topColor,[[.9,.6,.4],...torso.slice(2)],10)
  else if(top===9){
    form(body,topColor,[[.36,.7,.56],[.6,.66,.5],...torso],10)
    for(const d of [-1,1]){
      const lapel=box(body,trim,d*.1,1.43,-.19,.06,.2,.02);lapel.rotation.z=-d*.5
      for(const y of [.82,1.05])orb(body,ink,d*.07,y,-.205,.035,.035,.02)
    }
    form(body,0xe7dccb,[[1.47,.16,.04,-.18],[1.56,.2,.04,-.17]])
  }else form(body,topColor,torso,10)
  // Short tops show the trousers' waistband (the cropped top needs it to close the gap).
  const [y0,w0,d0]=torso[0]
  if(!skirt&&!suit&&top>0&&top<7&&!dress)form(body,low,[[y0-.01,w0*1.03,d0*1.03],[top===2?.93:.88,w0*1.03,d0*1.03]],10)
  if(top===4)for(const d of [-1,1]){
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
  if(bottom===3&&!dress){
    form(body,low,[[.62,.72,.58],[.76,.64,.5],[.96,.6,.43]],10)
    for(let i=0;i<7;i++){
      const a=i*.5-1.5,pleat=box(body,dark(low),.33*Math.sin(a),.69,-.28*Math.cos(a),.02,.15,.02)
      pleat.rotation.y=a
    }
  }else if(bottom===4&&!dress)form(body,low,[[.1,.84,.7],[.4,.76,.62],[.7,.66,.5],[.96,.6,.43]],10)
  if(dress)form(body,0x2b2433,[[.97,.643,.45],[1.032,.609,.425]],10)
  else if(top>8)box(body,suit?trim:0x2b2433,0,1,0,woman?.6:.58,.06,woman?.42:.4)
  if(suit)for(const y of [1.12,1.27,1.42])orb(body,ink,0,y,-.19,.03,.03,.02)
  cyl(body,skin,0,1.58,0,.2,.19,.19)
  form(body,skin,[[1.589,.173,.205,-.038],[1.664,.308,.304,-.022],[1.806,.354,.35],[1.908,.28,.28]],10)
  // B1292: whites, pupils that move and lids of skin that show during a blink.
  const pupils=[],lids=group(body);lids.visible=false
  for(const d of [-1,1]){
    orb(body,0xfdf6ee,d*.072,1.733,-.162,.053,.056,.022)
    pupils.push(orb(body,ink,d*.072,1.733,-.168,.029,.044,.02))
    orb(lids,skin,d*.072,1.733,-.168,.066,.068,.032)
    box(lids,hair,d*.072,1.712,-.1835,.044,.007,.004)
    box(body,hair,d*.072,1.781,-.162,.063,.014,.017).rotation.z=d*.09
    if(hoodie)cyl(body,white,d*.087,1.357,-.188,.013,.23,.013)
  }
  form(body,hair,[[1.69,.258,.224,.069],[1.81,.396,.411,.013],[1.944,.398,.401],[1.99,.186,.166]],10)
  orb(body,hair,0,1.948,.029,.374,.193,.349)
  if(style===1){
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
  if(woman){
    for(const d of [-1,1])box(body,hair,d*.082,1.751,-.163,.056,.012,.014).rotation.z=d*.18
    box(body,0x9e4947,0,1.661,-.16,.062,.015,.013)
  }
  if(jewel&1)for(const d of [-1,1]){
    orb(body,yellow,d*.177,1.696,0,.048,.067,.046)
    if(woman)orb(body,yellow,d*.18,1.63,0,.04,.05,.04)
  }
  if(jewel&2){
    for(let i=-3;i<=3;i++)orb(body,yellow,.17*Math.sin(i*.42),1.535-.012*Math.abs(i),-.15*Math.cos(i*.42)-.02,.036,.036,.036)
    orb(body,0xd8f3ff,0,1.47,-.19,.06,.07,.04)
  }
  for(let i=0;!style&&i<11;i++){
    const a=2.4*i
    const lock=spire(body,hair,.144*Math.sin(a),1.931+.024*(i%4),.15*Math.cos(a),.16,.157,.15)
    lock.rotation.set(.85*Math.cos(a),.15*i,-.88*Math.sin(a))
  }
  if(gear===1){
    cyl(body,coat,0,1.926,.004,.444,.133,.443)
    orb(body,coat,0,1.998,.004,.46,.231,.46)
    orb(body,white,0,2.112,0,.129,.117,.124)
  }else if(gear===2){
    for(const side of [-1,1])orb(body,ink,.079*side,1.738,-.175,.152,.093,.041)
    box(body,ink,0,1.756,-.175,.316,.019,.016)
    if(profile.gear===undefined)orb(body,hair,0,1.95,.208,.252,.24,.247)
  }else if(gear===3){
    cyl(body,ink,0,1.922,0,.452,.167,.437)
    orb(body,coat,0,1.999,0,.448,.201,.445)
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
  // Folded hood, then the bag: 0 canvas satchel, 1 handbag, 2 shoulder bag, 3 none.
  if(hoodie){
    form(body,coat,[[1.246,.155,.095,.205],[1.386,.419,.205,.204],[1.524,.563,.291,.137],[1.584,.441,.246,.13]])
    orb(body,0x885317,0,1.567,.191,.321,.082,.141)
  }
  if(bagType===0){
    const bag=group(body,-.042,1.154,.218);bag.rotation.z=.62
    box(body,trim,0,1.216,.201,.079,.767,.044).rotation.z=-.612
    box(body,trim,.171,1.449,.23,.089,.059,.042).rotation.z=-.612
    form(bag,trim,[[-.097,.31,.095],[-.06,.388,.149],[.078,.387,.154],[.116,.319,.113]])
    box(bag,0x5c4a4b,0,.039,.076,.304,.015,.013)
    box(bag,white,.082,-.029,.076,.073,.034,.014)
  }else if(bagType===1){
    // A small handbag hanging from the right hand.
    const purse=group(forearms[1],.02,-.43,-.08)
    box(purse,0x8c2f3c,0,-.1,0,.11,.2,.27)
    box(purse,0x6a2230,0,-.03,0,.115,.05,.275)
    box(purse,yellow,-.06,-.04,0,.012,.03,.05)
    for(const z of [-.08,.08])box(purse,0x6a2230,0,.05,z,.02,.14,.02)
  }else if(bagType===2){
    // A tote over the left shoulder, hanging at the hip.
    const tote=group(arms[0],-.17,-.42,.02)
    form(tote,0xc98a4e,[[-.17,.1,.36],[.15,.09,.4]])
    box(tote,0x5a3a2a,-.05,.06,0,.004,.05,.4)
    for(const z of [-.1,.1])box(tote,0x5a3a2a,.06,.3,z,.03,.32,.04).rotation.z=-.35
  }
  const join=outline=>{
    // B1385: one mesh and one outline for each limb; the eyes, the lids and the next limb move on their own.
    const skirt=o.getObjectByName('dress-skirt'),loose=new Set([...arms,...forearms,...shins,...pupils,lids])
    weld((outline?'':'plain ')+JSON.stringify([look,profile]),[body,...arms,...forearms,...legs,...shins,...skirt?[skirt]:[]],loose,outline)
  }
  o.userData.outline=()=>join(outline);o.userData.join=()=>join()
  o.userData.joints={body,legs,shins,arms,forearms}
  const seed=Math.random()*97
  o.userData.eyes={lids,seed,
    // asleep keeps them shut: a knockout, or a player who is away.
    blink(t,asleep=false){lids.visible=asleep||closed(t,seed)},
    look(x,y){pupils.forEach((m,i)=>m.position.set((i*2-1)*.072+x*.0105,1.733+y*.008,-.168))}}
  o.userData.animate=(t,moving,ride,carry)=>{
    o.userData.eyes.blink(t)
    const phase=t*11,walking=moving&&!ride
    body.position.set(0,walking?.019*Math.cos(phase*2):.004*Math.sin(t*3),0)
    body.rotation.y=walking?.105*Math.sin(phase):0;body.rotation.x=body.rotation.z=0
    forearms.forEach(f=>f.rotation.set(0,0,0))
    legs.forEach((l,i)=>{
      const stride=phase+i*Math.PI,side=i?1:-1
      l.rotation.z=side*.067
      l.rotation.x=walking?.52*Math.sin(stride)+.1:ride?side*.25:side*.055
      shins[i].rotation.x=walking?-.67*Math.max(0,Math.cos(stride)):-.055
      if(ride==='Moto'){
        l.rotation.x=1.16;shins[i].rotation.x=-1.52;l.rotation.z=side*.37
      }
      arms[i].rotation.z=side*(ride?.035:.129)
      arms[i].rotation.x=ride==='Moto'?1.16:ride||carry?1.32:walking?-.52*Math.sin(stride):.03
      // Knees bent over skis or a board: poles forward on skis, arms out for balance on a board.
      if(ride==='Ski'||ride==='Board'){
        l.rotation.x=.45;shins[i].rotation.x=-.85
        arms[i].rotation.x=ride==='Ski'?.5:.25;arms[i].rotation.z=side*(ride==='Ski'?.2:.75)
      }
    })
  }
  return o
}
// Every paint keeps its own baked model for good, and other players choose the
// paint. Past the limit new paints get the default one, so memory stays bounded.
const paintLimit=96,usedPaints=new Set()
export const defaultPaint=0x3458ee
export function limitPaint(type,color){
  const key=type+color
  if(color===defaultPaint||usedPaints.has(key))return color
  if(usedPaints.size>=paintLimit)return defaultPaint
  usedPaints.add(key)
  return color
}
// Live targets for shot rays. A model can be nested under the group being disposed.
export const shells=new Set(),heldGuns=new Set()
// body: another coachwork on the same wheels, by its name in bodies (the patrol cars, B1038).
export function vehicle(g,type,color=defaultPaint,wear=0,tyres=0,body=type){
  const o=model(g,body,limitPaint(type,color))
  if(tyres)flats(o,type,tyres)
  // B920: wear is smooth (0..3, 3 a wreck); the body shows the nearest whole dent count.
  const dents=Math.min(3,Math.round(wear))
  if(dents>0){
    const crushed=group(o,0,0,-1.69)
    for(let i=0;i<dents;i++){
      const dent=orb(crushed,0x39303e,(i-1)*.52,.864,-.386,.667,.266,.534)
      dent.rotation.z=.31*i
      orb(crushed,0x534b55,i*.11-.26,1.1+i*.36,-.09,.45+i*.14,.55,.55)
    }
    if(dents>=2)box(crushed,ink,0,1,-.177,1.64,.125,1.13).rotation.x=-.42
    if(wear===3){o.scale.y=.68;o.rotation.z=.103}
  }
  // B929: shot rays look these up to spark on the bodywork.
  if(wheelSpots[type]){o.userData.shell=type;shells.add(o)}
  return o
}
// B872: flat tyres. The baked body leans into the flat corners and each flat
// gets a squashed tyre bulging on the road with its rim sunk low. Calling it
// again (a traffic car shot twice) replaces the previous look.
export function flats(o,type,mask){
  const spot=wheelSpots[type]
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
  // Skis with poles at the sides, and a snowboard, under a rider standing on them (B845).
  Ski(o){
    for(const d of [-1,1]){
      box(o,0xd8342c,d*.12,.03,.05,.09,.03,1.7);box(o,0xd8342c,d*.12,.07,-.84,.09,.03,.14).rotation.x=.5
      box(o,white,d*.12,.049,.05,.028,.01,1.69)
      for(const z of [-.56,.63])box(o,ink,d*.12,.056,z,.082,.01,.14).rotation.y=.24
      for(const z of [-.12,.13])box(o,ink,d*.12,.071,z,.106,.056,.084)
      // Grip and basket share the shaft's axis, even when the pole tilts.
      const pole=group(o,d*.46,.62,-.12)
      pole.rotation.x=-.28
      cyl(pole,0xb6c9e0,0,0,0,.026,1.24,.026)
      cyl(pole,ink,0,.53,0,.066,.21,.066)
      cyl(pole,0xe3312d,0,-.55,0,.119,.021,.119)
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
  // A low mid-engined wedge with a rear wing.
  Sport(o,color){
    const stripe=color===white?ink:white
    form(o,color,[[.14,1.8,4.35],[.31,1.99,4.54],[.55,1.99,4.4],[.76,1.85,3.54,.33]],-8)
    form(o,0x214065,[[.72,1.76,2.77,.27],[1.22,1.31,1.25,.36]],-8)
    form(o,color,[[1.19,1.36,1.36,.35],[1.27,1.2,1.13,.37]],-8)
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
  // Tall and upright on big wheels, with roof rails and a spare wheel.
  SUV(o,color){
    form(o,color,[[.4,1.88,4.4],[.56,2,4.55],[1.02,2,4.5],[1.16,1.9,4.3]],-8)
    form(o,glass,[[1.12,1.86,3.3,.42],[1.74,1.64,2.75,.5]],-8)
    form(o,color,[[1.7,1.68,2.85,.5],[1.82,1.56,2.65,.5]],-8)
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
    wheels(o,.93,1.42,.84,4);wipers(o,[1.12,1.86,3.3,.42],[1.74,1.64,2.75,.5])
  },
  // A long, plain estate with the roof carried to the tailgate.
  Estate(o,color){
    form(o,color,[[.22,1.78,4.5],[.4,1.9,4.7],[.76,1.9,4.62],[.92,1.8,4.4]],-8)
    form(o,glass,[[.89,1.77,3.45,.44],[1.4,1.5,2.75,.6]],-8)
    form(o,color,[[1.37,1.53,2.82,.6],[1.46,1.42,2.65,.6]],-8)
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
    wheels(o,.88,1.42,.68,4);wipers(o,[.89,1.77,3.45,.44],[1.4,1.5,2.75,.6])
  }
}
function model(g,type,color){
  const o=group(g)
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
      const logo=sign(stem,'Bolt',side*.048,.105,0,.36,.124,'#00aa71')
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
      box(o,ink,d*.393,1.34,-.56,.184,.111,.061)
      box(o,alloy,d*.393,1.34,-.525,.148,.08,.017)
      cyl(o,ink,d*.375,1.119,-.56,.09,.18,.09).rotation.z=1.57
      box(o,yellow,d*.21,.976,-.674,.08,.08,.083)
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
    return bake(o,'Moto')
  }else if(type==='Van'){
    if(models.has('Van'))return bake(o,'Van')
    const gold=0xffac20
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
    return bake(o,'Van')
  }else if(bodies[type]){
    const key=type+color
    if(!models.has(key))bodies[type](o,color)
    return bake(o,key)
  }else{
    const key='car'+color
    if(models.has(key))return bake(o,key)
    const glass=0x23476c,silver=0xdce9f6
    // Chamfered bodywork, sloping windscreen and rear quarter lights.
    form(o,color,[[.207,1.81,4.27],[.381,1.951,4.49],[.739,1.958,4.42],[.899,1.817,4.17]],-8)
    form(o,glass,[[.884,1.796,2.978,.127],[1.405,1.499,1.734,.201]],-8)
    form(o,color,[[1.383,1.533,1.811,.214],[1.464,1.436,1.686,.206]],-8)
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
    return bake(o,key)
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
