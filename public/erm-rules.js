// B1613: Eesti Rahva Muuseum (Muuseumi tee 2, Raadi, Tartu), the long wedge of 2016 that grows out of the old Raadi
// airfield's runway and rises westwards to a tall glass end under a roof that runs on over the entrance square. It
// used to be missing: OpenStreetMap maps it as a multipolygon relation (relation 6109929, with two courtyards as
// inner rings) and tools/extract-cities.py reads only closed ways, so the archives hold no block for it; the canopy
// over the square is building=roof, which is skipped too. Now it is drawn by hand (erm.js) on that outline, and one
// walks in through its doors (erm-hall.js): the foyer with the ticket desk and the café, then four exhibition halls.
//
// The outline, the courtyards and the canopy: © OpenStreetMap contributors, ODbL 1.0 (relation 6109929, way
// 400143732), fetched 2026-12-18 and projected with public/projection.js, in game metres.
//
// Pure geometry, so node tests can import it. The museum's own frame: u along the long side, from the glass end
// (west, -u) towards the runway (east, +u); v across it, 0 on the north wall, about 73 on the south wall. As a group
// turned by frame.a, local x is u and local z is v.
import {within} from './busstation-rules.js'

export const outline=[[118816.9,113157.1],[118808.3,113161.3],[118781.5,113174.1],[118740.3,113194.7],[118765.5,113152.7],[118761.9,113145.4],
  [118757.2,113136],[118741.6,113127.6],[118727.5,113120.3],[118783.8,113092.1],[118808.4,113080.2],[119030.6,112974.9],[119040.1,112994.6],
  [118979.6,113023.9],[118986,113036.6],[118991.2,113048.2],[119042.1,113024.1],[119051.5,113043.9],[118863.9,113134.3],[118841,113145.3],
  [118816.9,113157.1]]
// The two courtyards, open to the sky.
export const courtyards=[
  [[118831.6,113121.8],[118806.8,113133.6],[118812.3,113141.7],[118835.6,113130.5],[118831.6,113121.8]],
  [[118791.9,113118.7],[118786.1,113106.4],[118814.3,113092.9],[118819.8,113105],[118791.9,113118.7]]
]
// The roof running on over the entrance square (building=roof).
export const canopyLine=[[118710,113128.9],[118715.2,113126.3],[118725.3,113121.4],[118727.5,113120.3],[118741.6,113127.6],[118742,113127.8],
  [118757.2,113136],[118761.9,113145.4],[118765.5,113152.7],[118740.3,113194.7],[118738.4,113190.6],[118728.9,113170.8],[118723.5,113159.1],
  [118717.3,113145.4],[118709.2,113129.3],[118710,113128.9]]

// The frame: the north wall's long edge gives u, its west end the origin.
const O=[118808.4,113080.2],E=[119030.6,112974.9],L=Math.hypot(E[0]-O[0],E[1]-O[1])
export const U=[(E[0]-O[0])/L,(E[1]-O[1])/L],V=[-U[1],U[0]]
export const origin=O
export const frame={x:O[0],z:O[1],a:Math.atan2(-U[1],U[0])}
export const world=(u,v)=>[O[0]+u*U[0]+v*V[0],O[1]+u*U[1]+v*V[1]]
export const local=(x,z)=>{const dx=x-O[0],dz=z-O[1];return [dx*U[0]+dz*U[1],dx*V[0]+dz*V[1]]}
const loc=ring=>ring.map(p=>local(...p))
export const ring=loc(outline),yards=courtyards.map(loc),canopy=loc(canopyLine)

// The roof's top over the floor: 3.5 m at the runway end (u 246), 15 m at the canopy's west edge (u -110.6), straight
// between. Its underside (the ceiling inside and under the canopy) is `slab` lower.
export const roof={east:246,west:-110.6,low:3.5,high:15,slab:.6}
export const roofAt=u=>roof.low+(roof.high-roof.low)*Math.min(1,Math.max(0,(roof.east-u)/(roof.east-roof.west)))
export const ceilingAt=u=>roofAt(u)-roof.slab

// Sutherland-Hodgman: the part of a closed ring with u on one side of c (side -1: u <= c, 1: u >= c), closed again.
export function clip(r,c,side){
  const out=[],inn=p=>(p[0]-c)*side>=0,pts=r.slice(0,-1)
  for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length]
    if(inn(a))out.push(a)
    if(inn(a)!==inn(b)){const k=(c-a[0])/(b[0]-a[0]);out.push([c,a[1]+(b[1]-a[1])*k])}
  }
  return [...out,out[0]]
}
// The part one walks in (u up to `east`: the foyer, the way between the courtyards and the halls) and the closed
// stores and workshops behind it to the runway end, which stand as one solid block.
export const east=150
export const open=clip(ring,east,-1),stores=clip(ring,east,1)

