// B1763: the street names and numbers on the houses of a tile (street-name-rules.js has the rules): city.js and townhouse.js
// note each house with an address (t.numbered), and once all the walls are up this finds a free place on the wall by its
// street: off the windows, doors, pipes, boards and balconies (the kits' parts, facade-kits.js onWall), the painted windows
// and shop fronts, the game's own doors and whatever stands against the wall. t.plates gets the signs; addresses.js draws
// them in the tile's one mesh of names, and the posters, tags and adverts keep clear of them.
import {late,finish} from './build-steps.js'
import {within} from './roadway.js'
import {distance} from './shapes.js'
import {keepClear} from './utility-rules.js'
import {heightAt} from './facade-kits-rules.js'
import {glassOf,AWNING} from './shop-sign-rules.js'
import {boxFront} from './facades.js'
import {frontageFor} from './places.js'
import {frontsOf,cornerOf,sizeOf,kindsFor,spotOn,wishes,SPOT,WALL} from './street-name-rules.js'

// The painted openings of a wall's storeys between the heights from and to over the house's foot: look {ground, upper
// (strips), floors, rise, shop, box, typed (a housing type)}.
export function painted(len,look,from=0,to=6.5){
  if(!look)return []
  const {ground,upper,floors,rise,shop,box}=look,bays=Math.max(1,Math.round(len/3.3)),out=[]
  if(len<1.6)return look.typed?[[0,len,from,to]]:[] // a type's short wall shows a slice of its picture (facades.js)
  if(box){const g=boxFront(bays,len,rise);return bays>=3?[[len*g.from/bays,len*g.to/bays,0,g.high+2.6]]:[]}
  // A shop house has its shop fronts in some bays of the street level and its plain wall in the others (facades.js): clear of both.
  for(let j=0;j<floors;j++)for(const strip of j?[upper]:shop?[6,ground]:[ground]){
    const low=j*rise,high=low+rise
    if(high<from||low>to)continue
    const band=(p,q)=>out.push([0,len,p,q])
    // Glass from bay to bay leaves the band at the floor (the office, the curtain wall) or over and under it (a school).
    if(strip===4)band(heightAt(96,low,high),high)
    else if(strip===26)band(heightAt(108,low,high),high)
    else if(strip===28)band(heightAt(102,low,high),heightAt(28,low,high))
    else if(strip===6){
      const step=len/bays
      for(let k=0;k<bays;k++){const g=glassOf(k,step,rise);out.push([g.u0,g.u1,low,g.y1+.1])}
      if(len>3&&rise>=3)out.push([0,len,rise-AWNING.valance-.1,rise+.03])
    }else if(len/bays<1.8)band(low,high) // its window is painted, but too small for a frame (openings())
    else out.push(...keepClear(len,{storeys:[{low,high,strip,bays}],plate:false}))
  }
  return out
}

