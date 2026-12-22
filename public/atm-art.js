// B1753: a cash machine in the street, its front to +z (south): two cheeks in the bank's colour and between them a
// steel cabinet with a sloped screen, a number pad under a hood, the slots for the card, the receipt and the money and
// a header with the bank's name. All of it is one baked mesh of the shared vertex-coloured material (prims-art.js
// bake), the header, the screen and the name at the back one more of the sign atlas (B1706), which is as bright at
// night as by day, so no light is needed.
import {T,group,bake,sign,batch} from './art.js'
import {spot,quadOf,materialOf,hold} from './sign-atlas.js'

const steel=0xa9b3bd,dark=0x1b222b,metal=0xd5dbe0,W=1.02,CHEEK=.07
// Side views as [z, y], round from the back's foot. The cabinet's front: up to the desk, the desk, the screen, the
// header's underside, the header.
const cabinet=[[-.34,0],[.34,0],[.34,.84],[.42,.88],[.2,1.04],[.1,1.52],[.36,1.62],[.36,1.95],[-.34,1.95]]
const cheek=[[-.38,0],[.38,0],[.48,.84],[.48,.94],[.27,1.12],[.2,1.45],[.42,1.58],[.42,2.02],[-.38,2.02]]
// A side view pulled out from x0 to x1.
export function prism(profile,x0,x1){
  const n=profile.length,pos=[],index=[]
  profile.forEach(([z,y],i)=>{
    const [z2,y2]=profile[(i+1)%n],b=pos.length/3
    pos.push(x0,y,z, x1,y,z, x1,y2,z2, x0,y2,z2);index.push(b,b+1,b+2,b,b+2,b+3)
  })
  const faces=T.ShapeUtils.triangulateShape(profile.map(([z,y])=>new T.Vector2(z,y)),[])
  for(const [x,flip] of [[x0,false],[x1,true]]){
    const b=pos.length/3
    for(const [z,y] of profile)pos.push(x,y,z)
    for(const [i,j,k] of faces)index.push(b+i,b+(flip?k:j),b+(flip?j:k))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index)
  return geo
}
const plate=new T.PlaneGeometry(),cube=new T.BoxGeometry()
function put(g,geo,color,x=0,y=0,z=0,w=1,h=1,d=1){
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m
}
// A frame lying on a sloped face of the cabinet, from [z, y] up to [z, y]: x across, y up the slope, z out of it.
function slope(g,[z0,y0],[z1,y1]){
  const f=group(g,0,(y0+y1)/2,(z0+z1)/2);f.rotation.x=-Math.atan2(z0-z1,y1-y0);return f
}
const menu=['Sularaha välja','Sularaha sisse','Kontojääk']
// The idle screen: the greeting and the menu's rows, as the game's own screen shows them.
const idle=(c,w,h)=>{
  c.textBaseline='middle';c.textAlign='center';c.font='900 '+h*.15+'px DM, Arial';c.fillText('Tere tulemast!',w/2,h*.17,w*.9)
  c.fillRect(w*.08,h*.29,w*.84,Math.max(1,h*.015))
  c.textAlign='left';c.font='800 '+h*.11+'px DM, Arial';menu.forEach((t,i)=>c.fillText(t,w*.08,h*(.42+i*.19),w*.8))
}
function screen(g,x,y,z,w,h){
  const back='#0d3f8f',ink='#ffffff',W=Math.round(w*330),H=Math.round(h*330)
  const s=spot('atm idle',W,H,(c,w,h,mono)=>{if(!mono){c.fillStyle=back;c.fillRect(0,0,w,h)}c.fillStyle=mono?'#fff':ink;idle(c,w,h)},{back,ink})
  const m=new T.Mesh(quadOf(s),materialOf(s));hold(m,[s]);m.position.set(x,y,z);m.scale.set(w,h,1);g.add(m)
}
export function body(color){
  const g=new T.Group(),half=W/2
  put(g,prism(cabinet,-half,half),steel)
  put(g,prism(cheek,-half-CHEEK,-half),color);put(g,prism(cheek,half,half+CHEEK),color)
  // The screen's dark frame with four keys at each side of it.
  const face=slope(g,cabinet[4],cabinet[5])
  put(face,plate,dark,0,.01,.004,.74,.44)
  for(const x of [-.32,.32])for(let i=0;i<4;i++)put(face,plate,metal,x,.09-i*.088,.01,.055,.05)
  // The desk: the number pad on the left with its hood, the card's and the receipt's slots on the right.
  const desk=slope(g,cabinet[3],cabinet[4])
  put(desk,plate,dark,-.2,0,.004,.42,.24)
  const fix=[0xd8433b,0xf0c33c,0x35b05a]
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    if(j===3&&i!==1)continue
    put(desk,plate,i===3?fix[j]:metal,-.35+i*.085+(i===3?.03:0),.083-j*.055,.012,i===3?.1:.07,.042)
  }
  put(desk,cube,steel,-.2,.115,.075,.46,.02,.15);for(const x of [-.42,.02])put(desk,cube,steel,x,.02,.045,.02,.2,.09)
  for(const [y,w] of [[.06,.2],[-.06,.24]]){put(desk,cube,metal,.27,y,.01,w+.05,.07,.03);put(desk,plate,dark,.27,y,.027,w,.022)}
  // The money comes out at the front, under the desk.
  put(g,cube,metal,0,.68,.35,.66,.15,.05);put(g,plate,dark,0,.68,.377,.56,.06)
  put(g,plate,color,0,.3,.343,W*.94,.12)
  return g
}
// Adds the machine of bank b to g: a group with two meshes.
export function cashMachine(g,b){
  const near=group(g),color=parseInt(b.color.slice(1),16)
  near.add(bake(body(color),'atm'+b.id))
  const signs=group(near)
  sign(signs,b.name,0,1.785,.366,W*.96,.26,b.color)
  const back=sign(signs,b.name,0,1.6,-.346,W*.96,.26,b.color);back.rotation.y=Math.PI
  const face=slope(signs,cabinet[4],cabinet[5]);screen(face,0,.01,.012,.54,.4)
  batch(signs) // one mesh, as they are on one page of the atlas
  return near
}