// Where the north and the south wall stand at u (for u from -69 to the runway end: the outer ring crossed twice there).
export function sides(u){
  const vs=[]
  for(let i=1;i<ring.length;i++){
    const [a,b]=ring[i-1],[c,d]=ring[i]
    if((a<=u)!==(c<=u))vs.push(b+(d-b)*(u-a)/(c-a))
  }
  return [Math.min(...vs),Math.max(...vs)]
}
// The glass end: the walls under the canopy (both their corners on its ring).
const near=(p,r)=>r.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.6)
export const isFront=(a,b)=>near(a,canopy)&&near(b,canopy)

// Doors: two in the glass end under the canopy (the main entrance), and four in the long walls where the mapped paths
// cross the house past the courtyards (doors to both sides of the way through). u,v the middle of the opening on
// the wall line, n the outward normal, strip how far out the floor eases to the ground.
export const thick=.3
function onWall(id,u,v,w,h,strip){
  let best
  for(let i=1;i<ring.length;i++){
    const [a,b]=ring[i-1],[c,d]=ring[i],l=Math.hypot(c-a,d-b),tu=(c-a)/l,tv=(d-b)/l
    const s=Math.max(0,Math.min(l,(u-a)*tu+(v-b)*tv)),pu=a+tu*s,pv=b+tv*s,e=Math.hypot(u-pu,v-pv)
    if(!best||e<best.e)best={e,pu,pv,tu,tv}
  }
  // The outward normal: the side of the wall a metre off which lies outside the ring.
  const n=[-best.tv,best.tu],probe=[best.pu+n[0],best.pv+n[1]]
  const s=within(ring,...probe)?-1:1
  return {id,u:best.pu,v:best.pv,n:[n[0]*s,n[1]*s],t:[best.tu,best.tv],w,h,strip}
}
export const doors=[
  onWall('front-n',-70,33.5,2.6,3.2,2.5),
  onWall('front-s',-69.85,43,2.6,3.2,2.5),
  onWall('north-w',-26,.2,2.4,3,2),
  onWall('north-e',1,0,2.4,3,2),
  onWall('south-w',-25,73.1,2.4,3,2),
  onWall('south-e',1,72.8,2.4,3,2)
]
// The walls of the part one walks in, as pieces from a to b along the outline with the doors left open. The cut at
// `east` is the stores' block, not a wall of its own.
export function walls(){
  const out=[]
  for(let i=1;i<open.length;i++){
    const a=open[i-1],b=open[i]
    if(Math.abs(a[0]-east)<1e-6&&Math.abs(b[0]-east)<1e-6)continue
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),tu=(b[0]-a[0])/l,tv=(b[1]-a[1])/l
    if(l<1e-6)continue
    // A door cuts every piece of wall whose line it lies on (one at a corner cuts both).
    const gaps=[]
    for(const d of doors){
      const s=(d.u-a[0])*tu+(d.v-a[1])*tv,e=Math.abs((d.u-a[0])*tv-(d.v-a[1])*tu)
      if(e<.5&&s>-d.w/2&&s<l+d.w/2)gaps.push([Math.max(0,s-d.w/2),Math.min(l,s+d.w/2),d])
    }
    gaps.sort((p,q)=>p[0]-q[0])
    let s=0
    const front=isFront(a,b)
    for(const [g0,g1] of gaps){if(g0>s+1e-6)out.push(piece(a,tu,tv,s,g0,front));s=Math.max(s,g1)}
    if(l>s+1e-6)out.push(piece(a,tu,tv,s,l,front))
  }
  return out
}
const piece=(a,tu,tv,s0,s1,front)=>({a:[a[0]+tu*s0,a[1]+tv*s0],b:[a[0]+tu*s1,a[1]+tv*s1],front})

