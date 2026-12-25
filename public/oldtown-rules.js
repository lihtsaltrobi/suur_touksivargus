// B1012: Tallinn's old town from the national 3D building data (LoD2): real gables, spires and wall
// towers. Pure geometry here, tested in oldtown.test.mjs; oldtown.js draws it.
// server/oldtown.json.gz is made by tools/pack-oldtown.mjs.

import {air} from './wind-rules.js'

// The walled town and Toompea, in game metres: from the Great Coast Gate clockwise round the walls.
export const ring=[[886,-526],[1013,-349],[996,220],[851,388],[653,469],[398,483],[187,385],[55,252],[87,74],[239,-51],[294,-129],[406,-297],[602,-500],[772,-580]]
const bounds=l=>l.reduce((b,[x,z])=>[Math.min(b[0],x),Math.max(b[1],x),Math.min(b[2],z),Math.max(b[3],z)],[Infinity,-Infinity,Infinity,-Infinity])
const inside=(l,b)=>(x,z)=>{
  if(x<b[0]||x>b[1]||z<b[2]||z>b[3])return false
  let hit=false
  for(let i=0,j=l.length-1;i<l.length;j=i++){
    const [a,c]=l[i],[e,d]=l[j]
    if((c>z)!==(d>z)&&x<(e-a)*(z-c)/(d-c)+a)hit=!hit
  }
  return hit
}
const box=bounds(ring)
export const inOldTown=inside(ring,box)
// B1477: Toompea with its bastions down to Falgi tee and the wall that joins the lower town. Its walls stand
// on the bank with no tall tower near, so the pack tool lays them here without one. Wall pieces only.
export const toompea=[[446,-40],[446,12],[360,30],[340,300],[310,330],[300,560],[90,570],[40,450],[-25,265],[0,225],[110,200],[150,140],[200,60],[300,-40]]
export const onToompea=inside(toompea,bounds(toompea))
// Whether the 300 m tile (i,j) can hold a house of the old town.
const walled=bounds([...ring,...toompea])
export const oldTile=(i,j)=>i*300+150>walled[0]&&i*300-150<walled[1]&&j*300+150>walled[2]&&j*300-150<walled[3]
export const kinds={house:0,church:1,fort:2,hall:3}
// What covers the roofs: red tiles, green copper, dark metal, grey felt on the flat ones.
export const covers={tiles:0,copper:1,metal:2,flat:3}

