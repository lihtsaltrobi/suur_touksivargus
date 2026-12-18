import {T,box,cyl,orb,group,sign,batch,dispose,ink,white} from './art.js'
import {menuFor,meal,label,atCounter} from './eatery.js'
import {looks} from './food-art.js'
import {brandSign} from './brand-sign.js'
import {museum} from './raeapteek-rules.js'
import {serves as ermServes} from './erm-rules.js'
import {typeOf} from './shop-room-rules.js'
import {shopRoom} from './shop-room-art.js'

// Choose an exterior edge of the containing building, or the nearest
// footprint when the registry point is on the pavement.
export function frontageFor(place,walls,inside){
  let score=Infinity,door
  for(const b of walls){
    if(!b.line||place.x<b.minX-24||place.x>b.maxX+24||place.z<b.minZ-24||place.z>b.maxZ+24)continue
    const contains=inside(b,place.x,place.z,0)
    for(let i=1;i<b.line.length;i++){
      const [x,z]=b.line[i-1],[u,v]=b.line[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
      if(len<1.6)continue
      const f=Math.max(.8/len,Math.min(1-.8/len,((place.x-x)*dx+(place.z-z)*dz)/(len*len)))
      const X=x+dx*f,Z=z+dz*f,d=Math.hypot(X-place.x,Z-place.z)
      const rank=contains?d:d+100
      if(rank>=score||(!contains&&d>24))continue
      for(const side of [-1,1]){
        const nx=side*dz/len,nz=-side*dx/len
        const a=X+nx*1.1,c=Z+nz*1.1
        if(inside(b,X+.1*nx,Z+.1*nz,0)||walls.some(o=>inside(o,a,c,.65)))continue
        door={x:a,z:c,a:Math.atan2(nx,nz)};score=rank;break
      }
    }
  }
  return door
}

export function entrances(town,p,inside){
  let closest,range=2.4
  const tiles=[...town.tiles.values()];let turn=1
  for(const t of tiles){
    if(!t.built||!t.places?.length||Math.abs(t.x-p.x)>280||Math.abs(t.z-p.z)>280)continue
    // B1385: again only when the houses near its places have changed, and one tile at a time.
    const close=tiles.filter(o=>o===t||t.places.some(q=>Math.abs(q.x-o.x)<270&&Math.abs(q.z-o.z)<270))
    if((!t.doorSources||close.length!==t.doorSources.length||close.some(o=>!t.doorSources.includes(o.solids)))&&turn-->0){
      if(t.entryGroup)dispose(t.entryGroup)
      t.entryGroup=group(t.dynamic);t.doors=[]
      t.doorSources=close.map(o=>o.solids)
      const walls=tiles.flatMap(o=>o.solids)
      for(const place of t.places){
        if(place.id===museum)continue // B1473: Raeapteek's own door (shop-art.js) serves this house
        if(ermServes(place))continue // B1613: Eesti Rahva Muuseum's own doors (erm.js) serve it and its theatre
        // B1442: the mall's door stands where its landmark's walk-in porch is (tools/pack-shops.mjs).
        const door=place.fixed?{x:place.door[0],z:place.door[1],a:place.door[2]}:frontageFor(place,walls,inside)
        if(!door){
          // A point without a mapped building still has a source card.
          const {x,z}=place,y=town.height(x,z)
          const g=group(t.entryGroup,x,y,z)
          box(g,ink,0,1,0,.09,2,.09)
          sign(g,'i',0,2,0,.6,.6,'#125967','#fff',true)
          t.doors.push({x,y,z,places:[place],info:true})
          continue
        }
        const same=t.doors.find(o=>!o.info&&Math.hypot(o.x-door.x,o.z-door.z)<2.2)
        if(same){same.places.push(place);continue}
        const {x,z,a}=door,y=town.height(x,z)
        const g=group(t.entryGroup,x,y,z,a)
        // B1529: the shut door's parts, so a room built behind it (interiors.js) can take them away for its open one.
        const shut={parts:[]}
        for(const o of [box(g,0x125967,0,1.22,-.97,1.56,2.44,.19),box(g,0x56cabb,0,1.25,-.86,1.26,2.23,.064),
          box(g,0x173b4d,0,1.73,-.81,1.06,.98,.06),orb(g,0xffd57a,.41,.92,-.78,.17,.17,.17)])o.userData.thing=shut
        brandSign(g,place,0,place.sign?2.86:2.75,-.81,3.8,place.sign?.74:.53,'#103b45','#b8fff0')
        t.doors.push({...door,y,places:[place],shut})
      }
      batch(t.entryGroup)
    }
    for(const door of t.doors||[]){
      const d=Math.hypot(door.x-p.x,door.z-p.z)
      if(d<range&&Math.abs(door.y-p.y)<2){range=d;closest=door}
    }
  }
  return closest
}
// B1453: what E does at a door from entrances(). One place is entered at once, a door that
// several places share asks which one, and an information post shows its record.
export const doorway=door=>door.info?'info':door.places.length>1?'choose':'enter'

// B1529: open, the room stands in its house in the city (interiors.js): the front wall has the street door's opening
// instead of a painted door, the floor ends at the facade and the room is h metres tall, as low as the house allows.
export function furnish(w,place,menu,{open=false,h=7,size}={}){
  // B1442: a shop from the map has a room of its own kind and size (shop-room-art.js).
  if(typeOf(place))return shopRoom(w,place,{open,h,size})
  const g=w.root,kind=place.kind,club=kind==='ooklubi',dark=club||kind==='kino'
  const color=dark?0x342551:0xe9ba83,trim=dark?0xe362b0:0x157679
  box(g,dark?0x20203a:0xbf865f,0,-.12,open?-.1:0,15,.24,open?15.7:16)
  for(const d of [-1,1]){
    w.wall(7*d,0,.4,15,h,color)
    if(open&&d>0){
      // Both sides of the opening, 1.6 m wide, and the wall over it; their solids are the room's (interior-rules.js front).
      for(const s of [-1,1])box(g,color,s*4,h/2,7.5,6.4,h,.4)
      box(g,color,0,(2.5+h)/2,7.5,1.6,h-2.5,.4)
    }else w.wall(0,7.5*d,14,.4,h,color)
    box(g,trim,7*d,Math.min(3.65,h-.6),0,.5,.22,14.8)
    for(let i=0;i<5;i++){
      const z=-5.4+i*2.7
      box(g,ink,6.76*d,2,z,.17,2.56,2.22)
      box(g,dark?0x975da2:0xbce7ed,6.65*d,2,z,.08,2.28,1.98)
      box(g,trim,6.56*d,2,z,.12,2.36,.1)
    }
  }
  box(g,color,0,h-.09,0,14,.2,15)
  if(!open)box(g,trim,0,1.4,7.21,2.24,2.8,.17)
  sign(g,open?'TÄNAVALE':'TÄNAVALE · X',0,3.25,7.06,3,.54,'#12565a').rotation.y=Math.PI
  brandSign(g,place,0,Math.min(3.8,h-.7),-7.12,place.sign?6:8,place.sign?1.15:.95,'#14283b','#ffe6ab')
  if(club){
    const panels=[]
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)
      panels.push(box(g,[0x382365,0x9652ed,0xe34988,0x39bad8][(i+j+8)%4],i,.015,j,.96,.04,.96))
    w.wall(0,-5,6,1,1.2,ink)
    for(const x of [-4,4]){
      w.wall(x,-5,1.45,1.6,2.8,ink)
      for(const y of [.8,2])orb(g,trim,x,y,-4.18,1.03,1.03,.22)
    }
    const ball=orb(g,0xacf4ff,0,Math.min(4.7,h-.85),0,1.5,1.5,1.5)
    return t=>{ball.rotation.y=t;panels.forEach((m,i)=>m.visible=(Math.floor(t*2)+i)%5!==0)}
  }
  if(['kino','teater','kontserdimaja','kultuurikeskus'].includes(kind)){
    box(g,white,0,1.94,-7,8,2.54,.12)
    w.wall(0,-5,10,3,.3,trim)
    for(const side of [-1,1])for(let i=0;i<4;i++){
      w.wall(3*side,i*1.65-1,4.3,.73,.6,trim)
      box(g,0x943750,side*3,.86,i*1.65-.66,4.3,.69,.16)
    }
  }else if(kind==='muuseum'||kind==='raamatukogu'){
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=side*3.7,z=i*2.75-4.6
      w.wall(x,z,2.6,.94,1,trim)
      if(kind==='muuseum')orb(g,[0xf9725d,0xffd453,0x4654af,0x665253][i],x,1.82,z,1.4,1.7,.91)
      else for(let j=0;j<12;j++)box(g,[0x721836,0xe89228,0x14283b][j%3],x-1.08+j*.19,1.42,z,.17,.84,.51)
    }
  }else{
    w.wall(0,-4.8,8,1.3,1.1,trim)
    // B908: OSM places by the stations get a counter of their own kind.
    if(menu){
      box(g,0x905331,0,1.08,-4.8,8.12,.08,1.4)
      box(g,0xfac978,0,.92,-4.14,8,.045,.04)
      menu.forEach((key,i)=>{
        const x=(i-1)*2.6,item=meal(key),sample=group(g,x,1.12,-4.57)
        cyl(g,white,x,1.14,-4.57,.82,.04,.82)
        sample.scale.setScalar(1.55)
        looks[item.look](sample,1)
        const bounds=new T.Box3().setFromObject(sample)
        sample.position.y+=1.16-bounds.min.y
        sign(g,item.name,x,2.1,-5.18,2.52,.46,'#123b3a','#fff3c9')
        box(g,trim,x,1.61,-5.21,.04,.98,.04)
      })
    }else sign(g,{majutus:'VASTUVÕTT',pood:'KASSA',apteek:'APTEEK',pank:'KLIENDID',post:'PAKID',vald:'INFO',kool:'INFO',kirik:'KÜÜNLAD'}[kind]||'KOHV',0,1.6,-4.82,2.4,.58)
    for(const side of [-1,1])for(const z of [-1,3]){
      const x=side*3.7
      w.wall(x,z,1.9,1.2,.87,0x78472f)
      box(g,0xeac88b,x,.88,z,2,.12,1.34)
      for(const d of [-1,1])w.wall(x,z+d*1.1,1.2,.64,.5,trim)
      orb(g,0x57a866,x,1.19,z,.5,.56,.47)
    }
  }
  batch(g)
}

// B893: features furnish a place's room further: fn(w,place) gives {tick(now)→text,exit()} or nothing.
export const extras=[]
export function visit(place){
  const menu=menuFor(place)
  let animate,world,more=[]
  return {id:'place-'+place.id,manifest:{name:place.name,peaceful:true},canDress:()=>!!typeOf(place)?.dress,
    enter(w){world=w;w.warp((w.net.id%5-2)*.7,5.5);animate=furnish(w,place,menu);more=extras.map(f=>f(w,place)).filter(Boolean)},
    tick(){
      const now=world.now()/1000
      animate?.(now)
      const {x,z}=world.p,key=atCounter(menu,x,z),said=more.map(m=>m.tick?.(now)).filter(Boolean)
      if(key)world.prompt('E',label(key),()=>world.eat?.(key))
      return [place.type+(menu?' · vali leti ees liikudes · E telli · F söö või joo':''),...said,'X tänavale'].join(' · ')
    },
    exit(){more.forEach(m=>m.exit?.());more=[];world=animate=null}
  }
}
