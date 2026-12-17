// B910: Toompuiestee 35 drawn in the office frame of city.js (u to the street, v along it):
// the facade from the tile's building data, the Lokilind salon on street level, the lobby
// stairwell and the Industry62 floor on the 3rd floor. wall(u,v,w,d,h,color) also adds a collider.
import {T,group,box,cyl,orb,sign,ink,white,yellow} from './art.js'
import {level,storey,stair,salon} from './office-rules.js'
import {shell,parking,lettering} from './office-shell.js'

const pink=0xc2457f,berry='#7a1f4d'
// The glass body (office-shell.js) around the floors one can enter; the 3rd floor is open to the
// street behind a see-through pane.
export function facade(g,real,wall){
  const {stone,floors}=real,last=floors.at(-1)
  box(g,stone,0,(4+level)/2,0,13.9,level-4,36)
  box(g,stone,-1.8,(level+storey+last)/2,0,10.3,last-level-storey,36);box(g,stone,5.1,level+storey+.1,0,3.7,.2,36)
  shell(g,real);parking(g,wall);lettering(g)
  // 3rd floor: sill and lintel inside the open storey, the pane between them.
  box(g,stone,6.95,level+.4,0,.3,.8,36);box(g,stone,6.95,level+(2.75+storey)/2,0,.3,storey-2.75,36)
  const pane=new T.Mesh(new T.BoxGeometry(.05,1.95,35.6),new T.MeshStandardMaterial({color:0xa8cde6,transparent:true,opacity:.28,roughness:.1,depthWrite:false}))
  pane.position.set(7.02,level+1.775,0);pane.userData.own=true;g.add(pane)
  // Entrance: canopy with the address, a lit underside, door frame and plates either side.
  box(g,ink,8.1,3.8,0,2.9,.3,7.5);box(g,0xfff1c4,8.1,3.63,0,2.5,.04,6.8)
  sign(g,'TOOMPUIESTEE 35',9.57,3.85,0,7.2,1,'#14549b').rotation.y=Math.PI/2
  sign(g,'35',8.4,4.75,0,1.4,1.1,'#14549b').rotation.y=Math.PI/2
  sign(g,'35',7.95,3.8,3.77,2.58,.38,'#151e2f')
  for(const d of [-1,1])box(g,ink,7,1.6,d*1.86,.36,3.2,.14)
  box(g,ink,7,3.28,0,.36,.16,3.86)
  sign(g,'35',7.14,2.75,2.5,.56,.56,'#14549b').rotation.y=Math.PI/2
  sign(g,'Industry62 · 3. korrus',7.14,1.75,2.5,1.15,.28,'#151e2f').rotation.y=Math.PI/2
  sign(g,salon.name+' · 0. korrus',7.14,1.75,-2.5,1.15,.28,berry,'#ffe9f2').rotation.y=Math.PI/2
  sign(g,salon.name.toUpperCase()+' · JUUKSUR',7.52,4.55,-10.4,6.2,.6,berry,'#ffe9f2').rotation.y=Math.PI/2
}
// Shop windows on the frontage: goods on the lobby side, styled heads on the salon side.
export function windows(g){
  for(const d of [-1,1])for(let i=4.4;i<18;i+=2.9){
    const z=d*i,hair=d<0
    box(g,ink,7.15,1.95,z,.105,2.77,2.39)
    box(g,0x364058,7.22,1.95,z,.055,2.58,2.24)
    box(g,hair?0x9c6b8a:0x6a839c,7.26,2.96,z,.045,.58,2.2)
    box(g,0xffd697,7.26,2.28,z,.032,.104,1.13)
    box(g,0x976048,7.26,1.09,z,.043,.31,2.1)
    if(hair)for(let j=0;j<3;j++){
      cyl(g,white,7.27,1.35,z-.6+j*.6,.08,.22,.08);orb(g,0xe8c4a8,7.27,1.6,z-.6+j*.6,.2,.26,.2)
      orb(g,[0xb52f7a,0x2b1b12,0xf0d26a][j],7.25,1.7,z-.6+j*.6,.24,.18,.23)
    }else for(let j=0;j<7;j++){
      const s=z-.86+j*.28
      box(g,j%2?0xdec299:0xef9063,7.26,1.41,s,.039,.27+j%3*.08,.14)
      box(g,ink,7.268,1.59+j%3*.04,s,.039,.062,.13)
    }
    box(g,ink,7.297,1.95,z,.09,2.71,.085)
    box(g,white,7.22,.55,z,.31,.16,2.61)
    if(i<7)continue
    box(g,hair?pink:0xc53345,7.92,3.54,z,1.58,.129,2.91).rotation.z=-.24
    box(g,hair?0x8a2d5a:0x9c2735,8.675,3.27,z,.098,.225,2.91)
  }
}
function door(g,y,v,label,face=0x8f9aa6){
  const d=group(g,-6.72,y,v,Math.PI/2)
  box(d,ink,0,1.35,0,1.85,2.7,.1)
  box(d,face,0,1.29,.07,1.57,2.58,.1)
  box(d,0xc7dbe8,0,1.85,.14,.9,.7,.04)
  orb(d,white,.56,1.1,.19,.14,.14,.14)
  sign(d,label,0,3.05,.08,2.5,.5,'#2a3444','#ffffff')
  return d
}
// Street level: the lobby with the stairwell door and the floor board, and the salon behind a
// low partition. The salon chair itself (and its collider) stays in city.js with `barber`.
export function lobby(g,wall){
  door(g,0,stair.v,'TREPIKODA')
  sign(g,'0 · '+salon.name+' juuksur',-6.74,2.05,3.9,1.7,.3,berry,'#ffe9f2').rotation.y=Math.PI/2
  sign(g,'3 · Industry62',-6.74,1.65,3.9,1.7,.3,'#151e2f').rotation.y=Math.PI/2
  box(g,0x5a6673,-6.78,1.4,12.5,.12,1.1,2.4) // mailboxes
  for(let i=0;i<6;i++)box(g,0xd2d6db,-6.7,1.1+(i%3)*.3,11.7+Math.floor(i/3)*1.2+.2,.03,.22,.9)
  wall(-1,10,3.6,.9,.45,0x3d4b5c);box(g,0x6e8aa3,-1,.6,10,3.4,.2,.75) // bench
  cyl(g,0x6b4a33,3.5,.35,15.5,.7,.7,.7);orb(g,0x4d8a3c,3.5,1.3,15.5,1.3,1.5,1.3)
  // Salon: partition, second station, wash basin, reception and a waiting sofa.
  wall(-3,-2.3,8,.15,1.1,0xe3c3d1)
  sign(g,salon.name.toUpperCase(),-3,1.45,-2.21,2.6,.5,berry,'#ffe9f2')
  sign(g,salon.name.toUpperCase()+' · juuksur',-6.73,3.04,salon.v,3.55,.69,berry,'#ffe9f2').rotation.y=Math.PI/2
  box(g,ink,-6.69,1.86,-10.6,.13,1.95,1.85);box(g,0x88cede,-6.61,1.86,-10.6,.05,1.8,1.69)
  wall(-5.3,-10.6,.85,.96,.9,pink);box(g,pink,-4.94,1.2,-10.6,.17,.82,.92).rotation.z=-.12
  wall(-6.3,-14.6,.9,1.2,.9,white);box(g,0xc9d6df,-6.3,.95,-14.6,.6,.08,.8)
  wall(1.8,-15.4,2.6,.8,1.05,0x7a1f4d);box(g,white,1.8,1.1,-15.4,2.8,.06,1)
  sign(g,'Soeng · €'+salon.fee,1.8,1.55,-14.95,1.4,.36,berry,'#ffe9f2')
  wall(4.6,-17.2,3,.8,.5,0x9c6b8a);box(g,0x9c6b8a,4.6,.85,-17.5,3,.6,.2)
  for(let i=0;i<4;i++)for(let j=0;j<5;j++)cyl(g,[pink,white,0x2f7fd6,yellow][(i+j)%4],-3+j*.4,.9+i*.42,-17.65,.14,.3,.14)
  box(g,0x6b4a33,-2.2,1.5,-17.7,2.3,1.9,.2)
}
// The 3rd floor, drawn in `up` (a group at y=level): carpet, lights, the desks moved up from
// street level, the stairwell door, a coffee corner and the welcome sign.
export function officeFloor(up,wall){
  box(up,0x55657a,0,.02,0,13.4,.04,35.4)
  for(let v=-15;v<16;v+=6)box(up,0xfff6dc,-.5,storey-.05,v,6,.05,.5)
  door(up,0,stair.v,'TREPIKODA · 3. korrus')
  for(const d of [-1,1])for(let i=4;i<17;i+=4){
    wall(-1,d*i,3,1,.86,0xb87f53)
    const desk=group(up,-1,0,d*i,d>0?Math.PI:0)
    box(desk,ink,0,.946,0,.08,.181,.07)
    box(desk,ink,0,.879,0,.41,.035,.28)
    box(up,ink,-1,1.35,d*i,1,.72,.15)
    box(up,0x64ced7,-1,1.35,d*i-d*.08,.92,.62,.03)
    if(d>0&&i===16){
      // B1056: Kadri's own place (cider.js seats her): an office chair, a keyboard, a mug, papers and a plant.
      cyl(up,0x2b313b,-1,.08,14.9,.62,.06,.62);cyl(up,0x8b96a3,-1,.27,14.9,.09,.36,.09)
      box(up,0x345169,-1,.47,14.9,.6,.1,.56);box(up,0x345169,-1,.92,14.6,.56,.62,.08)
      box(up,0x2b313b,-1,.875,15.68,.62,.03,.2);for(const k of [0,1,2])box(up,0xc9d3dc,-1,.893,15.62+k*.06,.56,.012,.04)
      cyl(up,0xc0392b,-.42,.92,15.75,.1,.12,.1);box(up,0xfff9e9,-1.75,.875,15.75,.3,.03,.4)
      cyl(up,0xb5643c,-2.2,.95,16.1,.2,.18,.2);orb(up,0x437a38,-2.2,1.18,16.1,.36,.4,.36)
      continue
    }
    for(let j=0;j<4;j++)box(desk,j===1?yellow:white,-.16,1.503-j*.091,.099,.465-j*.07,.027,.011)
    box(desk,0x33455a,0,.882,.324,.624,.038,.199)
    for(const z of [.277,.326,.376])box(desk,0xccd6e0,0,.903,z,.559,.01,.034)
    orb(desk,ink,.451,.896,.328,.105,.067,.145)
    cyl(desk,i%8?yellow:0xd85446,-.727,.943,.208,.129,.162,.129)
    cyl(desk,0x502e20,-.727,1.025,.208,.101,.008,.101)
    cyl(desk,ink,0,.25,1,.087,.407,.087)
    box(desk,0x345169,0,.492,1,.612,.112,.573)
    box(desk,0x345169,0,.8,1.264,.592,.637,.105).rotation.x=.099
    for(const s of [-1,1]){
      box(desk,ink,s*.31,.602,1,.046,.232,.054)
      box(desk,ink,s*.31,.735,1,.071,.057,.363)
      box(desk,ink,0,.103,1,.703,.059,.072).rotation.y=s*.78
      for(const q of [-1,1])box(desk,ink,s*.238,.076,1+q*.238,.068,.075,.075)
    }
  }
  wall(-6.5,-3,.9,1.6,.95,0x6b4a33)
  box(up,0x30343c,-6.55,1.3,-3.3,.5,.7,.45);box(up,0xc0392b,-6.3,1.45,-3.3,.04,.12,.3)
  sign(up,'KOHV',-6.74,2.1,-3,1,.36,'#a82639','#fff1d2').rotation.y=Math.PI/2
  sign(up,'Tere, Tallinn!',-6.75,2,-9.5,5,1,'#117468').rotation.y=Math.PI/2
  sign(up,'Industry62',-6.75,2.1,7,3.2,.7,'#151e2f').rotation.y=Math.PI/2
}