// The laser data turns a thin spire into a block. The pack tool cuts each tower off at `cut` metres
// above the house's lowest floor, within `clear` metres of it, and oldtown.js turns the real outline on
// top: [height, radius] from the cut up. `stone` is a shaft below it. Heights from OpenStreetMap.
const onion=(x,z,at,r,top)=>({x,z,cut:at,clear:r*1.35,cover:2,cross:top,outline:[[at,r*.8],[at+r*.2,r],[at+r*.6,r*1.06],[at+r*1.1,r*.8],[at+r*1.5,r*.42],[at+r*1.9,r*.16],[at+r*2.2,.06]]})
export const spires=[
  {name:'Oleviste',x:741.9,z:-327.7,cut:59,clear:11,cover:1,outline:[[59,7.6],[67,5.4],[84,3.5],[123.8,.05]]},
  ...[[748.1,-321.8],[736.7,-321.9],[736.8,-334.7],[748.2,-334.7]].map(([x,z])=>({x,z,cover:1,outline:[[58.5,1.7],[70,.05]]})),
  {name:'Niguliste',x:459.4,z:279.5,cut:57,clear:12,cover:2,outline:[[57,8],[59,8.3],[62,7.2],[64,5],[65,3.6],[72,3.6],[73,4.3],[76,3.5],[78,2.2],[79,1.6],[84,1.6],[85,2.1],[88,1.2],[105,.05]]},
  {name:'Toomkirik',x:255.3,z:153.6,cut:34,clear:9,cover:2,outline:[[34,6],[37,5.4],[40,4.6],[43,2.6],[44,1.9],[50,1.9],[51,2.5],[53,2],[55,1.1],[69,.05]]},
  {name:'Raekoda',x:643.4,z:162,cover:2,toomas:true,stone:[[8,2.2],[30,2.2],[30.6,2.9],[33,2.9],[33,2],[42,2]],outline:[[42,2.4],[43.5,2.8],[45.5,2],[46.5,1.2],[51,1.2],[52,1.6],[54,.8],[64,.05]]},
  {name:'Pühavaimu',x:640.9,z:40.9,cover:2,stone:[[12,1.9],[25,1.9]],outline:[[25,2.3],[27,2.4],[29,1.4],[30,1],[32,1],[33,1.3],[35,.3],[40,.05]]},
  {name:'Nevski',...onion(290.1,300.9,39.5,5.4,58)},
  ...[[285.2,312.4],[301.6,306.2],[295.6,289.9],[278.8,295.9]].map(([x,z])=>onion(x,z,31.5,3.1,41.5)),
  // Pikk Hermann itself is drawn by flag.js.
  {name:'Hermann',x:153.75,z:367.67,cut:17,clear:8.5},
]
// B1472: Vana Toomas, the old guard with his flag on the Town Hall's spire, as a flat copper vane. Outlines
// in metres, x along the vane (the flag trails to +x), y up from his boots; he is 1.75 m, the flag 2.3 m.
const ring8=(x,y,r)=>Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4)*r,y+Math.sin(i*Math.PI/4)*r*1.15])
export const toomas={
  spindle:.3, // from the gilt ball up to his boots
  parts:[
    [[-.2,0],[-.06,0],[-.02,.62],[-.15,.62]],[[.05,0],[.2,0],[.1,.62],[-.02,.62]], // legs and boots
    [[-.25,.52],[.23,.52],[.16,1.38],[-.17,1.38]], // the flared coat
    ring8(0,1.5,.11),[[-.21,1.58],[.21,1.58],[.21,1.63],[-.21,1.63]],[[-.1,1.62],[.1,1.62],[.08,1.75],[-.08,1.75]], // head and hat
    [[-.12,1.68],[-.05,1.7],[-.3,1.95],[-.33,1.9]], // the plume
    [[.1,1.32],[.16,1.36],[.37,1.14],[.33,1.08]], // the arm out to the staff
    [[-.14,.96],[-.1,.93],[-.44,.6],[-.47,.63]], // the sword at his hip
    [[.33,.04],[.37,.04],[.37,2.32],[.33,2.32]], // the staff
    [[.37,2.28],[1.08,2.2],[.95,2.01],[1.08,1.82],[.37,1.76]], // the swallow-tailed flag
  ]
}
// Where his boots stand: on the gilt ball at the spire's tip (oldtown.js puts its top at top+.4).
export const toomasAt=s=>({x:s.x,z:s.z,y:s.outline.at(-1)[0]+.4+toomas.spindle})
// The way he turns, radians about y: the flag downwind of the city's one wind (the trees' gust, wind-rules.js),
// swinging slowly, more when it blows harder. t: wind time in seconds, power: 0 to about 2.
export const toomasTurn=(t,power,way=air)=>Math.atan2(-way.z,way.x)+(.1+.12*power)*Math.sin(t*.23)+.04*power*Math.sin(t*1.7)

