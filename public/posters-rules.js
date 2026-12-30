// B1480: election posters on lamp posts, in the advert panel of bus shelters, on house walls between the windows and,
// near the vote, banners across the main streets (posters.js draws them, posters-art.js paints the faces). The four
// parties of the game's own weekly city election (parody-names.js, election-rules.js) with made-up candidates, and a
// few made-up small parties that only put up posters. Every name, face and slogan is made up: no real party,
// politician or likeness. Pure rules for posters.js and tests.
import {parties} from './parody-names.js'
import {phaseOf,local,platforms} from './election-rules.js'
import {tagsOf} from './ads-rules.js'
import {solidsBy} from './squares-rules.js'
import {rowBy,inOther} from './shapes.js'
import {onTrack} from './track-way.js' // B2139
export {tagsOf}

// The small parties never stand in the game's election; they are only loud on the walls.
export const fringe=[
  {id:'parkla',name:'Parkimise Partei',color:'#8fa6bd'},
  {id:'jala',name:'Jalakäijate Rinne',color:'#f26b5b'},
  {id:'yksik',name:'Üksikkandidaat',color:'#ece3c8'}
]
export const sides=[...parties,...fringe]
export const sideOf=id=>sides.find(q=>q.id===id)
// The logo shape each party prints (posters-art.js).
export const logos={tousk:'scooter',seapraad:'pig',kass:'cat',ratas:'wheel',parkla:'park',jala:'feet',yksik:'star'}

// A candidate's face: skin 0-4, hair (short, bob, bald, bun, curly, long, mohawk, cap, helmet), hair colour,
// clothes (suit, sweater, shirt, hoodie) and colour, glasses, beard; cat: a cat (Vanalinna Kasside Partei).
const face=(skin,hair,tint,top,wear,more={})=>({skin,hair,tint,top,wear,...more})
const who=(party,name,nr,line,look,vandal)=>({kind:'candidate',party,name,nr,line,look,vandal})
export const candidates=[
  who('tousk','Tiiu Tõukur',101,'Laadija igasse trepikotta!',face(0,'bob','#f3d36b','hoodie','#2a9d6f'),'moustache'),
  who('tousk','Kalle Kiivrita',117,'Kiiver pähe, mured tuulde!',face(1,'helmet','#59f7ac','shirt','#ffffff'),'horns'),
  who('tousk','Liisi Laadur',124,'Roheline tuli terve päeva!',face(4,'long','#b5462c','sweater','#1f6f5c',{glasses:true}),'torn'),
  who('tousk','Rasmus Rulluisk',133,'Bussist kiiremini, autost odavamalt',face(2,'mohawk','#2b2b2b','hoodie','#172537')),
  who('seapraad','Peeter Pekk',202,'Hapukapsas igale perele!',face(1,'bald','#6b4a2f','suit','#3b2a20',{beard:true}),'moustache'),
  who('seapraad','Malle Hapukapsas',218,'Iga nädal on jõulupraad',face(0,'bun','#c9c9c9','sweater','#b5121b'),'horns'),
  who('seapraad','Ants Verivorst',226,'Verivorst ka jaanipäeval!',face(2,'short','#1d1d1d','suit','#5a2d1d',{glasses:true}),'torn'),
  who('seapraad','Juta Sült',237,'Kõht täis, linn rahul',face(3,'curly','#2a1a10','shirt','#f2b632')),
  who('kass','Miisu Lõvisüda',303,'Igale kassile oma aknalaud',face(0,'cat','#f2a03c','shirt','#5a2d82',{cat:true}),'moustache'),
  who('kass','Nurr Vurrumaa',311,'Koerad rihma, kassid volikokku!',face(0,'cat','#6d6d6d','suit','#2b2f36',{cat:true}),'torn'),
  who('kass','Hilda Kassiraamat',320,'Vanalinna katused kassidele!',face(4,'bun','#9e9e9e','sweater','#7e57c2',{glasses:true}),'horns'),
  who('kass','Toivo Tänavanurk',328,'Hiired kontrolli alla',face(1,'short','#8d5a2b','shirt','#d1c4e9',{beard:true})),
  who('ratas','Raivo Rattur',404,'Vähem auke, rohkem teid',face(1,'cap','#5ab8ff','shirt','#1b3a6b'),'moustache'),
  who('ratas','Pille Pedaal',412,'Rattatee igasse hoovi',face(0,'long','#f3d36b','hoodie','#0d47a1'),'horns'),
  who('ratas','Jaak Kettõli',421,'Kett õlitatud, linn liigub',face(2,'curly','#3e2723','sweater','#455a64',{beard:true})),
  who('parkla','Urmas Ummik',505,'Iga hoov oma parkla',face(0,'short','#6b4a2f','suit','#263238',{glasses:true}),'moustache'),
  who('parkla','Ene Esiklaas',512,'Tasuta parkimine kuuni!',face(3,'bob','#1d1d1d','suit','#546e7a')),
  who('jala','Vello Kõnnitee',606,'Tõuksid kõnniteelt ära!',face(1,'bald','#9e9e9e','sweater','#7a2c12',{glasses:true}),'torn'),
  who('jala','Aino Astuja',611,'Kõnnitee on kõndimiseks',face(2,'curly','#c9c9c9','shirt','#ffccbc')),
  who('yksik','Heino Hoovimees',707,'Lumi lükatud enne kella kuut!',face(4,'cap','#e65100','hoodie','#e65100',{beard:true}),'moustache')
]
// A party's own poster: the logo big, its call and the game's platform (election-rules.js) or a slogan of its own.
const call=(party,line,small)=>({kind:'party',party,name:sideOf(party).name,line,small})
export const calls=[
  call('tousk','Linn liigub tõuksiga',platforms.tousk.text),
  call('seapraad','Praad ja kapsas igale lauale',platforms.seapraad.text),
  call('kass','Nurr on meie programm',platforms.kass.text),
  call('ratas','Kaks ratast, üks linn',platforms.ratas.text),
  call('parkla','Auto ka elutuppa!','Parkla igasse hoovi, maa-alune igasse keldrisse'),
  call('jala','Kõnnime kõik ühes jalas','Kõnnitee kõndijale, tõuks tõuksiteele')
]
// The designs, each in one class of the 2×2 square colouring (assign()); a candidate and the party next to each
// other in the list fall into different classes. vandal: the cell of its scribbled-on copy (moustache, devil's
// horns, a torn corner), placed after the clean designs in the atlas.
export const designs=[...candidates,...calls].map((q,id)=>({...q,id,cls:id%4}))
let next=designs.length
for(const q of designs)if(q.vandal)q.vandalCell=next++
export const cells=next
// Banners across a main street: one per party of the game's election.
export const banners=parties.map((q,id)=>({id,party:q.id,name:q.name,line:{tousk:'Vali tõuks, vali tulevik!',seapraad:'Kõht täis, pea selge!',
  kass:'Nurr linnale, kassid volikokku!',ratas:'Vähem auke, rohkem rattateid!'}[q.id]}))

