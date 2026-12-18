// B986: Toompuiestee 35 and its frontage, built into tile 0,0 by city.js. The frame is turned by angle;
// local(u,v) gives a world point in it (u to the street, v along it).
import {spot} from './venues.js'
import {pigeon,flee,perch} from './animals.js'
import {group,box,cyl,orb,octavia,tree,sign,ink,white,yellow,figure} from './art.js'
import {kitchen} from './errand.js'
import {look,level,storey,under,outline} from './office-rules.js'
import {facade,windows,lobby,officeFloor} from './office-art.js'
import {post} from './props-rules.js'
import {thing,stand,keep} from './thing-rules.js'
import {solid,inside} from './shapes.js'
import {bossCar} from './bosscar-rules.js'

const angle=-Math.PI/4
export const local=(u,v)=>spot([u,v])
const chair=[-5.3,-6]
export const barber=local(...chair)
export const station={...local(13.6,-36),a:-3*Math.PI/4,y:.1}
// B947: the glass body hangs over the plaza from `under` up. Colliders are its parts beyond the box
// that holds the lobby and the office.
function shellSolids(tile,top){
  const ring=outline(),part=keep=>{
    const line=ring.filter(keep).map(([u,v])=>{const q=local(u,v);return [q.x,q.z]});line.push(line[0])
    const xs=line.map(q=>q[0]),zs=line.map(q=>q[1])
    tile.solids.push({line,base:under,h:top,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)})
  }
  part(([,v])=>v>18.2);part(([,v])=>v<-18.2);part(([u,v])=>u<-7&&Math.abs(v)<19.5)
}
export function office(tile,plugins){
  const g=group(tile.g,0,0,0,angle)
  // B910: Toompuiestee 35 takes its height from the OSM block under its address point and its
  // palette from the address tags (office, material when mapped).
  const address=tile.addresses.find(a=>a[2]==='Toompuiestee'&&a[3]==='35')
  const block=address&&tile.blocks?.find(b=>inside({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity},address[0],address[1],0))
  const real=look(address,block?.h),{top,stone}=real
  tile.officeTop=top // B1510: the roof the paraglider rental stands on (glider.js)
  // A wall on a floor at height y: drawn in that floor's group, its collider starts just below.
  const floorWall=(host,y)=>(x,z,w,d,h,color)=>{
    box(host,color,x,h/2,z,w,h,d)
    const p=local(x,z),b=solid(p.x,p.z,w,d,y+h,angle)
    if(y)b.base=y-.3
    tile.solids.push(b)
  }
  const wall=floorWall(g,0)
  // Ground floor stays open from the plaza, with clearance for the camera. Side and back walls
  // run to the roof; the front walls are drawn to the shopfront top, the storeys above are the mass.
  wall(-7,0,.4,36,level+storey,stone)
  for(const d of [-1,1]){
    wall(0,d*18,14,.45,level+storey,stone)
    const f=local(6.9,d*9.9)
    tile.solids.push(solid(f.x,f.z,.45,16.2,top,angle))
    box(g,stone,6.9,2,d*9.9,.45,4,16.2)
  }
  windows(g)
  box(g,0xddbfa0,0,.025,0,14,.1,36)
  // Solid storeys: slab mass up to the 3rd floor (it is that floor) and the mass above it.
  tile.solids.push({...solid(0,0,14,36,level,angle),base:4},{...solid(0,0,14,36,top,angle),base:level+storey})
  const gap=local(6.9,0)
  tile.solids.push({...solid(gap.x,gap.z,.45,3.6,level+storey,angle),base:level-.3})
  facade(g,real,wall)
  // The whole glass body above the street level, as one collider per half so the office floor stays free.
  shellSolids(tile,top)
  lobby(g,wall)
  const up=group(g,0,level,0)
  officeFloor(up,floorWall(up,level))
  kitchen(up,floorWall(up,level))
  // Lokilind's first chair, where the E prompt is (prompts.js), with mirror, lights and pole.
  const [u,v]=chair,red=0xc33548
  box(g,ink,-6.69,1.86,v,.13,1.95,1.85)
  box(g,0x88cede,-6.61,1.86,v,.05,1.8,1.69)
  box(g,ink,-6.48,.93,v,.54,.11,2.2)
  for(const d of [-1,1])for(let i=0;i<5;i++)orb(g,white,-6.57,1.22+i*.32,v+d*.87,.13,.13,.13)
  for(let i=0;i<12;i++)cyl(g,[red,white,0x386ccd,white][i%4],-6.35,1.24+i*.13,v+1.55,.31,.132,.31)
  for(const y of [1.1,2.81])orb(g,ink,-6.35,y,v+1.55,.43,.24,.43)
  cyl(g,ink,u,.17,v,.95,.15,.95)
  cyl(g,white,u,.46,v,.24,.58,.24)
  box(g,red,u,.71,v,.85,.21,.96)
  tile.solids.push(solid(barber.x,barber.z,.85,.96,1.52,angle))
  box(g,red,u+.36,1.11,v,.17,.82,.92).rotation.z=-.12
  for(const d of [-1,1])box(g,ink,u,.93,v+d*.46,.74,.15,.12)
  for(const [i,c] of [0x1183de,ink,white].entries())box(g,c,8.35,7.8-i*.44,-5,2.35,.44,.07)
  cyl(g,ink,7.4,6,-5,.085,4.2,.085)
  // Paving, street furniture and vehicles are aligned to the office frontage.
  box(g,0xccc1ba,10,.012,0,9,.09,47)
  for(let i=-22;i<24;i+=2)box(g,0xb1ada4,11,.06,i,7,.009,.025)
  for(let i=8;i<15;i+=2)box(g,0xb1ada4,i,.061,0,.026,.008,46)
  for(let i=-21;i<23;i+=7){
    box(g,0xe7ded0,14.45,.102,i,.27,.15,6.93)
    if(i===0||i===7)continue
    box(g,0x555663,13.43,.17,i,1.65,.28,1.7)
    tree(g,13.5,.25,i,.92)
  }
  for(let z=-51.61;z<80;z+=17){
    const at=local(15,z),head=local(16.95,z),from=g.children.length
    cyl(g,ink,15,2.9,z,.14,5.8,.14)
    box(g,ink,15.95,5.8,z,2,.14,.15);box(g,white,16.95,5.7,z,.98,.14,.5)
    // The lamp at the crossing carries the traffic light.
    if(Math.abs(z+.61)<.1){
      box(g,ink,15,4.521,-.407,.426,1.182,.367)
      for(let i=0;i<3;i++)cyl(g,[0x823737,0x976333,0x18f5a1][i],15,4.86-i*.331,-.192,.249,.078,.249).rotation.x=Math.PI/2
    }
    keep(stand(tile,thing('lamp',at.x,0,at.z),g.children.slice(from),post(at.x,at.z,.12,5.8)),tile.lamps,[head.x,5.6,head.z]) // B1384
  }
  box(g,0x535363,16.33,.012,0,3.65,.084,36)
  for(let i=-16;i<17;i+=6)box(g,0xf5ebca,16.24,.061,i-2,3.32,.014,.089)
  for(let i=0;i<10;i++)box(g,white,15.1+i*.831,.097,-11,.444,.013,2.25)
  // Small street details follow the office frontage and leave the entry clear.
  sign(g,'KOHV',8.39,2.79,3.77,1.28,.6,'#a82639','#fff1d2')
  box(g,ink,8.39,3.19,3.76,.05,.39,.052)
  sign(g,'Toompuiestee',7.4,2.92,5.25,2.19,.435,'#14549b').rotation.y=Math.PI/2
  for(const z of [-17,-8,8,16]){
    box(g,0x555666,8.15,.36,z,.91,.72,1.57)
    box(g,0x323441,8.15,.719,z,.99,.102,1.66)
    for(let i=-1;i<=1;i++)orb(g,i?0x80982f:0x9bbd35,8.15,.933,z+.44*i,.91,.737,.726)
  }
  for(const z of [-18,-11,-4,3,10,17]){
    cyl(g,0x383949,14.06,.491,z,.143,.923,.143)
    cyl(g,white,14.06,.784,z,.151,.117,.151)
  }
  for(const [x,z,a,type,color] of [[12.65,5,-.85,'Bolt'],[12.7,-10,.6,'Bolt'],[12.9,2.9,-.7,'Bike',0xd8352a],[12.5,-7.4,.15,'Skate',0x2f9c95],[12.5,-6.2,-.1,'Solo',0x3a6ea5],[16.71,-2.7,0,'Car'],[-12,6,1.57,'Car'],[13.1,10.5,1.2,'Moto'],[16.7,8.35,0,'Van'],[16.71,-14.5,0,'Sport',0xe01f26]]){
    const p=local(x,z)
    tile.rides.push({...p,a:a+angle,type,id:'v'+x+':'+z,color})
  }
  // B1479: the boss's bay nearest the door, yellow, with ÜLEMUS on the kerb post and on the paving (bosscar.js).
  const {u:bu,v:bv}=bossCar
  tile.rides.push({...local(bu,bv),a:angle,type:bossCar.type,id:bossCar.id,color:bossCar.color})
  for(const v of [bv-2.95,bv+2.75])box(g,yellow,16.24,.063,v,3.32,.014,.12)
  box(g,yellow,17.95,.063,bv-.1,.12,.014,5.7)
  sign(g,'ÜLEMUS',15.1,.072,bv-.1,2.4,.5,'#00000000','#ffd23a').rotation.set(-Math.PI/2,0,-Math.PI/2) // reads from the door
  cyl(g,0x8a8f98,14.75,.75,bv-2.45,.07,1.5,.07)
  box(g,ink,14.75,1.6,bv-2.45,.04,.36,1.04)
  for(const d of [-1,1])sign(g,'ÜLEMUS',14.75+d*.025,1.6,bv-2.45,.96,.3,'#ffd23a','#1a1d24').rotation.y=d*Math.PI/2
  const skoda=octavia(g);skoda.position.set(-14,0,-6)
  sign(g,'ŠKODA',-14,.65,-3.716,1,.25,'#eff2ee','#131f26')
  const khb=figure(g,3);khb.position.set(-14,0,-1)
  sign(g,'KHB',-14,2.46,-1,1.1,.42,'#202838','#fff',true)
  // The police station past the last marker. An arrested player wakes up at its door.
  wall(9,-36,6,8,4.2,0x3b4a66)
  box(g,0x2b3650,9,4.35,-36,6.6,.3,8.6)
  orb(g,0x3d8bff,9,4.8,-36,.5,.6,.5)
  sign(g,'POLITSEI',12.05,2.6,-36,3.4,.7,'#1851a9','#ffffff').rotation.y=Math.PI/2
  box(g,0x1d2436,12.05,.95,-36,.1,1.9,1.1)
  for(const {manifest:m} of plugins){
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
  // Open workshop bay off the office drive, centred on local (20,-24).
  box(g,0x344452,20,.05,-24,5.8,.11,7)
  for(const d of [-1,1]){
    box(g,0xffc635,20+d*2.7,.12,-24,.16,.03,6.6)
    box(g,0x20696d,20+d*2.7,1.9,-24,.27,3.8,.3)
  }
  box(g,0x163346,20,3.8,-24,5.9,.4,3.2)
  sign(g,'TURBO 62',20,3.67,-22.36,4.1,.96,'#12605a','#ffda52')
  sign(g,'TURBO 62',20,3.67,-25.64,4.1,.96,'#12605a','#ffda52').rotation.y=Math.PI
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
      if(at.flying)bird.o.rotation.y=Math.atan2(bird.state.x-bird.state.from[0],bird.state.z-bird.state.from[1])+Math.PI
    }
  })
}
