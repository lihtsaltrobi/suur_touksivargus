// B1982: the walls and roofs of a tile's houses as lists of numbers: everything of facades.js that needs neither the page nor its
// materials, so that a tile worker draws the houses too (houses-job-rules.js).
import {Color,MathUtils,Vector2} from './kit/math.js'
import {ShapeUtils} from './kit/shapes.js'
import {edge as wallEdge} from './occlusion-rules.js'
import {normalsOf} from './vertex-normals-rules.js'
import {late,finish} from './build-steps.js'
import {own} from './night-rules.js'
import {roomWith,goodsOf} from './room-rules.js'
import {STRIP,publicKind,stairGable} from './housing-rules.js'
import {hipped,inset} from './townhouse-rules.js'
import {countryRoof} from './country-roof-rules.js' // B2262
import {within} from './roadway.js'
import {PASS,openings,open,pierced,lining} from './underpass-rules.js'
import {wallKind,code as wearCode} from './wear-rules.js'
import {seedOf} from './material-variety-rules.js'
import {strength} from './grime-rules.js'
import {blankPlan,oldTown as inOldTown,GABLE} from './gable-rules.js'
import {kitFor,clearOfPlaces,MOST} from './facade-kits-rules.js'
import {wallDetails,houseDetails,balconyColumn,coping,roofVents,chimney,sidesOf} from './facade-details.js'
import {houseUtilities,roofUtilities} from './utilities.js'
import {houseStories} from './story-props.js'
import {frontsOn,shopDoors} from './shop-place-rules.js'
import {shopSigns,boxSign} from './shop-sign-parts.js'
import {skirtBottom,PLINTH} from './contact-rules.js'
import {Pile,float32,corners} from './piles.js'

// B1456: churches get stone walls with tall arched windows (strip 16) under a steep dark roof, never balconies.
export const churchKinds=new Set(['church','cathedral','chapel'])
const homeKinds=new Set(['apartments','residential','dormitory','house','detached'])
export const STRIPS=32 // B2262: 29 corrugated roofing, 30 planks, 31 logs; B1444: 17-28 are the housing types' walls (housing-rules.js STRIP); B1609: 27 the farm building's; B1793: 28 a school's
// The general styles that look like homes: balconies (5, 13) or flower boxes (1, 8, 9).
export const homeStyles=new Set([1,5,8,9,13])
export function architecture(line,h,address){
  const [x,z]=line[0],seed=Math.abs(Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663))
  const kind=address?.[4],material=address?.[5],use=address?.[6]
  const oldTown=inOldTown(x,z)
  let style=[0,1,2,3,5,8,9,10,11][seed%9]
  if(churchKinds.has(kind))return {style:16,shop:false,roof:7,pitched:true,church:true}
  // B1279: a building=service or power one is a transformer house, in the works' cladding (utilities.js adds its sign).
  if(kind==='industrial'||kind==='warehouse'||kind==='garage'||kind==='service'||kind==='power')style=12
  // B1540: a high block of flats keeps the look (and the evening lights) of a home, not an office's.
  else if(kind==='office'||material==='glass'||h>30&&!homeKinds.has(kind))style=4
  else if(material==='wood')style=8+seed%2
  else if(material==='brick')style=0
  else if(oldTown)style=10+seed%2
  else if(kind==='apartments'||material==='concrete'||h>=15)style=seed%2?5:13
  else if(kind==='house'||kind==='detached')style=[0,1,3,8,9][seed%5]
  // B1902: a shop front only where the map has a shop in the house (shop-place-rules.js), or its tag says it is one. A
  // commercial house and one untagged house in five had them along every wall, so flats stood over rows of made-up shops.
  const shop=kind==='retail'||!!use?.shops?.length&&!['teach','works'].includes(use.kind)
  const was=style
  // B1786, B1793: no balconies and flower boxes on a works, an office, a shop or a school.
  if(homeStyles.has(style)&&material!=='wood'&&publicKind(kind,use)){
    if(use?.kind==='works'||/^(garages|hangar|parking)$/.test(kind))style=12
    else if(use?.kind==='office'||h>=15&&use?.kind!=='teach'&&!/^(school|university|college|hospital|kindergarten)$/.test(kind))style=4
    else style=[0,2,3][seed%3]
  }
  return {style,shop,roof:oldTown?14:[14,15,7][seed%3],pitched:h>=4&&h<15&&![4,5,12,13].includes(was)&&![4,12].includes(style)&&seed%5!==0}
}

// B1982: the height of a roof at a point, from what a tile worker can hand over (a function it cannot): the function has it as
// .plan. pitched: two slopes from the ridge at left; hip: slopes up from the ring's edges; back: a top storey that stands back;
// gable: the little roof over a stairwell.
export function roofFrom(plan){
  if(!plan)return undefined
  const {kind}=plan
  let f
  if(kind==='pitched'){
    const {top,rise,x:X,z:Z,dx,dz,width,line}=plan,at=(x,z)=>top-rise*Math.min(1,Math.abs((x-X)*dx+(z-Z)*dz)*2/width)
    f=line?(x,z)=>within(line,x,z)?at(x,z):top-rise:at // B2262: line: the rectangle it stands over, the rest at the eaves
  }
  else if(kind==='lean'){const {low,rise,x:X,z:Z,dx,dz,width,line}=plan;f=(x,z)=>line&&!within(line,x,z)?low:low+rise*Math.max(0,Math.min(1,((x-X)*dx+(z-Z)*dz)/width))} // B2262: one slope
  else if(kind==='hip'){const {y,ring,d,k}=plan;f=(x,z)=>y+(within(ring,x,z)?Math.min(edgeDistance(ring,x,z),d)*k:0)}
  else if(kind==='back'){const {line,top,roof}=plan;f=(x,z)=>within(line,x,z)?top:roof}
  else{const {roof,rise,x:X,z:Z,tx,tz,u,w}=plan;f=(x,z)=>roof+rise*Math.max(0,1-Math.abs((x-X)*tx+(z-Z)*tz-u)/w)}
  f.plan=plan
  return f
}
// Use a ridge only on a near-rectangular plan. Sample the same two
// slopes for the character's feet; complex footprints keep their flat roof.
// B1444: lift is the measured rise (LoD2: the top over the eaves), else it follows the width.
export function pitchedRoof(points,h,top,steep=false,lift){
  if(points.length!==4)return
  let [a,b,c,d]=points
  if(a.distanceTo(b)>a.distanceTo(d))[a,b,c,d]=[b,c,d,a]
  const width=a.distanceTo(b),length=a.distanceTo(d)
  if(width<4||length>50||a.clone().add(c).sub(b).sub(d).length()>.24)return
  const dx=(b.x-a.x)/width,dz=(b.y-a.y)/width
  if(Math.abs((d.x-a.x)*dx+(d.y-a.y)*dz)>.2)return
  const rise=lift??(steep?Math.min(width*.4,h*.4):Math.min(width*.17,2.7,h*.29))
  const left=a.clone().lerp(b,.5),right=c.clone().lerp(d,.5)
  const height=roofFrom({kind:'pitched',top,rise,x:left.x,z:left.y,dx,dz,width})
  return {height,eaves:top-rise,triangles:[[a,b,left],[d,c,right],[a,left,d],[left,right,d],[b,c,left],[left,c,right]]}
}