// How strongly each party shows in a place: a base and leans by district and quarter (tags of ads-rules.js).
const base={tousk:1.2,seapraad:1.2,kass:1,ratas:1.1,parkla:.6,jala:.6,yksik:.35}
const lean={
  kesklinn:{tousk:1.6,kass:1.2,parkla:.7},
  vanalinn:{kass:2.6,parkla:.4,seapraad:.8},
  kalamaja:{ratas:1.7,tousk:1.3,seapraad:.8},
  pohja:{ratas:1.3,seapraad:1.2},
  kopli:{seapraad:1.5,jala:1.3},
  lasnamae:{seapraad:1.8,parkla:1.8,jala:1.3,kass:.6,tousk:.8},
  mustamae:{ratas:1.4,parkla:1.3,tousk:1.2},
  nomme:{jala:1.7,ratas:1.3},
  pirita:{ratas:1.5},
  tartu:{ratas:1.8,tousk:1.2},
  town:{seapraad:1.5,parkla:1.3,yksik:2},
  country:{seapraad:1.4,yksik:3}
}
export function partyMix(tags){
  const mix={...base}
  for(const t of tags)for(const [k,f] of Object.entries(lean[t]||{}))mix[k]*=f
  return mix
}
export const weight=(q,tags,mix=partyMix(tags))=>mix[q.party]*(q.kind==='party'?.5:1)
// How many posters a place has: Lasnamäe and Kesklinn the most, the Old Town keeps its walls cleaner.
const thick={lasnamae:1.35,kesklinn:1.15,mustamae:1.15,kopli:1.1,vanalinn:.55,town:.75,country:.35}
export const density=tags=>tags.reduce((d,t)=>d*(thick[t]??1),1)

// The election clock (election-rules.js): few posters on Monday, more every campaign day, all of them on Saturday
// and voting Sunday; after the count some are left hanging. Later in the week more of them are scribbled on.
export function heat(now){
  const {phase}=phaseOf(now),{wd}=local(now)
  return phase==='campaign'?.5+.1*(wd-1):phase==='voting'?1:.45
}
export const scribbled=h=>h>=.95?.25:h<.5?.35:.18