// Puts up the signs of t.numbered: [{line, address, y (the foot), top (the wall's), look, gaps (passages through it),
// parts(edge, low, high) (what is painted on a wall of another kind)}].
export function* houseSigns(t){
  const near=[],list=t.numbered||[]
  if(!list.length)return
  const ways=[...t.ways,...t.reach||[]].filter(w=>w.name&&!w.off),boxes=t.solids.filter(o=>o.line),posts=t.solids.filter(o=>!o.line)
  // The game's own doors to its places, put up later (places.js).
  const doors=[]
  for(const p of t.places||[]){
    if(!Number.isFinite(p.x))continue
    if(late())yield
    const d=p.door?{x:p.door[0],z:p.door[1]}:frontageFor(p,t.solids,(b,x,z,r)=>b.line?within(b.line,x,z):Math.hypot(b.x-x,b.z-z)<r)
    if(d)doors.push([d.x,d.z,2])
  }
  for(const k of t.keep||[])if(k[2]<=4.5&&k[3]!=='car')doors.push([k[0],k[1],Math.min(k[2],2.4)])
  if(t.kits.sorting)yield* t.kits.sorting(t.height) // B1837: ahead, in steps
  for(const q of list){
    if(late())yield
    const {line,address:[ax,az,street,number],y}=q
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(const [x,z] of line){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
    const by=boxes.filter(o=>o.maxX>x0-2.5&&o.minX<x1+2.5&&o.maxZ>z0-2.5&&o.minZ<z1+2.5),inOne=(list,x,z)=>{for(let k=0;k<list.length;k++){const o=list[k];if(x>o.minX&&x<o.maxX&&z>o.minZ&&z<o.maxZ&&within(o.line,x,z))return true}return false},inOther=(x,z)=>inOne(by,x,z)
    const loose=posts.filter(o=>Math.abs(o.x-(x0+x1)/2)<(x1-x0)/2+5&&Math.abs(o.z-(z0+z1)/2)<(z1-z0)/2+5)
    if(late())yield
    const about=ways.filter(w=>distance(w.line,(x0+x1)/2,(z0+z1)/2,WALL.reach+Math.hypot(x1-x0,z1-z0)/2)<Infinity)
    if(late())yield
    const fronts=frontsOf(line,street,about,(x,z)=>!inOther(x,z))
    const walls=new Map()
    // B1982: the doors and entrances that can be at one of its walls: each wall went through all the tile's.
    const close=(x,z,r)=>x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r,doorsBy=doors.filter(d=>close(d[0],d[1],2.3+d[2])),entries=(t.kits.entrances||[]).filter(d=>close(d.x,d.z,2.3))
    // What is on a wall, over the house's foot.
    const wallOf=e=>walls.get(e.i)||finish(walling(e)),walling=function*(e){
      if(walls.has(e.i))return walls.get(e.i)
      // The street may lie well over or under the house's foot: the storeys that stand by it.
      const ground=u=>{const f=Math.max(0,Math.min(e.len,u));return t.height(e.a[0]+e.tx*f+e.nx,e.a[1]+e.tz*f+e.nz)-y}
      const heights=[0,e.len/2,e.len].map(ground),low=Math.min(...heights)+1.5,high=Math.max(...heights)+5
      const rects=[...t.kits.onWall(e,y+low,y+high,t.height).map(([a,b,c,d])=>[a,b,c-y,d-y]),...q.parts?q.parts(e,low,high):painted(e.len,q.look,low,high)]
      // Where the wall is hidden (a neighbour, a stair tower, a machine) or open (a passage).
      if(late())yield
      const n=Math.max(1,Math.ceil(e.len/.4))
      // B1982: of the houses about those this wall comes near: asked twice every .4 m of it.
      const [fx,fz]=e.a,[tx,tz]=[fx+e.tx*e.len,fz+e.tz*e.len],beside=by.filter(o=>o.maxX>Math.min(fx,tx)-1.4&&o.minX<Math.max(fx,tx)+1.4&&o.maxZ>Math.min(fz,tz)-1.4&&o.minZ<Math.max(fz,tz)+1.4)
      for(let k=0;k<=n;k++){
        if(k%8===7&&late())yield
        const u=e.len*k/n,x=e.a[0]+e.tx*u,z=e.a[1]+e.tz*u,ox=x+e.nx*.35,oz=z+e.nz*.35
        if(inOne(beside,ox,oz)||inOne(beside,x+e.nx*1.3,z+e.nz*1.3)||loose.some(o=>Math.abs((ox-o.x)*o.c-(oz-o.z)*o.s)<o.w/2&&Math.abs((oz-o.z)*o.c+(ox-o.x)*o.s)<o.d/2)||
          q.gaps?.some(g=>distance(g.line,x,z)<g.half+.2))rects.push([u-.3,u+.3,-9,99])
      }
      for(const [x,z,r] of doorsBy){
        const dx=x-e.a[0],dz=z-e.a[1],u=dx*e.tx+dz*e.tz
        if(Math.abs(dx*e.nx+dz*e.nz)<2.2&&u>-r&&u<e.len+r)rects.push([u-r,u+r,-9,ground(u)+4.3])
      }
      if(late())yield
      const own=entries.map(d=>[(d.x-e.a[0])*e.tx+(d.z-e.a[1])*e.tz,Math.abs((d.x-e.a[0])*e.nx+(d.z-e.a[1])*e.nz)]).filter(([u,o])=>o<2.2&&u>0&&u<e.len).map(([u])=>u)
      const w={rects,doors:own,ground}
      walls.set(e.i,w);return w
    }
    // The first of kinds that finds a place on wall e: near the corner, else beside the entrance or an end.
    const put=function*(e,kinds,corner,text,stray){
      if(late())yield
      const w=yield* walling(e)
      for(const kind of kinds){
        if(late())yield
        const s=sizeOf(kind,text,number)
        for(const want of wishes(e.len,s.w,{corner,doors:w.doors,x:line[0][0],z:line[0][1]})){
          const at=spotOn(w.rects,e.len,s,{want,ground:w.ground(want),top:q.top-y,stray})
          if(!at)continue
          const k=SPOT.out
          return {...s,x:+(e.a[0]+e.tx*at.u+e.nx*k).toFixed(3),y:+(y+at.y).toFixed(3),z:+(e.a[1]+e.tz*at.u+e.nz*k).toFixed(3),nx:e.nx,nz:e.nz,
            text:s.rows.map(r=>r.t).join(' '),street:kind==='number'?'':text,edge:e.i}
        }
      }
      return null
    }
    let sign=null,at=null,corner=null
    const worst=(fronts[0]?.cost??0)+15
    for(const [n,e] of fronts.slice(0,4).entries()){
      if(n&&e.cost>worst)break
      corner=cornerOf(e,street,about)
      sign=(corner&&(yield* put(e,kindsFor(ax,az,true),corner.end,street,SPOT.stray)))||(yield* put(e,kindsFor(ax,az,!!corner),null,street,SPOT.stray))||(yield* put(e,['number'],null,street,99))
      if(sign){at=e;break}
    }
    if(!sign){(t.unsigned??=[]).push([street+' '+number,ax,az,fronts.length,...fronts.slice(0,2).map(e=>[e.len,e.d,wallOf(e).rects.length])]);continue}
    // Two outlines over each other (a mapped house and its measured parts) get one sign, and a front with one address too.
    sign.address=street+' '+number
    if(near.some(p=>{const dx=p.x-sign.x,dz=p.z-sign.z,d=Math.hypot(dx,dz);return d<1.5||p.address===sign.address&&d<40&&p.nx*sign.nx+p.nz*sign.nz>.98&&Math.abs(dx*sign.nx+dz*sign.nz)<.5}))continue
    near.push(sign);t.plates.push(sign)
    // A corner house has the other street's name on its wall there.
    if(corner){
      const p=corner.end?at.b:at.a
      if(late())yield
      const side=frontsOf(line,corner.street,about.filter(w=>w.name===corner.street),(x,z)=>!inOther(x,z)).filter(e=>e.i!==at.i&&Math.abs(e.nx*at.nx+e.nz*at.nz)<.8&&Math.min(Math.hypot(e.a[0]-p[0],e.a[1]-p[1]),Math.hypot(e.b[0]-p[0],e.b[1]-p[1]))<4&&e.d<WALL.corner+4)[0]
      if(side){
        const end=Math.hypot(side.a[0]-p[0],side.a[1]-p[1])<Math.hypot(side.b[0]-p[0],side.b[1]-p[1])?0:1,s=yield* put(side,['name'],end,corner.street,SPOT.stray)
        if(s){near.push(s);t.plates.push(s)}
      }
    }
  }
}