// One packed house: [kind, colour or -1, x, floor, z, outlines, holes, walls, gables, roofs]. x and z are
// game metres, floor is metres above sea level; the lists are decimetres from that point.
//   walls   [ax,az,bx,bz,low,high,blind, …] upright rectangles; blind ones are fire walls above a neighbour
//   gables  [x,y,z ×3, …] wall triangles above and between them
//   roofs   [cover, x,y,z ×3, …]
export function unpack([kind,colour,ox,floor,oz,lines,holes,walls,gables,roofs]){
  const ringOf=f=>{const l=[];for(let i=0;i<f.length;i+=2)l.push([ox+f[i]/10,oz+f[i+1]/10]);l.push([...l[0]]);return l}
  return {kind,colour,top:roofs.reduce((m,v,i)=>i%10%3===2?Math.max(m,v):m,0)/10,x:ox,z:oz,floor,walls,gables,roofs,
    blocks:lines.map((f,i)=>({line:ringOf(f),holes:(holes[i]||[]).map(ringOf)})).map(b=>b.holes.length?b:{line:b.line})}
}
// B1477: a piece of the town wall on a bank stands on the low side and rises at least 1.2 m over the high
// side, so it neither floats nor sinks into the slope. rise: metres from the lowest corner to the highest.
export function lift(house,rise){
  const base=house.base??={walls:house.walls,gables:house.gables,roofs:house.roofs,top:house.top}
  const up=Math.max(0,Math.round(rise*10)+12-Math.min(...base.walls.filter((_,i)=>i%7===5)))
  house.walls=base.walls.map((v,i)=>i%7===5?v+up:v)
  house.gables=base.gables.map((v,i)=>i%3===1?v+up:v)
  house.roofs=base.roofs.map((v,i)=>i%10&&i%10%3===2?v+up:v)
  house.top=base.top+up/10
  return house
}
// The roof's height above the lowest floor at a point, or undefined beside the roof.
export function roofHeight(house){
  const {x:ox,z:oz,roofs}=house,list=[]
  for(let i=0;i<roofs.length;i+=10){
    const [a,b,c,d,e,f,g,h,k]=roofs.slice(i+1,i+10).map(v=>v/10)
    const det=(f-k)*(a-g)+(g-d)*(c-k)
    if(Math.abs(det)<1e-6)continue
    list.push({a,b,c,d,e,f,g,h,k,det,x0:Math.min(a,d,g)-.05,x1:Math.max(a,d,g)+.05,z0:Math.min(c,f,k)-.05,z1:Math.max(c,f,k)+.05})
  }
  return (X,Z)=>{
    const x=X-ox,z=Z-oz;let top
    for(const t of list){
      if(x<t.x0||x>t.x1||z<t.z0||z>t.z1)continue
      const u=((t.f-t.k)*(x-t.g)+(t.g-t.d)*(z-t.k))/t.det,v=((t.k-t.c)*(x-t.g)+(t.a-t.g)*(z-t.k))/t.det
      if(u<-.02||v<-.02||u+v>1.02)continue
      const y=u*t.b+v*t.e+(1-u-v)*t.h
      if(!(top>=y))top=y
    }
    return top
  }
}

// The strips of the wall atlas in oldtown.js, from the top.
export const row={plain:0,sash:1,hood:2,cross:3,shutter:4,door:5,shop:6,loft:7,stone:8,slit:9,gothic:10,belfry:11,arcade:12}
const seed=h=>Math.abs(Math.imul(Math.round(h.x*10),73856093)^Math.imul(Math.round(h.z*10),19349663))
// Lime plaster in the colours of Pikk, Lai and Vene streets.
const plasters=[0xf1e6c8,0xe9cf9a,0xe6bd8d,0xdda68f,0xc9d3c2,0xb9c9cf,0xefe9dc,0xe6c7b5,0xdcd0a6,0xd3bf9b,0xe8d9b4,0xd8b2a0]
const tiles=[0xc4573a,0xb84a32,0xcf6a45,0xa8452f,0xc96541]
// B1998: the houses on the edge of Toompea begin low on its slope, so windows went down the whole rock wall under them, and
// the castle's west side was six rows of the same window: a block of flats. foot: metres of limestone wall over the floor, with
// no window in it. The castle: a high wall with slits, over it two tall storeys, each wing in a plaster of its own.
const LIMESTONE=0xe6dcc6
const CLIFF=new Map(Object.entries({
  '208,169':{foot:15,tone:0xecd6a6},'175,199':{foot:11,tone:0xe2bda2},'180,301':{foot:17,tone:0xefe2c4}, // the castle
  '431,105':{foot:12.6},'368,210':{foot:10.8},'398,151':{foot:5.3},'448,47':{foot:5.1},'334,213':{foot:3.1},'391,190':{foot:2.6}}))