// No poster next to itself. The ground is cut into squares of `size` metres, which divides the 300 m tile, so a
// square belongs to one tile. A square's colour is (i mod 2, j mod 2): the eight squares round it all have other
// colours, and each design belongs to one colour (cls). Within a square every spot gets a different design of its
// colour, so two posters closer than one square's side never show the same candidate, also across tile edges.
export const size=30
export const squareOf=(x,z)=>[Math.floor(x/size),Math.floor(z/size)]
export const colourOf=(i,j)=>((i%2)+2)%2+2*(((j%2)+2)%2)
export function hash(i,j){
  let h=Math.imul(i|0,0x27d4eb2d)^Math.imul(j|0,0x165667b1)
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35)
  return ((h^(h>>>16))>>>0)/4294967296
}
// A number of a point, the same however the spots are listed (decimetres).
export const spotHash=(x,z,salt=0)=>hash(Math.round(x*10)+salt*7919,Math.round(z*10)-salt*104729)
// Gives every spot {x,z} a design (spot.design) and the atlas cell it shows (spot.cell), or drops it (design null)
// when its square has run out of designs. tagsAt(x,z): the place's tags. share: of them scribbled on.
export function assign(spots,tagsAt,share=.15){
  const squares=new Map()
  for(const s of spots){
    const [i,j]=squareOf(s.x,s.z),key=i+','+j
    if(!squares.has(key))squares.set(key,{i,j,list:[]})
    squares.get(key).list.push(s)
  }
  for(const {i,j,list} of squares.values()){
    list.sort((a,b)=>a.x-b.x||a.z-b.z)
    const tags=tagsAt((i+.5)*size,(j+.5)*size),mix=partyMix(tags),left=designs.filter(q=>q.cls===colourOf(i,j))
    list.forEach((s,k)=>{
      const w=left.map(q=>weight(q,tags,mix)),sum=w.reduce((a,b)=>a+b,0)
      if(!left.length||!sum){s.design=null;return}
      let r=hash(i*31+k,j*17-k)*sum,n=0
      while(n<left.length-1&&(r-=w[n])>=0)n++
      const q=left.splice(n,1)[0]
      s.design=q.id;s.cell=q.vandalCell!=null&&spotHash(s.x,s.z,3)<share?q.vandalCell:q.id
    })
  }
  return spots.filter(s=>s.design!=null)
}
// A banner's party: the place's mix and the street.
export function bannerAt(x,z,tags){
  const mix=partyMix(tags),w=banners.map(q=>mix[q.party]),sum=w.reduce((a,b)=>a+b,0)
  let r=spotHash(x,z,5)*sum,n=0
  while(n<banners.length-1&&(r-=w[n])>=0)n++
  return banners[n]
}