// The exhibition halls: four in a row from the way between the courtyards to the stores, with partition walls
// across, each open in the middle where the aisle runs the length of them all.
export const aisle={v0:32,v1:40}
export const partitions=[6,42,78,114]
export const halls=[
  {id:'rahvas',name:'RAHVAKULTUUR'},
  {id:'laul',name:'LAULUPIDU'},
  {id:'noukogude',name:'NÕUKOGUDE AEG'},
  {id:'vabadus',name:'TAASISESEISVUMINE'}
].map((h,k)=>{
  const u0=partitions[k]+thick/2,u1=(partitions[k+1]??east)-thick/2,uc=(u0+u1)/2
  const s=[sides(u0),sides(u1)]
  return {...h,u0,u1,uc,v0:Math.max(s[0][0],s[1][0])+thick/2,v1:Math.min(s[0][1],s[1][1])-thick/2}
})
// The partitions as rectangles {u,v,w,d} (middle and size, w along u), the aisle left open.
export function partitionWalls(){
  const out=[]
  for(const u of partitions){
    const [n,s]=sides(u)
    out.push({u,v:(n+aisle.v0)/2,w:thick,d:aisle.v0-n},{u,v:(aisle.v1+s)/2,w:thick,d:s-aisle.v1})
  }
  return out
}

// The texts of the exhibition, short and in Estonian. Real people only by name in the text; no likeness of anyone.
export const panels=[
  {id:'erm',title:'Eesti Rahva Muuseum',body:'Asutatud 1909. aastal Tartus. Uus maja avati 2016. aastal endise Raadi lennuvälja kõrval.'},
  {id:'rehi',title:'Rehielamu',body:'Talu peahoones olid elutuba, rehetuba ja rehealune ühe katuse all.'},
  {id:'riistad',title:'Tööriistad',body:'Vikat, reha, kirves ja vokk. Talutöö käis käsitsi kevadest talveni.'},
  {id:'rõivad',title:'Rahvarõivad',body:'Igal kihelkonnal oli oma rõivas: triibuline seelik, käised, vöö ja tanu või pärg.'},
  {id:'ärkamine',title:'Ärkamisaeg',body:'1857–1861 ilmus F. R. Kreutzwaldi eepos „Kalevipoeg“. Eesti keel ja kultuur said uue hoo.'},
  {id:'laulupidu',title:'Esimene laulupidu',body:'Esimene üldlaulupidu peeti Tartus 1869. aastal.'},
  {id:'traditsioon',title:'Laulupeo traditsioon',body:'Laulu- ja tantsupidu on UNESCO vaimse kultuuripärandi nimekirjas.'},
  {id:'vabariik',title:'Eesti Vabariik',body:'24. veebruaril 1918 kuulutati välja Eesti Vabariik.'},
  {id:'öölaulupeod',title:'Öölaulupeod',body:'1988. aasta suvel laulsid Tallinna lauluväljakul sajad tuhanded inimesed.'},
  {id:'okupatsioon',title:'Okupatsioon',body:'1940. aastal okupeeris Nõukogude Liit Eesti.'},
  {id:'küüditamine',title:'Küüditamised',body:'1941. ja 1949. aastal viidi kümneid tuhandeid inimesi Siberisse.'},
  {id:'argipäev',title:'Igapäevaelu',body:'Järjekorrad ja defitsiit: paljusid kaupu sai vaid tutvuse kaudu.'},
  {id:'lennuväli',title:'Raadi lennuväli',body:'Nõukogude ajal oli siin sõjaväe lennuväli, linnarahvale suletud ala.'},
  {id:'kett',title:'Balti kett',body:'23. augustil 1989 seisid umbes kaks miljonit inimest käest kinni Tallinnast Vilniuseni.'},
  {id:'taastamine',title:'Taasiseseisvumine',body:'20. augustil 1991 otsustas Ülemnõukogu taastada Eesti iseseisvuse.'},
  {id:'kroon',title:'Kroon ja põhiseadus',body:'1992. aastal tuli käibele Eesti kroon ja rahvahääletus võttis vastu põhiseaduse.'},
  {id:'tualett',title:'Pressikonverents lennujaama tualetis',body:'Kuulus lugu 1990. aastatest: president Lennart Meri pidas pressikonverentsi lennujaama tualetis.'}
]
export const panelOf=id=>panels.findIndex(p=>p.id===id)