export const slopeOf=h=>CLIFF.get(Math.round(h.x)+','+Math.round(h.z))
export const stoneTone=(h,strip)=>slopeOf(h)&&(strip===row.stone||strip===row.slit)?LIMESTONE:frontTone(h)
export function frontTone(h){
  const own=slopeOf(h)?.tone;if(own)return own
  if(h.kind===kinds.fort||h.kind===kinds.hall)return 0xe6dcc6
  const c=h.colour,light=c<0?0:(.3*(c>>16)+.59*(c>>8&255)+.11*(c&255))
  return light>110?c:h.kind===1?0xf0e9da:plasters[seed(h)%plasters.length]
}
export const roofTone=(h,cover)=>[tiles[seed(h)%tiles.length],0x6fa893,0x565b66,0x77757a][cover]
// What one upright piece of wall shows, from the ground up: [{low,high,row,bays}]. low and high are
// metres above the lowest floor. Windows sit in level rows over the whole house.
export function fronts(h,width,low,high,blind){
  const tall=high-low,plain=h.kind===kinds.fort?row.stone:row.plain
  if(blind||width<1.5||tall<1.9)return [{low,high,row:plain,bays:1}]
  const split=(step,pick,bays)=>{
    const n=Math.max(1,Math.round(tall/step)),d=tall/n
    return Array.from({length:n},(_,i)=>({low:low+i*d,high:low+(i+1)*d,row:pick(i,n),bays}))
  }
  if(h.kind===kinds.fort)return split(5,i=>i%2||low>1?row.slit:row.stone,Math.max(1,Math.round(width/3)))
  const slope=slopeOf(h)
  if(slope&&low<slope.foot-.5){
    const top=high-slope.foot<2.4?high:slope.foot,n=Math.max(1,Math.round((top-low)/5)),d=(top-low)/n,bays=Math.max(1,Math.round(width/3))
    const wall=Array.from({length:n},(_,i)=>({low:low+i*d,high:low+(i+1)*d,row:slope.tone&&i===n-1&&n>1?row.slit:row.stone,bays}))
    return top===high?wall:[...wall,...fronts(h,width,top,high)]
  }
  if(slope?.tone)return split(4.4,()=>row.hood,Math.max(1,Math.round(width/4.4)))
  if(h.kind===kinds.church){
    if(tall<4||width<3)return [{low,high,row:row.plain,bays:1}]
    return tall<17?[{low,high,row:row.gothic,bays:Math.max(1,Math.round(width/4.5))}]:split(10,(i,n)=>i===n-1?row.belfry:i?row.plain:row.gothic,Math.max(1,Math.round(width/4.5)))
  }
  if(h.kind===kinds.hall)return split(4.4,i=>low<.5&&i===0?row.arcade:row.cross,Math.max(1,Math.round(width/3.6)))
  const s=seed(h),style=[row.sash,row.hood,row.cross,row.sash,row.shutter][s%5],shop=s%3===0
  return split(3.3,(i,n)=>low<.5&&i===0&&tall>3?(shop?row.shop:row.door):low<.5&&i===n-1&&n>3&&s%4===0?row.loft:style,Math.max(1,Math.round(width/2.9)))
}
// B1763: what oldtown.js paints in a bay of each row: [half its width, top, bottom] in px of the 128 px bay, round its middle, with
// frames, hoods, shutters and awnings; by the bay's place in the picture (k%4) where they differ.
const drawn={[row.sash]:()=>[27,24,106],[row.hood]:()=>[30,12,108],[row.cross]:()=>[28,30,94],[row.shutter]:()=>[37,28,98],
  [row.door]:k=>k===1?[33,12,128]:[24,36,100],[row.shop]:k=>k===2?[24,22,128]:[54,12,110],[row.loft]:k=>k%2?null:[20,14,96],[row.arcade]:()=>[53,18,128]}
// What is on the wall of an Old Town house along an edge (a, tx, tz, len), between two heights over its floor: [u0, u1, y0, y1].
export function drawnParts(h,{a,tx,tz,len},from,to){
  const out=[]
  for(let i=0;i<h.walls.length;i+=7){
    const [ax,az,bx,bz,low,high]=h.walls.slice(i,i+6).map(v=>v/10)
    if(low>to||high<from)continue
    const at=(x,z)=>{const dx=h.x+x-a[0],dz=h.z+z-a[1];return [dx*tx+dz*tz,Math.abs(dx*tz-dz*tx)]}
    const [u,p]=at(ax,az),[v,q]=at(bx,bz)
    if(Math.max(p,q)>.6||Math.max(u,v)<0||Math.min(u,v)>len)continue
    for(const f of fronts(h,Math.hypot(ax-bx,az-bz),low,high,h.walls[i+6])){
      if(f.high<from||f.low>to||!drawn[f.row])continue
      const px=(v-u)/f.bays/128,y=t=>f.low+(f.high-f.low)*(1-(t/128-.02)/.96)
      for(let k=0;k<f.bays;k++){
        const d=drawn[f.row](k%4)
        if(d){const m=u+(k*128+64)*px,w=d[0]*Math.abs(px);out.push([m-w,m+w,y(d[2]),y(d[1])])}
      }
    }
  }
  return out
}