// --- where the posters go ------------------------------------------------------------------------------------
// Sizes in metres: A1 on a lamp post, the shelter's advert panel, a wall poster, a street banner.
export const formats={lamp:{w:.6,h:.85,y:2.3},shelter:{w:1,h:1.414,y:.62},wall:{w:.6,h:.85,y:1.5,min:.4},banner:{w:6,h:1,y:5.2,pole:6.7}}
// Lamp posts: the posts of the street furniture (verges.js) whose head hangs over the street. A poster is strapped
// on a share of them, facing along the street both ways, so that drivers and the pavement see it. Not on a path's (B1736).
export function lampSpots(t,share){
  const out=[]
  for(const q of t.things||[]){
    if(q.kind!=='lamp')continue
    const head=q.lists?.find(([list])=>list===t.lamps)?.[1]
    if(!head||head[4]||Math.max(Math.abs(q.x-t.x),Math.abs(q.z-t.z))>=150||spotHash(q.x,q.z,1)>=share)continue
    out.push({type:'lamp',x:q.x,y:q.y,z:q.z,a:Math.atan2(head[0]-q.x,head[2]-q.z),thing:q})
  }
  return out
}
// The bus shelters (buses.js): a glass shelter at a stop's pole, its side pane the advert panel.
export const toWorld=(x,z,a,u,v)=>({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a)})
export const panel={u:-1.55,v:-1.2}
export function shelterSpots(t,share){
  const out=[],houses=(t.things||[]).filter(q=>q.kind==='shelter')
  for(const p of t.platforms||[]){
    const b=toWorld(p.x,p.z,p.a,0,-1.82),q=houses.find(q=>Math.hypot(q.x-b.x,q.z-b.z)<.05)
    if(!q||Math.max(Math.abs(p.x-t.x),Math.abs(p.z-t.z))>=150||!posterIn(p,share))continue
    const c=toWorld(p.x,p.z,p.a,panel.u,panel.v)
    out.push({type:'shelter',x:c.x,y:p.y,z:c.z,a:p.a,stop:p,thing:q})
  }
  return out
}
// The share of shelters with an election poster in their panel, by the heat of the vote and the place's density.
// B1617: the others carry a lit advert (ad-sites-rules.js), so both ask here.
export const shelterShare=(h,d)=>Math.min(1,(.55+.4*h)*Math.min(1,d))
export const posterIn=(stop,share)=>spotHash(stop.x,stop.z,2)<share
// The house walls (facades.js): each wall is cut into bays of about 3.3 m with a window in the middle of each; a
// poster goes on the pier between two windows of the ground floor, where it covers no glass. Glass widths of the
// facade strips in texture pixels of a 128 px bay, and the frame round it; strips not listed are never used (glass
// fronts, shop windows, the plain wall, wooden houses with shutters, warehouses, churches).
export const glass={0:64,1:54,2:76,3:45,5:84,10:38,11:47,13:83}
const frame=k=>k===10||k===11?26:22
export const bayOf=width=>Math.max(1,Math.round(width/3.3))
// The piers of a wall from a to b: middles in metres from a and their clear width.
export function piers(width,style){
  if(!(style in glass))return []
  const bays=bayOf(width),bay=width/bays,clear=bay*(128-glass[style]-frame(style))/128,out=[]
  for(let k=1;k<bays;k++)out.push({at:k*bay,clear})
  return out
}
// Points of walls that face a street a little way off: {x,z (on the wall), nx,nz (out of it), w,h}.
// inside(b,x,z,r) and distance(line,x,z) are city.js's and shapes.js's; shops: points to keep clear (doors, fronts).
// B1731: wallSteps is the same with a pause after each house.
export function wallSpots(...a){
  const steps=wallSteps(...a)
  for(;;){const {done,value}=steps.next();if(done)return value}
}
const byPlate=(plates,x,z,w)=>{for(let i=0;i<plates.length;i++){const p=plates[i];if(Math.hypot(p.x-x,p.z-z)<(p.w||1)/2+w/2+.4)return true}return false}
export function* wallSteps(t,inside,distance,shops=[],most=8){
  const found=[],streets=t.ways.filter(w=>w.width>=4&&!w.bridge&&!w.passage),plates=t.plates||[],f=formats.wall
  for(const b of t.solids){
    const look=b.face
    if(!look||look.shop||look.church||b.gaps||!b.line||b.h-look.y<4)continue
    const line=b.line,n=line.length-(line[0][0]===line.at(-1)[0]&&line[0][1]===line.at(-1)[1]?1:0)
    for(let i=0;i<n;i++){
      const p=line[i],q=line[(i+1)%n],x0=p[0],z0=p[1],x1=q[0],z1=q[1],width=Math.hypot(x1-x0,z1-z0)
      if(width<6)continue
      const dx=(x1-x0)/width,dz=(z1-z0)/width
      for(const {at,clear} of piers(width,look.style)){
        const w=Math.min(f.w,clear*.85)
        if(w<f.min)continue
        const px=x0+dx*at,pz=z0+dz*at
        // Out of the house: the side whose step outward is not inside it.
        let nx=dz,nz=-dx
        if(inside(b,px+nx*.6,pz+nz*.6,0)){nx=-nx;nz=-nz}
        if(inside(b,px+nx*.6,pz+nz*.6,0))continue
        const ox=px+nx*.6,oz=pz+nz*.6
        if(Math.max(Math.abs(px-t.x),Math.abs(pz-t.z))>=148)continue
        if(inOther(inside,solidsBy(t.solids,ox,oz),b,ox,oz,.3))continue
        // A street 1.5 to 16 m in front of the wall, and the wall turned to it.
        // B1982: none further off than that is measured.
        let best=16.001,road=null
        for(let k=0;k<streets.length;k++){const s=streets[k],d=distance(s.line,ox,oz,best+s.width/2)-s.width/2;if(d<best){best=d;road=s}}
        if(!road||best<1.5||best>16)continue
        if(distance(road.line,px+nx*5,pz+nz*5)-road.width/2>best-3)continue
        if(byPlate(plates,px,pz,w)||rowBy(shops,px,pz,10))continue
        found.push({type:'wall',x:px+nx*.04,y:look.y,z:pz+nz*.04,nx,nz,w,h:w*1.414,b})
      }
    }
    yield
  }
  // The same walls whatever the order of the houses: by a number of the point, then kept 12 m apart.
  found.sort((p,q)=>spotHash(p.x,p.z,4)-spotHash(q.x,q.z,4))
  const out=[]
  for(const s of found){
    if(out.length>=most)break
    if(out.some(o=>Math.hypot(o.x-s.x,o.z-s.z)<12))continue
    out.push(s)
  }
  return out
}
// A banner across a main street near the vote: two poles on either verge where the street runs straight 20 m either
// way (streets are smoothed into many short pieces, so the run is measured along the line). free(x,z): the verge is
// clear there (posts, stops, houses, water; the poles stand 1.6 m past the shoulder).
// main(way): ads.js's main road.
function along(line,d){
  for(let k=1;k<line.length;k++){
    const [x0,z0]=line[k-1],[x1,z1]=line[k],len=Math.hypot(x1-x0,z1-z0)
    if(d<=len||k===line.length-1){const f=len?Math.min(1,d/len):0;return [x0+(x1-x0)*f,z0+(z1-z0)*f]}
    d-=len
  }
  return line[0]
}
// B2139: whether a tram or a train passes under what hangs from one side of a street to the other, its ropes and all.
function across(t,x,z,dx,dz,far){
  for(let u=-far;u<=far;u++)if(onTrack(t,x+dz*u,z-dx*u,3))return true
  return false
}
export function bannerSpots(t,free,distance,main){
  const found=[]
  for(const way of t.ways){
    if(!main(way)||way.bridge||way.passage||way.width<6)continue
    const {line,width}=way
    let total=0;for(let k=1;k<line.length;k++)total+=Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])
    for(let d=25;d<=total-25;d+=15){
      const [x,z]=along(line,d),[ax,az]=along(line,d-20),[bx,bz]=along(line,d+20),len=Math.hypot(bx-ax,bz-az)
      if(len<39)continue
      const dx=(bx-ax)/len,dz=(bz-az)/len
      // Straight: the street keeps within half a metre of the chord.
      if([-15,-10,-5,5,10,15].some(e=>{const [u,v]=along(line,d+e);return Math.abs((u-ax)*dz-(v-az)*dx)>.5}))continue
      if(Math.max(Math.abs(x-t.x),Math.abs(z-t.z))>=140)continue
      const off=width/2+(width>=6?2:0)+1.6,ends=[1,-1].map(s=>({x:x+dz*s*off,z:z-dx*s*off}))
      // Not over a crossing street or another carriageway, and clear of tram and rail lines.
      if(t.ways.some(w=>w!==way&&w.width>=3&&distance(w.line,x,z)<w.width/2+off))continue
      if(across(t,x,z,dx,dz,off+2))continue
      if(!ends.every(e=>free(e.x,e.z)))continue
      found.push({type:'banner',x,z,a:Math.atan2(dx,dz),span:off*2,ends})
    }
  }
  found.sort((p,q)=>spotHash(p.x,p.z,6)-spotHash(q.x,q.z,6))
  return found.slice(0,1)
}