// What stands in the halls and the foyer. Each piece: kind, middle u,v, its footprint w (along u) x d (along v), its
// height h; a panel faces `face` ([du,dv], the side its text is on) and shows panels[text]; a case shows its items.
// Kinds: panel, case, model (rehi, lava, tuba, lennuk, lipud, barrikaad), forms (dress forms, headless), desk, cafe,
// table, bench. No statue, figure or face.
export const kinds=['panel','case','model','forms','desk','cafe','table','bench']
function hallPieces(h,k){
  const c=h.uc,out=[]
  const texts=[['rehi','riistad','rõivad','ärkamine'],['laulupidu','traditsioon','vabariik','öölaulupeod'],
    ['okupatsioon','küüditamine','argipäev','lennuväli'],['kett','taastamine','kroon','tualett']][k]
  // Panels along the aisle, their text towards it.
  const at=[[c-9,aisle.v0-2,[0,1]],[c+9,aisle.v0-2,[0,1]],[c-9,aisle.v1+2,[0,-1]],[c+9,aisle.v1+2,[0,-1]]]
  at.forEach(([u,v,face],i)=>out.push({kind:'panel',hall:h.id,u,v,w:2.6,d:.3,h:2.4,face,text:panelOf(texts[i])}))
  const items=[[['vikat','reha','kirves'],['vokk','kapp','vöö'],['kannel','kirst','kapp']],
    [['noodid','lipp','pärg'],['noodid','kannel','märk'],['pärg','noodid','lipp']],
    [['raadio','kirjutusmasin','telefon'],['raadio','pass','märk'],['kirjutusmasin','telefon','pass']],
    [['lipp','raadio','kroon'],['kroon','pass','märk'],['lipp','telefon','kroon']]][k]
  ;[[c-10,20],[c,20],[c+10,20]].forEach(([u,v],i)=>out.push({kind:'case',hall:h.id,u,v,w:1.6,d:.8,h:1.5,items:items[i]}))
  ;[[c-10,52],[c,52],[c+10,52]].forEach(([u,v],i)=>out.push({kind:'case',hall:h.id,u,v,w:1.6,d:.8,h:1.5,items:items[(i+1)%3]}))
  // The big piece of each hall to the north, and the other to the south.
  const big=[['rehi',9,6,3.2],['lava',10,6,3.6],['tuba',8,5,2.6],['lipud',6,2,4.5]][k]
  out.push({kind:'model',hall:h.id,model:big[0],u:c,v:h.v0+1.2+big[2]/2,w:big[1],d:big[2],h:big[3]})
  if(k===0)for(const du of [-8,-4,0,4,8])out.push({kind:'forms',hall:h.id,u:c+du,v:h.v1-2.5,w:.7,d:.7,h:1.7})
  if(k===1)out.push({kind:'model',hall:h.id,model:'kooripink',u:c,v:h.v1-3.5,w:12,d:3,h:1.4})
  if(k===2)out.push({kind:'model',hall:h.id,model:'lennuk',u:c,v:h.v1-5,w:12,d:7,h:3})
  if(k===3)out.push({kind:'model',hall:h.id,model:'barrikaad',u:c-6,v:h.v1-3,w:8,d:3,h:1.6})
  // B1613: the anecdote of the press conference in the airport toilet: its panel (above) and a small case beside it.
  if(k===3)out.push({kind:'case',hall:h.id,id:'tualett',u:c+13.2,v:aisle.v1+2.2,w:1,d:.6,h:1.4,items:['mikrofon','paberirull']})
  return out
}
// The foyer: the ticket desk to the north, the café to the south, benches by the glass end, the museum's panel.
export const foyer={u0:-69,u1:-32}
export const pieces=[
  {kind:'desk',hall:'foyer',u:-47,v:7,w:6,d:.9,h:1.1},
  {kind:'cafe',hall:'foyer',u:-48,v:65.5,w:8,d:.9,h:1.05},
  ...[-60,-56,-52].map(u=>({kind:'table',hall:'foyer',u,v:58,w:.8,d:.8,h:1.05})),
  ...[15,22,52,59].map(v=>({kind:'bench',hall:'foyer',u:-62,v,w:.62,d:1.9,h:.9,face:1})),
  {kind:'panel',hall:'foyer',u:-44,v:48,w:.3,d:2.6,h:2.4,face:[-1,0],text:panelOf('erm')},
  ...halls.flatMap(hallPieces)
]
export const footprint=f=>({u0:f.u-f.w/2,u1:f.u+f.w/2,v0:f.v-f.d/2,v1:f.v+f.d/2})

