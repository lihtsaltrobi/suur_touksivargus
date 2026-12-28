// B986: Toompuiestee 35 and its frontage, built into tile 0,0 by city.js. The frame is turned by angle;
// local(u,v) gives a world point in it (u to the street, v along it).
import {headingOf} from './facing.js'
import {spot} from './venues.js'
import {pigeon,flee,perch} from './animals.js'
import {group,box,cyl,orb,octavia,tree,sign,ink,white,yellow} from './art.js'
import {figureSteps} from './person-art.js'
import {kitchen} from './errand.js'
import {look,level,storey,under,outline,stall} from './office-rules.js'
import {facade,windows,lobby,officeFloor} from './office-art.js'
import {backWall,outside} from './office-core-art.js'
import {core,well,head} from './office-core-rules.js'
import {post} from './props-rules.js'
import {thing,stand,keep} from './thing-rules.js'
import {solid,inside} from './shapes.js'
import {moving} from './freeze.js'
import {folk} from './folk.js'
import {bossCar} from './bosscar-rules.js'
import {late,finish} from './build-steps.js'
import {forecourt} from './floor-slabs.js'

const angle=-Math.PI/4
export const local=(u,v)=>spot([u,v])
const chair=[-5.3,-6]
export const barber=local(...chair)
// B947: the glass body hangs over the plaza from `under` up. Colliders are its parts beyond the box
// that holds the lobby and the office.
function shellSolids(tile,top){
  const ring=outline(),part=keep=>{
    const line=ring.filter(keep).map(([u,v])=>{const q=local(u,v);return [q.x,q.z]});line.push(line[0])
    const xs=line.map(q=>q[0]),zs=line.map(q=>q[1])
    tile.solids.push({line,base:under,h:top,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})
  }
  part(([,v])=>v>18.2);part(([,v])=>v<-18.2);part(([u,v])=>u<-7&&Math.abs(v)<19.5)
  return tile.solids.at(-1)
}
// B1732: in steps, as the rest of a tile is built (city.js); office() at once.
export const office=(tile,plugins)=>finish(officeSteps(tile,plugins))
export function* officeSteps(tile,plugins){
  const g=group(tile.g,0,0,0,angle)
  // B910: Toompuiestee 35 takes its height from the OSM block under its address point and its
  // palette from the address tags (office, material when mapped).
  const address=tile.addresses.find(a=>a[2]==='Toompuiestee'&&a[3]==='35')
  const block=address&&tile.blocks?.find(b=>inside({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity},address[0],address[1],0))
  const real=look(address,block?.h),{top,stone}=real
  tile.officeTop=top // B1510: the roof the paraglider rental stands on (glider.js)
  // A wall on a floor at height y: drawn in that floor's group, its collider starts just below.
  const floorWall=(host,y)=>(x,z,w,d,h,color)=>{
    if(color!==null)box(host,color,x,h/2,z,w,h,d)
    const p=local(x,z),b=solid(p.x,p.z,w,d,y+h,angle)
    if(y)b.base=y-.3
    tile.solids.push(b)
  }
  const wall=floorWall(g,0)
  // Ground floor stays open from the plaza, with clearance for the camera. Side and back walls
  // run to the roof; the front walls are drawn to the shopfront top, the storeys above are the mass.
  // B1968: the back wall has the openings of the lift and the stairs; whoever is at them walks between walls that have them
  // too (office-core.js), which take the place of these: `behind`.
  const behind=[],add=b=>{tile.solids.push(b);behind.push(b)}
  {const q=local(-7,0);add(solid(q.x,q.z,.4,36,level+storey,angle))}
  backWall(g,stone);outside(g,stone,top)
  const mid=(core.u0+core.u1)/2,shaft=(v0,v1,h,base)=>{const q=local(mid,(v0+v1)/2),b=solid(q.x,q.z,core.u1-core.u0,v1-v0,h,angle);if(base)b.base=base;add(b)}
  shaft(core.v0,core.v1,under+.2);shaft(core.v0,well.v0,top+head,top-.3)
  for(const d of [-1,1]){
    wall(0,d*18,14,.45,level+storey,stone)
    const f=local(6.9,d*9.9)
    tile.solids.push(solid(f.x,f.z,.45,16.2,top,angle))
    box(g,stone,6.9,2,d*9.9,.45,4,16.2)
  }
  yield* windows(g)
  box(g,0xddbfa0,0,.025,0,14,.1,36)
  // Solid storeys: slab mass up to the 3rd floor (it is that floor) and the mass above it.
  add({...solid(0,0,14,36,level,angle),base:4});add({...solid(0,0,14,36,top,angle),base:level+storey})
  const gap=local(6.9,0)
  tile.solids.push({...solid(gap.x,gap.z,.45,3.6,level+storey,angle),base:level-.3})
  yield;yield* facade(g,real,wall)
  // The whole glass body above the street level, as one collider per half so the office floor stays free.
  behind.push(shellSolids(tile,top))
  tile.officeCore={behind,top}
  yield* lobby(g,wall);yield
  const up=group(g,0,level,0)
  yield* officeFloor(up,floorWall(up,level));yield
  kitchen(up,floorWall(up,level));yield
  tile.officeRooms={g,level} // B1828: office-furniture.js furnishes them when somebody is near
  // Lokilind's first chair, where the E prompt is (prompts.js), with mirror, lights and pole; the chair is in office-furniture.js.
  const [u,v]=chair,red=0xc33548
  box(g,ink,-6.69,1.86,v,.13,1.95,1.85)
  box(g,0x88cede,-6.61,1.86,v,.05,1.8,1.69)
  if(late())yield
  box(g,ink,-6.48,.93,v,.54,.11,2.2)
  for(const d of [-1,1])for(let i=0;i<5;i++)orb(g,white,-6.57,1.22+i*.32,v+d*.87,.13,.13,.13)
  if(late())yield
  for(let i=0;i<12;i++)cyl(g,[red,white,0x386ccd,white][i%4],-6.35,1.24+i*.13,v+1.55,.31,.132,.31)
  for(const y of [1.1,2.81])orb(g,ink,-6.35,y,v+1.55,.43,.24,.43)
  if(late())yield
  tile.solids.push(solid(barber.x,barber.z,.85,.96,1.52,angle))
  for(const [i,c] of [0x1183de,ink,white].entries())box(g,c,8.35,7.8-i*.44,-5,2.35,.44,.07)
  cyl(g,ink,7.4,6,-5,.085,4.2,.085)
  if(late())yield
  // Paving, street furniture and vehicles are aligned to the office frontage.
  box(g,0xccc1ba,forecourt.u,forecourt.y,forecourt.v,forecourt.w,forecourt.h,forecourt.d) // B2049
  for(let i=-22;i<24;i+=2)box(g,0xb1ada4,11,.06,i,7,.009,.025)
  for(let i=8;i<15;i+=2)box(g,0xb1ada4,i,.061,0,.026,.008,46)
  for(let i=-21;i<23;i+=7){
    if(late())yield
    box(g,0xe7ded0,14.45,.102,i,.27,.15,6.93)
    if(i===0||i===7)continue
    box(g,0x555663,13.43,.17,i,1.65,.28,1.7)
    tree(g,13.5,.25,i,.92)
  }
  // B1758: the one at 33.4 stood in the middle of the way out of the car park; it is beside it now, and the
  // two northernmost ones stood on the edge of the cycle lane, where the street bends towards the house.
  for(let k=0;k<8;k++){
    if(late())yield
    const z=k===5?29.6:-51.61+17*k,u=[13.2,13.9][k]??15,at=local(u,z),head=local(u+1.95,z),from=g.children.length
    cyl(g,ink,u,2.9,z,.14,5.8,.14)
    box(g,ink,u+.95,5.8,z,2,.14,.15);box(g,white,u+1.95,5.7,z,.98,.14,.5)
    keep(stand(tile,thing('lamp',at.x,0,at.z),g.children.slice(from),post(at.x,at.z,.12,5.8)),tile.lamps,[head.x,5.6,head.z]) // B1384
  }
  // Small street details follow the office frontage and leave the entry clear.
  yield
  sign(g,'KOHV',8.39,2.79,3.77,1.28,.6,'#a82639','#fff1d2')
  box(g,ink,8.39,3.19,3.76,.05,.39,.052)
  sign(g,'Toompuiestee',7.4,2.92,5.25,2.19,.435,'#14549b').rotation.y=Math.PI/2
  for(const z of [-17,-8,8,16]){
    box(g,0x555666,8.15,.36,z,.91,.72,1.57)
    box(g,0x323441,8.15,.719,z,.99,.102,1.66)
    for(let i=-1;i<=1;i++)orb(g,i?0x80982f:0x9bbd35,8.15,.933,z+.44*i,.91,.737,.726)
  }
  if(late())yield
  for(const z of [-18,-11,-4,3,10,17]){
    cyl(g,0x383949,14.06,.491,z,.143,.923,.143)
    cyl(g,white,14.06,.784,z,.151,.117,.151)
  }
  // B1758: two shared scooters and a bicycle by the door; the cars and the motorcycle stand under the columns, none on
  // Toompuiestee. The ids are the old places' (x:z then), so a ride someone has moved is still the same one.
  for(const [id,x,z,a,type,color] of [['v12.65:5',12.65,5,-.85,'Bolt'],['v12.7:-10',12.7,-10,.6,'Bolt'],['v12.9:2.9',12.9,2.9,-.7,'Bike',0xd8352a],
    ...[['v16.71:-2.7','Car'],['v16.71:-14.5','Sport',0xe01f26],['v16.7:8.35','Van'],['v-12:6','Car']].map(([id,type,color],k)=>{const s=stall(k+1);return [id,s.u,s.v,s.a,type,color]}),
    ['v13.1:10.5',1.8,20,Math.PI,'Moto']]){
    tile.rides.push({...local(x,z),a:a+angle,type,id,color})
  }
  // B1479: the boss's bay, the first by the house, with yellow edges and ÜLEMUS on the wall and on the ground (bosscar.js).
  const {u:bu,v:bv}=bossCar
  tile.rides.push({...local(bu,bv),a:bossCar.a+angle,type:bossCar.type,id:bossCar.id,color:bossCar.color})
  for(const d of [-1,1])box(g,yellow,bu,.066,bv+d*1.14,4.7,.014,.1)
  if(late())yield
  sign(g,'ÜLEMUS',bu+3.3,.075,bv,2.1,.46,'#00000000','#ffd23a').rotation.set(-Math.PI/2,0,Math.PI/2) // reads from the lane
  sign(g,'ÜLEMUS',-7.9,2.3,bv,1.5,.44,'#ffd23a','#1a1d24').rotation.y=Math.PI/2
  yield
  const skoda=octavia(g);skoda.position.set(-14,0,-6)
  if(late())yield
  sign(g,'ŠKODA',-14,.65,-3.716,1,.25,'#eff2ee','#131f26')
  yield
  // B1920: he may fall, so he is not frozen with the lot.
  const man=moving(group(g,-14,0,-1)),khb=yield* figureSteps(man,3)
  if(late())yield
  folk(man,{name:'KHB',model:khb,lines:['Ilus Octavia, eks?','Üldiselt ma ei parkinud nii.']})
  sign(man,'KHB',0,2.46,0,1.1,.42,'#202838','#fff',true)
  for(const {manifest:m} of plugins){
    if(late())yield
    // A door marker opens off the office's own walls; markers() draws the rest.
    const [x,z]=m.at
    if(m.door){
      const door=group(g,x-1.42,0,z,Math.PI/2)
      box(door,ink,0,1.35,0,1.85,2.7,.1)
      box(door,0x714587,0,1.29,.07,1.57,2.58,.1)
      box(door,0x9d73bf,0,1.8,.14,1.29,1.17,.045)
      orb(door,yellow,.56,1.1,.19,.16,.16,.16)
      sign(door,m.name.toUpperCase(),0,3.05,.08,2.75,.55,'#46276e','#fff4ba')
      sign(door,'62',0,1.8,.18,.62,.44,'#46276e','#fff4ba')
    }
  }
  // A flock of pigeons on the plaza that scatters when a player walks up.
  const birds=[]
  for(let i=0;i<7;i++){
    const spot=local(8.5+(i*5)%4,5+(i*7)%6)
    birds.push({o:pigeon(tile.dynamic),state:{x:spot.x,z:spot.z},bob:i*.9})
  }
  tile.traffic.push((time,px,pz)=>{
    for(const bird of birds){
      bird.state=flee(bird.state,{x:px,z:pz},time)
      const at=perch(bird.state,time)
      const peck=at.flying?0:Math.abs(Math.sin(time*6+bird.bob))*.02
      bird.o.position.set(at.x,tile.height(at.x,at.z)+at.y+peck,at.z)
      bird.o.userData.fly?.(at.flying,time)
      if(at.flying)bird.o.rotation.y=headingOf(bird.state.x-bird.state.from[0],bird.state.z-bird.state.from[1])
    }
    const {x,z}=birds[0].state;return Math.abs(px-x)>150||Math.abs(pz-z)>150||undefined // B1982: from afar asked now and then only (traffic-turns.js)
  })
}