// B1713: the awnings' colours (art-direction.md palette: terracotta, copper, slate, ochre plaster, blue-grey, cream),
// linear like the vertex tints; and the street level's shade under the plainer floors over it.
const AWNINGS=['#b8523a','#5f9a83','#4a4f55','#dca684','#adc2cf','#efe6d2'].map(c=>new Color(c).toArray())
export const BASE=[.76,.74,.72]
const unitHash=(h,j)=>{let x=Math.imul(h^Math.imul(j+1,0x9e3779b1),0x85ebca6b);x^=x>>>13;x=Math.imul(x,0xc2b2ae35);return (x^x>>>16)>>>0}
// B960: kits collects the 3D parts of the walls (facade-kits.js); without it (the tests) the walls stay flat.
export function facades(kits=null){
  const xyz=new Pile(),uv=new Pile(),indices=new Pile(),tones=new Pile(),rooms=new Pile(),edges=[],dirt=new Pile(),seeds=new Pile(),wears=new Pile() // B1982: piles.js
  // B1617: the blank ends of the house added last (gable-rules.js): [{a, b, low, high}], for its wall adverts.
  let blank=[],last=null,made=null
  const white=[1,1,1],dim=[.48,.57,.72]
  // B1243: the grime at a wall's foot (grime.js): the house's ground height and the wall's strength; near(x,z) gives
  // metres to the nearest street (city.js), Infinity until it is known.
  // B1284: ground(x,z) the ground's height (city.js), so the grime and the plinth's foot follow a slope; null in tests.
  let foot=0,grime=0,near=()=>Infinity,ground=null
  // B1964: the metres from a point to the nearest carriageway, and what a walker stands on there (given a height near it).
  let space=()=>Infinity,footing=null
  // B1238: the house's own seed (material-variety-rules.js): its tone, wear and gloss, its roof's and its parts'.
  let seed=0
  // B1234: the house's kind of wear (wear-rules.js), the top of its walls (the eaves, or a parapet's top) and whether
  // the storey being drawn has another over it, whose rain streaks run on down into it.
  let wearKind=0,wearTop=0,wearAbove=false
  // B960: the outward normal [nx, nz] of the walls being drawn, null where the details are not wanted; skip(k, low)
  // the bays a stairwell or gate takes; free(x, z, n) whether a door of ours may stand there (facade-details.js).
  let facing=null,skip=null,free=null
  // B1713: whole bays the texture of the wall being drawn starts on (a shop front: each house its own first bay).
  let shift=0
  // B1281: the bays of the house's shop fronts, each a quad of its own [its first corner, wall, x, z of its middle], so its
  // window can show what the sign over it sells (sold(), once shop-signs.js has hung them).
  let front=-1
  const storeys=new Map() // how many lit storeys a wall has so far, by the hash of its two ends
  const bayed=[]
  function sold(i,sign,x,z,half){
    const g=goodsOf(sign)
    if(g)for(const [n,wall,bx,bz] of bayed)if(wall===i&&Math.hypot(bx-x,bz-z)<=half+.05)for(let k=0;k<4;k++)rooms.a[n+k]=roomWith(Math.floor(rooms.a[n+k]),g)
  }
  // A wall quad of strip, bays wide; tint multiplies the texture, the street level of a base wall is shaded cool.
  // v0..v1 is the part of the storey drawn (a parapet takes only the plain top of it).
  function wall(a,b,low,high,strip,bays,base=false,tint=white,v0=0,v1=1,lit=true){
    const top=1-(strip+.02+.96*v0)/STRIPS,bottom=1-(strip+.02+.96*v1)/STRIPS
    // B2154: the storeys of one wall have numbers that follow one another: far off they are drawn as one (middle.js), with the same windows lit.
    let room=0
    if(lit){const k=own(a[0]+b[0],a[1]+b[1]),n=storeys.get(k)||0;storeys.set(k,n+1);room=1+(Math.floor(k*900)+n)%900}
    const fa=ground?ground(a[0],a[1]):foot,fb=ground?ground(b[0],b[1]):foot
    const X=b[0]-a[0],Z=b[1]-a[1],wide=Math.sqrt(X*X+Z*Z),wc=wearCode(wearKind,bays,v0===0&&v1===1,wearAbove),parts=strip===6&&front>=0&&Number.isInteger(bays)?bays:1
    for(let q=0;q<parts;q++){
      const s=q/parts,e=(q+1)/parts,n=xyz.length/3,ax=a[0]+(b[0]-a[0])*s,az=a[1]+(b[1]-a[1])*s,bx=a[0]+(b[0]-a[0])*e,bz=a[1]+(b[1]-a[1])*e
      xyz.push(ax,low,az);xyz.push(bx,low,bz);xyz.push(ax,high,az);xyz.push(bx,high,bz)
      // Cool occlusion at street level fades out towards the first floor.
      for(let i=0;i<4;i++)if(base&&i<2)tones.push(dim[0]*tint[0],dim[1]*tint[1],dim[2]*tint[2]);else tones.three(tint)
      const u0=shift+bays/4*s,u1=shift+bays/4*e,f0=fa+(fb-fa)*s,f1=fa+(fb-fa)*e
      uv.push(u0,bottom,u1,bottom);uv.push(u0,top,u1,top);rooms.push(room,room,room,room)
      dirt.push(f0,grime,f1,grime);dirt.push(f0,grime,f1,grime);seeds.push(seed,seed,seed,seed)
      for(let i=0;i<4;i++)wears.push(wearTop,wc,(i&1?e:s)*wide)
      indices.push(n,n+2,n+1);indices.push(n+1,n+2,n+3)
      if(front>=0&&strip===6)bayed.push([n,front,(ax+bx)/2,(az+bz)/2])
    }
    if(kits&&facing&&lit&&v0===0&&v1===1){kits.house(foot,grime,seed);wallDetails(kits,{a,b,low,high,strip,bays,n:facing,tint,foot,skip,free})}
  }
  // B1751: the same wall with the openings of a street under the house in it (cuts, underpass-rules.js openings()) up to
  // the height top: whole bays stand beside them, and what is left up to the opening and over it is plain wall.
  function openWall(cuts,top,a,b,low,high,strip,bays,base=false,tint=white,v0=0,v1=1,lit=true,plain=strip){
    if(!cuts?.length||low>=top)return wall(a,b,low,high,strip,bays,base,tint,v0,v1,lit)
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),at=u=>[a[0]+(b[0]-a[0])*u/len,a[1]+(b[1]-a[1])*u/len],was=[shift,skip]
    for(const q of pierced(len,bays,cuts)){
      if(q.bays){
        shift=was[0]+q.from%4/4;skip=was[1]&&((k,l)=>was[1](k+q.from,l))
        wall(at(q.u0),at(q.u1),low,high,strip,q.bays,base,tint,v0,v1,lit);[shift,skip]=was
      }else{
        const foot=q.open?top:low
        if(foot<high-.01)wall(at(q.u0),at(q.u1),foot,high,plain,.5,base&&!q.open,tint,...(v1-v0<1?[v0,v1]:GABLE.band),false)
      }
    }
  }
  // A flat face of the roof strip (plain colour) through four corners [x,y,z].
  // B1713: wound to face the sky whatever order the corners come in. A roof wound downwards got a normal pointing
  // into the house, so the shadow's normal offset sampled below the roof itself (acne: a fine diagonal moiré that
  // shimmered as the camera moved) and the snow and wet shaders took it for an underside.
  function face(strip,tint,...corners){
    const n=xyz.length/3,[p,q,r]=corners
    if((q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])<0)corners.reverse()
    for(const p of corners){xyz.three(p);uv.push(.5,1-(strip+.5)/STRIPS);tones.three(tint);rooms.push(0);dirt.push(0,0);seeds.push(seed);wears.push(0,0,0)}
    indices.push(n,n+1,n+2);if(corners.length===4)indices.push(n,n+2,n+3)
  }
  // A projecting canopy and front valance. Reuse the striped border of
  // the shop texture so all awnings stay in the shared building draw.
  // B1713: not one awning the length of the house but its shops' own: units of one to three bays, a narrow gap
  // between them, now and then a bay left bare (a door between shops), each unit in its own colour from the palette
  // (the stripes are white and grey; the vertex tint colours them). A short front is one shop in one colour.
  function canopy(a,b,top,width,bays,side){
    const dx=(b[1]-a[1])*side*.67/width,dz=(a[0]-b[0])*side*.67/width,h=Math.floor(seed*1e6)
    const at=f=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],gap=.25/width
    const one=bays<=4&&h%3===0,c=h%AWNINGS.length,step=1+Math.floor(h/7)%(AWNINGS.length-1)
    for(let k=0,j=0;k<bays;j++){
      const r=unitHash(h,j),len=one?bays:Math.min(bays-k,1+r%3)
      // A bare bay between two shops, never at the ends.
      const bare=!one&&j>0&&len===1&&k+1<bays&&(r>>>4)%3===0
      if(!bare){
        const p=at(k/bays+(k?gap:0)),q=at((k+len)/bays-(k+len<bays?gap:0)),tint=AWNINGS[one?c:(c+j*step)%AWNINGS.length]
        const n=xyz.length/3
        for(const [offset,drop,v,light] of [[0,0,.03,1],[1,.31,.095,.93],[1,.49,.125,.7]]){
          for(const e of [p,q]){
            xyz.push(e[0]+dx*offset,top-drop,e[1]+dz*offset)
            uv.push(e===p?0:len/4,1-(6+v)/STRIPS)
            tones.push(light*tint[0],light*tint[1],light*tint[2]);rooms.push(0);dirt.push(0,0);seeds.push(seed);wears.push(0,0,0)
          }
        }
        for(const i of [n,n+2]){indices.push(i,i+2,i+1);indices.push(i+1,i+2,i+3)}
      }
      k+=len
    }
  }
  // Roof triangles over a ring at height y (flat), with its courtyards.
  // B1732: each corner once. The source often has a ring's first corner twice, and with a courtyard the triangles then
  // left slits in the roof or lay over the yard.
  const once=l=>l.filter((p,i)=>!p.equals(l[i?i-1:l.length-1]))
  function flatRoof(points,yards,y,strip,tint=white){
    points=once(points);yards=yards.map(once)
    const all=[...points,...yards.flat()]
    for(const tri of ShapeUtils.triangulateShape(points,yards))face(strip,tint,...tri.map(i=>[all[i].x,y,all[i].y]))
  }
  // B1444: a hipped roof over a plan of any shape (townhouse-rules.js hipped): slopes from the eaves at y to a
  // flat top; null where the plan gives none. Returns the roof's height at a point.
  function hipRoof(line,y,rise,strip,tint){
    const hip=hipped(line,rise,{tols:[.5,1.5],step:.25})
    if(!hip)return null
    const {ring,inner,owner,d,k}=hip,top=y+hip.top,n=ring.length-1
    for(let i=1;i<ring.length;i++){
      const p=[ring[i-1][0],y,ring[i-1][1]],q=[ring[i][0],y,ring[i][1]],r=inner[owner[i%n]],s=inner[owner[i-1]]
      if(owner[i%n]===owner[i-1])face(strip,tint,p,q,[s[0],top,s[1]])
      else face(strip,tint,p,q,[r[0],top,r[1]],[s[0],top,s[1]])
    }
    flatRoof(inner.slice(0,-1).map(([x,z])=>new Vector2(x,z)),[],top,strip,tint)
    if(ring!==line)flatRoof(line.slice(0,-1).map(([x,z])=>new Vector2(x,z)),[],y-.05,strip,tint)
    return roofFrom({kind:'hip',y,ring,d,k})
  }
  // B1964: half a gable's triangle over a wall's top, from its foot at a up to the ridge over b, in the plain part of strip.
  function gableWall(a,b,low,high,strip,tint){
    const n=xyz.length/3,v=k=>1-(strip+.02+.96*GABLE.band[k])/STRIPS,wide=Math.hypot(b[0]-a[0],b[1]-a[1])
    xyz.push(a[0],low,a[1]);xyz.push(b[0],low,b[1]);xyz.push(b[0],high,b[1]);uv.push(0,v(1),.125,v(1));uv.push(.125,v(0))
    for(let k=0;k<3;k++){tones.three(tint);rooms.push(0);dirt.push(foot,grime);seeds.push(seed);wears.push(high,wearCode(wearKind,1,false,false),k?wide:0)}
    indices.push(n,n+1,n+2)
  }
  // B2262: a roof of the countryside (country-roof-rules.js): its corrugated slopes with their ribs down them, the walls over the eaves in the
  // plain part of the house's strip, a window in a gable high enough for one, and a board along each rim.
  function sheets(shape,house,tint,eave){
    const S=house.roofStrip,paint=house.roofTint,row=v=>1-(S+.02+.96*v)/STRIPS
    for(const [p,q,r,s,run] of shape.sheets){
      const n=xyz.length/3,wide=Math.hypot(q[0]-p[0],q[2]-p[2])/13.2,down=Math.min(1,run/8)
      const up=(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])>0
      for(const [c,u,v] of [[p,0,down],[q,wide,down],[r,wide,0],[s,0,0]]){xyz.three(c);uv.push(u,row(v));tones.three(paint);rooms.push(0);dirt.push(0,0);seeds.push(seed);wears.push(0,0,0)}
      if(up){indices.push(n,n+1,n+2);indices.push(n,n+2,n+3)}else{indices.push(n,n+2,n+1);indices.push(n,n+3,n+2)}
    }
    for(const [a,b,tip,ya,yb] of shape.ends)if(tip){
      gableWall(a,tip,ya,house.top,house.wall,tint);gableWall(b,tip,yb,house.top,house.wall,tint)
      const wide=Math.hypot(b[0]-a[0],b[1]-a[1]),rise=house.top-ya
      if(house.attic&&rise>=2&&wide>=4.6)attic(a,b,tip,ya+Math.min(.55,rise*.2),Math.min(1.25,rise*.42),shape,house)
    }else if(ya===yb)wall(a,b,eave,yb,house.wall,.5,false,tint,...GABLE.band,false)
    else gableWall(a,b,ya,yb,house.wall,tint)
    // The boards under the rims: dark eaves, pale gables.
    for(const [p,q] of shape.rims){
      const pale=p[1]!==q[1]&&house.attic,t=pale?RIM:paint.map(v=>v*.55),n=xyz.length/3,v=1-(STRIP.balcony+.09)/STRIPS
      for(const c of [p,q,[p[0],p[1]-.16,p[2]],[q[0],q[1]-.16,q[2]]]){xyz.three(c);uv.push(.02,v);tones.three(t);rooms.push(0);dirt.push(0,0);seeds.push(seed);wears.push(0,0,0)}
      indices.push(n,n+2,n+1);indices.push(n+1,n+2,n+3)
    }
  }
  // The attic's window: the painted window of a small house alone, a hand out of the gable's wall.
  function attic(a,b,tip,low,high,shape,house){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=[(b[0]-a[0])/l,(b[1]-a[1])/l],w=Math.min(1,high*.8)/2,other=shape.ridge.find(q=>q!==tip)
    const out=Math.hypot(tip[0]-other[0],tip[1]-other[1]),n=[(tip[0]-other[0])/out*.04,(tip[1]-other[1])/out*.04],i=xyz.length/3,v=y=>1-(STRIP.battens+y/128)/STRIPS
    for(const [s,y,u,q] of [[-1,low,33,110],[1,low,95,110],[-1,low+high,33,18],[1,low+high,95,18]]){
      xyz.push(tip[0]+t[0]*w*s+n[0],y,tip[1]+t[1]*w*s+n[1]);uv.push(u/512,v(q));tones.three(white);rooms.push(0);dirt.push(foot,0);seeds.push(seed);wears.push(house.top,wearCode(wearKind,1,false,false),0)
    }
    indices.push(i,i+2,i+1);indices.push(i+1,i+2,i+3)
  }
  // A box of walls (no floor) from low to high on the ground plan a,b,c,d, each face one bay of strip.
  function boxWalls(corners,low,high,strip,tint,v0=0,v1=1,details=false){
    const cx=corners.reduce((s,p)=>s+p[0],0)/4,cz=corners.reduce((s,p)=>s+p[1],0)/4
    for(let i=0;i<4;i++){
      const a=corners[i],b=corners[(i+1)%4],len=Math.hypot(b[0]-a[0],b[1]-a[1])||1
      let nx=(b[1]-a[1])/len,nz=-(b[0]-a[0])/len
      if(nx*((a[0]+b[0])/2-cx)+nz*((a[1]+b[1])/2-cz)<0){nx=-nx;nz=-nz}
      facing=details?[nx,nz]:null
      wall(a,b,low,high,strip,1,false,tint,v0,v1)
    }
    facing=null
  }
  // B1751: the inside of a street's passage under a house: its side walls down into the ground, pillars where a wall is
  // open for long, and one flat ceiling over the whole plan (inside the house the walls hide it).
  function underside(plan,points,yards,{gaps,top}){
    const {walls,pillars}=lining(plan,gaps),strip=STRIP.plaster30,shade=[.74,.72,.68],low=(p,q)=>Math.min(foot,ground?Math.min(ground(...p),ground(...q)):foot)-.3
    for(const [p,q] of walls)wall(p,q,low(p,q),top,strip,.5,true,shade,...GABLE.band,false)
    for(const [x,z,dx,dz] of pillars){
      const r=PASS.pillar.w/2,c=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([u,v])=>[x+dx*u-dz*v,z+dz*u+dx*v])
      for(let i=0;i<4;i++)wall(c[i],c[(i+1)%4],low(c[0],c[2]),top,strip,.5,true,shade,...GABLE.band,false)
    }
    points=once(points);yards=yards.map(once)
    const all=[...points,...yards.flat()],v=1-(strip+.02+.96*GABLE.band[0])/STRIPS
    for(const tri of ShapeUtils.triangulateShape(points,yards)){
      const n=xyz.length/3,[p,q,r]=tri.map(i=>all[i])
      const c=(q.y-p.y)*(r.x-p.x)-(q.x-p.x)*(r.y-p.y)>0?[p,r,q]:[p,q,r] // facing down
      for(const e of c){xyz.push(e.x,top,e.y);uv.push(.03,v);tones.three(shade);rooms.push(0);dirt.push(0,0);seeds.push(seed);wears.push(0,0,0)}
      indices.push(n,n+1,n+2)
    }
  }
  // B1444: the balconies, stair tower, lift rooms and setback storey of a housing type.
  function extras(house,outer,line,y,h,roof,parapet,roofAt,towerOut,floors,rise,side,tint,under){
    const n=outer.length,sides=[]
    for(let i=0;i<n;i++){
      const a=outer[i],b=outer[(i+1)%n],len=a.distanceTo(b)
      if(len<.01)continue
      // The outward normal: the plan is wound clockwise when side is -1.
      const tx=(b.x-a.x)/len,tz=(b.y-a.y)/len
      sides.push({a,b,len,tx,tz,nx:tz*side,nz:-tx*side})
    }
    const longest=sides.reduce((m,s)=>s.len>m.len?s:m,sides[0])
    if(!longest)return
    // The long walls: the longest, then those facing the other way along it.
    const along=sides.filter(s=>s.len>=longest.len*.7&&Math.abs(s.tx*longest.tx+s.tz*longest.tz)>.95)
    const front=house.front?along.reduce((m,s)=>house.front(s)<house.front(m)?s:m,longest):longest
    const at=(s,u,out)=>[s.a.x+s.tx*u+s.nx*out,s.a.y+s.tz*u+s.nz*out]
    const b=house.balconies
    if(b&&floors>=(b.from||2))for(const s of b.both?along:[front]){
      const bays=Math.max(1,Math.round(s.len/3.3)),step=s.len/bays
      for(let k=1;k<bays-1;k++){
        if((k-1)%b.every)continue
        const u=(k+.5)*step,w=Math.min(b.width,step*b.every-.4)/2,p0=at(s,u-w,0),p1=at(s,u+w,0),q0=at(s,u-w,b.depth),q1=at(s,u+w,b.depth)
        // B960: a slab under each, rail caps, and on a panel block the loggia walls up the column.
        if(under&&[u-w,u,u+w].some(v=>open(under.gaps,...at(s,v,0),.2)))continue // B1751: none over a street's opening
        if(kits)balconyColumn(kits,{at:at(s,u,0),n:[s.nx,s.nz],w,depth:b.depth,rail:b.rail,y,rise,floors,tint,fins:!!kitFor({type:house.type}).fins})
        for(let j=1;j<floors;j++){
          const f=y+j*rise
          wall(q0,q1,f-.18,f+b.rail,STRIP.balcony,1,false,tint,0,1,false)
          wall(p0,q0,f-.18,f+b.rail,STRIP.balcony,b.depth/3.3,false,tint,0,1,false)
          wall(q1,p1,f-.18,f+b.rail,STRIP.balcony,b.depth/3.3,false,tint,0,1,false)
          face(STRIP.balcony,tint,[p0[0],f,p0[1]],[q0[0],f,q0[1]],[q1[0],f,q1[1]],[p1[0],f,p1[1]])
        }
      }
    }
    const tw=house.tower
    if(tw&&front.len>=tw.w+3&&!(under&&open(under.gaps,...at(front,front.len/2,0),tw.w/2+.3))){
      // The stairwell out of the middle of the front wall, up to the eaves. B1964: it stood 2.5 m over them under a pyramid
      // of its own, a row of towers down a wooden street; now a low gable runs back into the house's roof, and under a
      // flat roof the stairwell ends with the parapet.
      const u=front.len/2,w=tw.w/2,out=towerOut??tw.out,c=[at(front,u-w,-.05),at(front,u+w,-.05),at(front,u+w,out),at(front,u-w,out)]
      const tint2=new Color(tw.tint).toArray(),r=house.roofTint,g=roofAt&&stairGable(tw,roof,y+h,d=>roofAt(...at(front,u,-d)))
      for(let i=0;i<4;i++)wall(c[i],c[(i+1)%4],y-4,y,7,1)
      // B960: the tower's windows framed from the first floor up; its door is at the foot (facade-details.js).
      for(let j=0;j<floors;j++)boxWalls(c,y+j*rise,y+(j+1)*rise,tw.strip,tint2,0,1,j>0)
      const lid=(q,e)=>[q[0],roof+e,q[1]]
      if(g){
        const tip=lid(at(front,u,out+EAVE),g.rise),back=lid(at(front,u,-g.back),g.rise),mid=at(front,u,out)
        for(const s of [-1,1])face(house.roofStrip,r,lid(at(front,u+s*w,0),0),lid(at(front,u+s*w,out+EAVE),0),tip,back)
        for(const s of [-1,1])gableWall(at(front,u+s*w,out),mid,roof,roof+g.rise,tw.strip,tint2)
      }else{
        boxWalls(c,roof,roof+parapet,tw.strip,tint2,0,.06)
        face(house.roofStrip,r,...c.map(q=>lid(q,parapet)))
      }
      house.solids=[{line:[...c,c[0]],h:roof+(g?g.rise:parapet),roofAt:g?roofFrom({kind:'gable',roof,rise:g.rise,x:front.a.x,z:front.a.y,tx:front.tx,tz:front.tz,u,w}):undefined}]
    }
    if(house.machine){
      // Lift and machine rooms on the roof, one for each 26 m of the block along its middle.
      let cx=0,cz=0
      for(const p of outer){cx+=p.x;cz+=p.y}
      cx/=n;cz/=n
      const count=Math.max(1,Math.floor((longest.len-6)/26))
      for(let k=0;k<count;k++){
        const off=(k-(count-1)/2)*26,mx=cx+longest.tx*off,mz=cz+longest.tz*off
        const c=[[-2,-1.6],[2,-1.6],[2,1.6],[-2,1.6]].map(([u,v])=>[mx+longest.tx*u-longest.tz*v,mz+longest.tz*u+longest.tx*v])
        if(!c.every(p=>within(line,...p)))continue
        boxWalls(c,roof,roof+2.4,house.wall,tint,0,.18)
        face(7,white,...c.map(p=>[p[0],roof+2.4,p[1]]))
        // B960: a concrete lid over the lift room, a little wider than it.
        kits?.solid([mx,roof+2.47,mz],[longest.tx,0,longest.tz],[0,1,0],[-longest.tz,0,longest.tx],4.3,.14,3.5,'#a9aaa6')
      }
    }
  }
  return {
    streets(fn){near=fn},
    grounds(fn){ground=fn},
    pavements(room,floor){space=room;footing=floor},
    get blank(){return blank},
    // B1280: the house added last: whether it is a shop and its storeys (city.js puts its corner plate by them).
    get last(){return last},
    // B951: holes are courtyards, left open in the roof and walled like the outline.
    // B1413: cover holds runs [first edge, count, neighbour's height] of edges against another step of the
    // same house (edges count on from the outline through the holes); look is the house's line, height and
    // address, so all its steps share one style.
    // B1444: house is its housing type (housing.js), or null for the general look.
    // B1734: adding() is the same with pauses in a big house, for the tile build.
    add(...house){return finish(this.adding(...house))},
    // B1751: under is the street that runs through the house ({gaps, top}, city.js), or none.
    *adding(line,y,h,address,holes=[],cover,look,house,under){
      const general=!house&&architecture(look?.line||line,look?.h||h,look?look.address:address)
      seed=seedOf(...(look?.line||line)[0])
      const {style,shop,roof:color,pitched,church}=general||{style:house.wall,shop:false,roof:house.roofStrip,church:false,pitched:house.roof!=='flat'||!!house.eaves}
      const tint=house?new Color(house.tint).toArray():white,groundTint=house?.groundTint?new Color(house.groundTint).toArray():tint
      if(house)house.roofTint=house.roofPaint?new Color(house.roofPaint).toArray():house.roofStrip===7?white:[.9,.9,.9]
      const hidden=new Map()
      for(let k=0;cover&&k<cover.length;k+=3)for(let e=cover[k];e<cover[k]+cover[k+1];e++)hidden.set(e,cover[k+2])
      const ring=l=>{const p=l.map(([x,z])=>new Vector2(x,z));if(p[0].equals(p.at(-1)))p.pop();return p}
      const points=ring(line),yards=holes.map(ring),single=!holes.length&&!cover
      // The house's own roof: the LoD2 eaves when it has them, the type's pitch otherwise; a rectangle gets a gable.
      const steep=church||house?.roof==='steep'
      const lift=house?.eaves&&single?h-house.eaves:undefined
      // B2262: a house of the countryside has its own roofs; a shed the model gives no eaves has one slope, its high side to the street.
      let shape=null
      const plan2=house?.country&&single&&(house.eaves||house.lean&&h<=6.5)?once(points).map(p=>[p.x,p.y]):null
      if(plan2){
        const lean=!house.eaves,top=y+h,low=lean?y+h-Math.min(1,Math.max(.35,h*.16)):y+house.eaves,make=flip=>countryRoof(plan2,low,top,{over:house.over,lean,flip})
        shape=make(false)
        if(lean&&shape&&house.front){
          const [p,q]=shape.ridge,far=[[p[0]-shape.w[0]*shape.width,p[1]-shape.w[1]*shape.width],[q[0]-shape.w[0]*shape.width,q[1]-shape.w[1]*shape.width]]
          const s=(a,b,k)=>house.front({a:{x:a[0],y:a[1]},b:{x:b[0],y:b[1]},nx:shape.w[0]*k,nz:shape.w[1]*k})
          if(s(...far,-1)<s(p,q,1))shape=make(true)
        }
        house.top=top
      }
      let slope=shape?{height:roofFrom(shape.plan),eaves:shape.plan.kind==='lean'?shape.plan.low:shape.plan.top-shape.plan.rise,
        triangles:shape.plan.kind==='lean'?null:shape.ends.map(([a,b,m])=>[a,b,m].map(q=>new Vector2(q[0],q[1])))}:pitched&&!holes.length&&pitchedRoof(points,h,y+h,steep,lift),roof=slope?.eaves??y+h,roofAt=slope?.height
      let hip=null
      if(house&&!slope&&pitched&&single&&points.length<=(house.corners||24)){
        const w=house.width||8,rise=lift??(steep?Math.min(w*.4,h*.4):Math.min(w*.17,2.7,h*.29))
        if(rise>=.8&&h-rise>=(house.low?1.6:2.4)){
          const closed=[...line];if(String(closed[0])!==String(closed.at(-1)))closed.push(closed[0])
          // B2262: with eaves where the plan can be drawn a little wider.
          const wide=house.country&&inset(closed,-.35),drop=.35*rise/Math.max(2,w/2)
          hip=wide&&hipRoof(wide,y+h-rise-drop,rise+drop,color,house.roofTint)||hipRoof(closed,y+h-rise,rise,color,house.roofTint)
          if(hip){roof=y+h-rise;roofAt=hip}
        }
      }
      // B1609: a low type stays one storey up to its eaves even where no roof could be laid over its plan.
      if(house?.low&&!slope&&!hip&&house.eaves)roof=Math.min(roof,y+house.eaves)
      // B1659: a gable or steep type whose plan takes no pitched roof is drawn flat, and has no parapet of its own: the
      // general one, or its walls and roof edge got NaN heights.
      const parapet=house?.parapet??.21
      // A newer block's top floor stands back behind a terrace.
      const storey=house?.storey??(church?8:3.35)
      let floors=house?.box?1:MathUtils.clamp(Math.round((roof-y)/storey),1,60),rise=(roof-y)/floors
      let back=null
      if(house?.setback&&single&&!slope&&!hip&&floors>=4){
        const closed=[...line];if(String(closed[0])!==String(closed.at(-1)))closed.push(closed[0])
        const r=inset(closed,house.setback.d),a=l=>Math.abs(l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2)
        if(r&&a(r)>=a(closed)*.35)back=r
      }
      // B1713: the street level of a house of two storeys or more reads apart from the floors over it: a shade darker
      // where its type has no ground floor of its own (a shop's front and a Tallinna maja's stone floor have one).
      const distinct=shop||house?.groundTint||house&&house.ground!==house.wall
      const baseTint=floors>=2&&!distinct&&!church?groundTint.map((v,k)=>v*BASE[k]):groundTint
      const plainTint=floors>=2&&!house?groundTint.map((v,k)=>v*BASE[k]):groundTint // B1902: the plain bays beside a shop
      const top=roof
      if(back){floors--;roof=y+rise*floors}
      if(!slope&&!hip)flatRoof(points,yards,roof,color,house?.roofTint)
      else if(shape){sheets(shape,house,tint,roof);if(shape.main)flatRoof(points,[],roof+.02,color,house.roofTint)}
      else if(slope)for(const tri of slope.triangles)face(color,house?.roofTint||white,...tri.map(p=>[p.x,slope.height(p.x,p.y),p.y]))
      // B1902: the bays of a wall that are shop fronts; all of them in a shop building with no shop mapped in it.
      const trade=shop?(look?look.address:address)?.[6]?.shops:null,outer=ring(line)
      const trading=trade?.length?shopDoors(trade,outer.map((p,i)=>({i,a:[p.x,p.y],b:[outer[(i+1)%outer.length].x,outer[(i+1)%outer.length].y]})).filter(w=>!hidden.has(w.i)),line,within,near):null
      const frontage=(i,width,bays)=>trading?frontsOn(width,bays,trading.filter(q=>q.i===i).map(q=>q.u)):[{from:0,to:bays}]
      const side=ShapeUtils.isClockWise(outer)?-1:1
      const plan=single&&!shop&&!church?blankPlan(outer.map(p=>[p.x,p.y]),h,house?{type:house.type}:{style}):{edges:[],walls:[]}
      const ends=plan.edges
      // B1243: dirtier on the walls along a street; the extras take the house's nearest wall's.
      const kind=house?{type:house.type}:{style:church?16:style}
      wearKind=wallKind(kind);wearTop=roof+(slope||hip?0:parapet)
      let edge=0,closest=Infinity;foot=y
      const canopied=new Map() // B1280: the outer walls with the shop's awning, for its signs; B1902: and which bays have it
      let walled=null
      // B960: the house's kit of 3D parts (facade-kits-rules.js): its entrances and stairwells first, so its walls'
      // frames leave their bays to them.
      const kit=kits&&!church?kitFor(kind):null,plain=outer.map(p=>[p.x,p.y]),sides=kit?sidesOf(plain,side):[]
      let skipOf=()=>null
      const floor=(x,z)=>footing?footing(x,z,y):ground?ground(x,z):y // B1964
      // B1786, B1793: the entrance of a shop box or a school: on its biggest piece, on a long free wall near a street.
      let portal=null
      if(house?.hall&&(single||(look?look.main===line:!cover))){
        const open=(kit?sides:sidesOf(plain,side)).filter(s=>s.len>=8&&!hidden.has(s.i)),score=house.front||(()=>0)
        if(open.length)portal=open.reduce((m,s)=>score(s)-Math.min(s.len,40)*.5<score(m)-Math.min(m.len,40)*.5?s:m)
      }
      if(kit){
        const closed=[...plain,plain[0]]
        free=(x,z,n)=>clearOfPlaces(x,z,closed,kits.places,within)&&!kits.blocked?.(x+n[0]*1.6,z+n[1]*1.6)&&!(under&&open(under.gaps,x,z,1.3))
        kits.house(y,strength(kind,Math.min(...sides.map(s=>near((s.a.x+s.b.x)/2,(s.a.y+s.b.y)/2)))),seed)
        if((single||portal)&&h>=2.6)skipOf=houseDetails(kits,{house,front:portal,kit,outer:plain,side,line:closed,y,rise,floors,roof,parapet,
          tint,free,space,floorAt:floor,flat:!slope&&!hip,score:house?.front||(s=>near((s.a.x+s.b.x)/2+s.nx*4,(s.a.y+s.b.y)/2+s.nz*4))})
      }
      if(late())yield
      bayed.length=0
      for(const points of [outer,...yards]){
       const turn=(ShapeUtils.isClockWise(points)?-1:1)*(points===outer?1:-1)
       for(let i=0;i<points.length;i++){
        if(late())yield
        const a=[points[i].x,points[i].y],b=[points[(i+1)%points.length].x,points[(i+1)%points.length].y]
        const width=points[i].distanceTo(points[(i+1)%points.length]),next=hidden.get(edge++)
        // Against a higher step the wall is inside it; against a lower one only the floors above it show.
        if(width<.01||next>=h)continue
        facing=kit?[(b[1]-a[1])/width*turn,-(b[0]-a[0])/width*turn]:null
        skip=points===outer?skipOf(i):null
        front=kit&&shop&&points===outer?i:-1
        const cuts=under?openings(a,b,under.gaps):null,sky=under?.top
        if(next===undefined&&width>=7&&roof>y+2.6&&!cuts?.length)edges.push(wallEdge(a,b,y-4,roof,width))
        const bays=Math.max(1,Math.round(width/(church?4.5:3.3))),road=near((a[0]+b[0])/2,(a[1]+b[1])/2)
        closest=Math.min(closest,road);grime=strength(kind,road)
        // The plinth: from the base down to below the ground (B1284: a house on a slope shows it on its downhill side).
        if(next===undefined)openWall(cuts,sky,a,b,ground?skirtBottom(y,Math.min(ground(a[0],a[1]),ground(b[0],b[1]))):y-PLINTH.deep,y,7,1)
        if(width<1.6||h<2.6){openWall(cuts,sky,a,b,y,roof,house?style:7,1,false,tint,0,house?.3:1);continue}
        // B1786: a shop box: the ribbed cladding in one piece up to the roof, the glass front in the portal's wall.
        if(house?.box){
          const gate=points===outer&&portal?.i===i&&bays>=3&&!cuts?.length?boxFront(bays,width,rise):null
          const at=k=>[a[0]+(b[0]-a[0])*k/bays,a[1]+(b[1]-a[1])*k/bays]
          const clad=(p,q,low,n)=>wall(p,q,low,roof,style,n,false,tint,...CLAD,false)
          if(cuts?.length)openWall(cuts,sky,a,b,y+Math.max(0,next??0),roof,style,bays,false,tint,...CLAD,false)
          else if(!gate||next!==undefined)clad(a,b,y+Math.max(0,next??0),bays) // over a lower step only what shows
          else{
            const p=at(gate.from),q=at(gate.to)
            if(gate.from>0)clad(a,p,y,gate.from)
            if(gate.to<bays)clad(q,b,y,bays-gate.to)
            clad(p,q,y+gate.high,gate.to-gate.from)
            wall(p,q,y,y+gate.high,STRIP.curtain,gate.to-gate.from)
            if(kits)boxSign(kits,{a:p,b:q,n:facing,y:y+gate.high,room:roof-y-gate.high,trade:house.trade,free})
          }
        }
        // B1617: a blank end in the wall's own plaster, the plain band over the windows stretched over it, unlit.
        else if(points===outer&&next===undefined&&ends.includes(i))openWall(cuts,sky,a,b,y,roof,style,cuts?.length?bays:.5,false,tint,...GABLE.band,false)
        else for(let j=0;j<floors;j++){
          const bottom=y+j*rise
          wearAbove=j<floors-1
          // B1902: the street level in runs of shop front and of plain wall. A wall over a street's opening is all one.
          const runs=j===0&&shop&&!cuts?.length?(points===outer?frontage(i,width,bays):trading?[]:[{from:0,to:bays}]):null
          if(runs&&!(runs.length===1&&runs[0].to-runs[0].from===bays)){
            if(bottom+rise<=y+(next??-1)+.01)continue
            const at=k=>[a[0]+(b[0]-a[0])*k/bays,a[1]+(b[1]-a[1])*k/bays],was=skip,ground=house?house.ground:style
            const lay=(from,to,strip)=>{
              if(to<=from)return
              shift=strip===6?Math.floor(seed*997)%4/4:from%4/4;skip=was&&((k,l)=>was(k+from,l))
              wall(at(from),at(to),bottom,bottom+rise,strip,to-from,true,strip===6?baseTint:plainTint)
              skip=was;shift=0
            }
            let k=0
            for(const r of runs){lay(k,r.from,ground);lay(r.from,r.to,6);k=r.to}
            lay(k,bays,ground)
            continue
          }
          shift=j===0&&shop?Math.floor(seed*997)%4/4:0
          if(bottom+rise>y+(next??-1)+.01)openWall(cuts,sky,a,b,bottom,bottom+rise,j===0?(shop?6:house?house.ground:style):style,bays,j===0,j===0?baseTint:tint,0,1,true,style)
          shift=0
        }
        wearAbove=false
        if(points===outer&&next===undefined&&shop&&width>3&&rise>=3){
          const runs=cuts?.length?[{from:0,to:bays}]:frontage(i,width,bays),at=k=>[a[0]+(b[0]-a[0])*k/bays,a[1]+(b[1]-a[1])*k/bays]
          if(!cuts?.length)for(const r of runs)canopy(at(r.from),at(r.to),y+rise-.08,width*(r.to-r.from)/bays,r.to-r.from,side)
          else for(const q of pierced(width,bays,cuts))if(q.bays){const at=u=>[a[0]+(b[0]-a[0])*u/width,a[1]+(b[1]-a[1])*u/width];canopy(at(q.u0),at(q.u1),y+rise-.08,q.u1-q.u0,q.bays,side)}
          if(runs.length)canopied.set(i,runs)
        }
        // The eaves band, or a flat roof's parapet in the wall's own plain top.
        if(house&&!slope&&!hip)wall(a,b,roof,roof+parapet,style,bays,false,tint,0,.06,false)
        else if(!shape||shape.main)wall(a,b,roof,roof+(slope||hip?.09:.21),color,1,false,house?.roofTint||white)
        if(kit?.coping&&!slope&&!hip)coping(kits,a,b,facing,roof+parapet)
       }
      }
      facing=skip=null
      grime=strength(kind,closest)
      if(under)underside({line,holes},points,yards,under)
      if(kit&&single)roofThings(kits,kit,{plain,sides,y,h,roof,slope,hip,flat:!slope&&!hip&&!back,house})
      // B1279: the house's pipes, gas pipe, air conditioners, dishes and meter cabinet, and what stands on its flat
      // roof (utilities.js), while the tile's kits have room left for them.
      if(kit&&h>=2.6&&!(kits.count>=MOST*.92)){
        const util={look:house?{type:house.type}:{style,shop},tag:(look?look.address:address)?.[4]}
        if(late())yield
        kits.house(y,grime,seed)
        if(single){
          const ridge=slope?.triangles?[slope.triangles[1][2].x-slope.triangles[0][2].x,slope.triangles[1][2].y-slope.triangles[0][2].y]:null
          const hu={...util,plain,side,y,roof,top:roof+(slope||hip?0:parapet),flat:!slope&&!hip,
            ridge:ridge&&ridge.map(v=>v/(Math.hypot(...ridge)||1)),floors,rise,ground:shop?6:house?house.ground:style,fronts:shop?canopied:null,upper:style,style,
            doors:skipOf.doors||[],ends,balconies:house?.balconies,free,floorAt:floor,score:house?.front||(s=>near((s.a.x+s.b.x)/2+s.nx*4,(s.a.y+s.b.y)/2+s.nz*4))}
          // B1283: its doormat, mailboxes and notice board, the things on its balconies and in its windows (story-props.js).
          houseStories(kits,hu,walled=houseUtilities(kits,hu)) // B1280: the walls kept, for the shop signs
        }
        // A roof round courtyards too (its things kept off them), and each flat step of a LoD2 house its own.
        if(late())yield
        if(!slope&&!hip&&h>=6){
          const inner=back&&back.slice(0,String(back[0])===String(back.at(-1))?-1:undefined),open=holes.map(r=>String(r[0])===String(r.at(-1))?r:[...r,r[0]])
          roofUtilities(kits,{...util,plain:inner||plain,inside:(l,x,z)=>within(l,x,z)&&!open.some(r=>within(r,x,z)),roof:back?top:roof,vents:!back&&!!kit.vents&&single,
            lifts:!back&&single&&house?.machine?Math.max(1,Math.floor((Math.max(...sides.map(s=>s.len))-6)/26)):0})
        }
      }
      // B1280: a shop's signs over its awnings, clear of what the utilities and stories put on its walls (shop-signs.js).
      if(kit&&shop&&canopied.size&&!(kits.count>=MOST*.95)){
        kits.house(y,grime,seed)
        shopSigns(kits,{plain,side,y,floors,rise,top:roof+(slope||hip?0:.21),flat:!slope&&!hip,upper:style,style,doors:skipOf.doors||[],ends,free,
          score:s=>near((s.a.x+s.b.x)/2+s.nx*4,(s.a.y+s.b.y)/2+s.nz*4),edges:canopied,shops:trading,address,line,sold},walled)
      }
      last={shop:!!shop,floors,rise}
      blank=plan.walls.filter(([a,b])=>!(under&&openings(a,b,under.gaps).length)).map(([a,b])=>({a,b,low:y,high:roof}))
      if(back){
        // The top storey on the inset ring, its own roof and parapet.
        const inner=ring(back),turn=ShapeUtils.isClockWise(inner)?-1:1
        wearTop=top+.3
        flatRoof(inner,[],top,color,house.roofTint)
        for(let i=0;i<inner.length;i++){
          const a=[inner[i].x,inner[i].y],b=[inner[(i+1)%inner.length].x,inner[(i+1)%inner.length].y],width=inner[i].distanceTo(inner[(i+1)%inner.length])
          if(width<.01)continue
          facing=kits?[(b[1]-a[1])/width*turn,-(b[0]-a[0])/width*turn]:null
          wall(a,b,roof,top,house.setback.top,Math.max(1,Math.round(width/3.3)),false,white)
          wall(a,b,top,top+.3,color,1,false,house.roofTint)
          if(facing)coping(kits,a,b,facing,top+.3)
        }
        facing=null
        roofAt=roofFrom({kind:'back',line:back,top,roof})
      }
      if(house&&single)extras(house,outer,line,y,h,roof,slope||hip?.09:parapet,roofAt,skipOf.out,floors,rise,side,tint,under)
      return roofAt
    },
    // B1982: all the walls as finished arrays, which a tile worker hands over (houses-job-rules.js) and facades.js hangs up.
    *geometry(){
      if(made||!xyz.length)return made
      const position=float32(xyz),index=corners(indices)
      made={index,edges,attributes:[['position',3,position],['color',3,float32(tones)],['room',1,float32(rooms)],['grime',2,float32(dirt)],['variety',1,float32(seeds)],
        ['wearAt',3,float32(wears)],['uv',2,float32(uv)]]} // B1234; B1229: and the metres along the wall
      // B1837: they are in the geometry now; the houses' roofAt lives as long as the tile and would keep these lists too.
      for(const l of [xyz,uv,indices,tones,rooms,dirt,seeds,wears])l.clear()
      made.attributes.push(['normal',3,yield* normalsOf(position,index)])
      return made
    },
    // The walls of all the tile's houses, made elsewhere.
    adopt(walls){made=walls}
  }
}
const RIM=[.8,.79,.75] // B2262: a gable's white boards
const EAVE=.14 // B1964: how far a stairwell's gable stands out over its front
// B1786: a shop box's cladding: the ribs of the works' strip over its windows, stretched from the ground to the roof.
const CLAD=[.03,.16]
// Its glass front: up to seven bays (one on a short wall) round the entrance in the wall's middle bay (houseDetails lobby).
export function boxFront(bays,width,rise){
  const mid=Math.floor(bays/2),side=bays>=18?3:bays>=9?2:bays>=5?1:0
  return {from:mid-side,to:mid+side+1,high:Math.min(4.2,rise*.62)}
}
// B960: the vents of a flat roof and the chimney of a pitched one (facade-details.js), by the house's kit.
function roofThings(kits,kit,{plain,sides,y,h,roof,slope,hip,flat,house}){
  const line=[...plain,plain[0]],longest=sides.reduce((m,s)=>!m||s.len>m.len?s:m,null)
  if(!longest)return
  let cx=0,cz=0
  for(const [x,z] of plain){cx+=x;cz+=z}
  cx/=plain.length;cz/=plain.length
  let lo=Infinity,hi=-Infinity
  for(const [x,z] of plain){const v=-(x-cx)*longest.tz+(z-cz)*longest.tx;lo=Math.min(lo,v);hi=Math.max(hi,v)}
  const n=[longest.tx,longest.tz],pick=Math.abs(Math.imul(Math.round(cx*10),73856093)^Math.imul(Math.round(cz*10),19349663))
  if(kit.vents&&flat&&h>=6)roofVents(kits,{c:[cx,cz],longest,roof,line,inside:within,width:hi-lo})
  if(!kit.chimney||h>16||!house&&pick%3===0)return
  if(slope?.triangles){
    const [l,r]=[slope.triangles[0][2],slope.triangles[1][2]],f=pick%2?.3:.7,off=pick%4<2?.75:-.75
    const len=Math.hypot(r.x-l.x,r.y-l.y)||1,x=l.x+(r.x-l.x)*f+(r.y-l.y)/len*off,z=l.y+(r.y-l.y)*f-(r.x-l.x)/len*off
    chimney(kits,{x,z,n,roofAt:slope.height,ridge:y+h})
  }else if(hip&&within(line,cx,cz)){
    const at=hip(cx,cz)
    if(at!==undefined)chimney(kits,{x:cx,z:cz,n,roofAt:hip,ridge:at})
  }
}
// The distance from a point to the nearest edge of a closed ring.
function edgeDistance(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,f=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    best=Math.min(best,Math.hypot(x-a-dx*f,z-b-dz*f))
  }
  return best
}