// The quads of a spot: [{c:[x,y,z] middle, r:[x,z] the viewer's right, n:[x,z] towards the viewer, w, h}], a
// two-sided poster as two quads back to back. y: the ground under the spot.
export function quadsOf(s,y=s.y){
  if(s.type==='lamp'){
    // The head hangs along h; the poster lies in the plane of the head and the post, facing along the street.
    const f=formats.lamp,hx=Math.sin(s.a),hz=Math.cos(s.a),d=.135
    return [1,-1].map(k=>{const nx=hz*k,nz=-hx*k;return {c:[s.x+nx*d,y+f.y+f.h/2,s.z+nz*d],n:[nx,nz],r:[nz,-nx],w:f.w,h:f.h}})
  }
  if(s.type==='shelter'){
    // The side pane is the plane local u = panel.u; its faces look along local ±u.
    const f=formats.shelter,c=Math.cos(s.a),sn=Math.sin(s.a),d=.04
    return [1,-1].map(k=>{const nx=c*k,nz=-sn*k;return {c:[s.x+nx*d,y+f.y+f.h/2,s.z+nz*d],n:[nx,nz],r:[nz,-nx],w:f.w,h:f.h}})
  }
  if(s.type==='wall'){
    const f=formats.wall
    return [{c:[s.x,y+f.y+s.h/2,s.z],n:[s.nx,s.nz],r:[s.nz,-s.nx],w:s.w,h:s.h}]
  }
  const f=formats.banner,nx=Math.sin(s.a),nz=Math.cos(s.a),d=.02
  return [1,-1].map(k=>({c:[s.x+nx*d*k,y+f.y+f.h/2,s.z+nz*d*k],n:[nx*k,nz*k],r:[nz*k,-nx*k],w:f.w,h:f.h}))
}