// Where u,v is: 'room' inside the part one walks in (not in a courtyard), 'door' on the strip in front of a door,
// else ''.
export function zone(u,v){
  if(u<east&&within(open,u,v)&&!yards.some(y=>within(y,u,v)))return 'room'
  return doorAt(u,v)?'door':''
}
// The door whose strip (or opening) u,v stands on, and how far out (0 at the wall, 1 at the strip's outer end).
export function doorAt(u,v){
  for(const d of doors){
    const du=u-d.u,dv=v-d.v,out=du*d.n[0]+dv*d.n[1],along=du*d.t[0]+dv*d.t[1]
    if(Math.abs(along)<d.w/2&&out>-thick&&out<d.strip)return {d,k:Math.max(0,out/d.strip)}
  }
  return null
}
// The floor under u,v: the museum's own level y0 inside, easing to the ground's at the outer end of a door's strip.
// street(u,v) is the ground there. Undefined elsewhere.
export function floorAt(u,v,y0,street){
  if(zone(u,v)==='room')return y0
  const at=doorAt(u,v)
  if(!at)return
  const {d,k}=at
  return y0+(street(d.u+d.n[0]*d.strip,d.v+d.n[1]*d.strip)-y0)*k
}
// How far in for the rooms' light (view.js): 1 inside, easing to 0 at the strip's end.
export function depthAt(u,v){
  if(zone(u,v)==='room')return 1
  const at=doorAt(u,v)
  return at?1-at.k:0
}

// The runway the museum grows out of: past its end the mapped car park lies on it, and past Ermi street it runs on
// east, left as concrete beside the service way along its middle. Rectangles in the frame.
export const runway=[
  {u0:662,u1:1006,v0:6,v1:30.5},{u0:662,u1:1006,v0:37.5,v1:62},
  {u0:1006,u1:1350,v0:6,v1:29.5},{u0:1006,u1:1350,v0:36.5,v1:62}
]
// Its painted threshold at the west end (by Ermi street): stripes along u, [u0,u1,v] 1.8 m wide.
export const threshold=runway.slice(0,2).flatMap(r=>{
  const out=[]
  for(let v=r.v0+2.5;v<=r.v1-2.5;v+=3.6)out.push([r.u0+6,r.u0+36,+v.toFixed(2)])
  return out
})

// A generic house (OSM, LoD2 or a stand-in) whose middle falls on the museum or under its canopy gives way to it.
const box=r=>{const us=r.map(p=>p[0]),vs=r.map(p=>p[1]);return [Math.min(...us),Math.max(...us),Math.min(...vs),Math.max(...vs)]}
const span=box(outline.concat(canopyLine))
export function replaced(line){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  if(x<span[0]-5||x>span[1]+5||z<span[2]-5||z>span[3]+5)return false
  return within(outline,x,z)||within(canopyLine,x,z)
}
// The places of the map inside it (the museum, its theatre) are served by its own doors, not a generic one.
export const serves=place=>replaced([[place.x,place.z],[place.x,place.z]])
// Trees, benches and lamps of the tiles keep off the museum, its canopy and the runway (clearings.js grounds).
export function ground(x,z){
  if(x<span[0]-3||x>span[1]+3||z<span[2]-3||z>span[3]+3)return onRunway(x,z,2)
  const [u,v]=local(x,z)
  return within(ring,u,v)||within(canopy,u,v)||gap(ring,u,v)<2||onRunway(x,z,2)
}
// Distance from u,v to a ring's edges.
export function gap(r,u,v){
  let best=Infinity
  for(let i=1;i<r.length;i++){
    const [a,b]=r[i-1],[c,d]=r[i],du=c-a,dv=d-b,f=Math.max(0,Math.min(1,((u-a)*du+(v-b)*dv)/(du*du+dv*dv||1)))
    best=Math.min(best,Math.hypot(a+f*du-u,b+f*dv-v))
  }
  return best
}
export function onRunway(x,z,m=0){
  const [u,v]=local(x,z)
  return runway.some(r=>u>r.u0-m&&u<r.u1+m&&v>r.v0-m&&v<r.v1+m)
}
// Circles [x,z,r] the tiles keep clear of their own trees and street furniture (city.js t.keep): along the museum
// with its canopy, and along both strips of the runway.
export const clears=[
  ...Array.from({length:31},(_,k)=>[...world(-112+k*12,37),40]),
  ...runway.flatMap(r=>{const out=[];for(let u=r.u0;u<=r.u1+1;u+=8)out.push([...world(u,(r.v0+r.v1)/2),(r.v1-r.v0)/2+4]);return out})
].map(([x,z,r])=>[+x.toFixed(1),+z.toFixed(1),r])
// The tile that draws the museum: the one holding the middle of its walk-in part.
export const owner=(()=>{const [x,z]=world(20,36);return [Math.round(x/300)*300,Math.round(z/300)*300]})()
