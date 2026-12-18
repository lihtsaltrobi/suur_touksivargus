// B1442: the room of a shop from the map (shop-room-rules.js layout): walls of its size, the floor plan's shelves,
// fridges, racks, tables and buckets filled with made-up goods, the till and the shop's name on the back wall. Every
// part is a shared box, ball or tube, batched at the end into one instanced mesh per shape (art.js batch), so a room
// full of goods is a handful of draw calls. w is the room's world: root, wall(x,z,w,d,top,colour) for parts that block.
import {box,cyl,orb,group,sign,batch,ink,white} from './art.js'
import {brandSign} from './brand-sign.js'
import {layout,sizes,typeOf,units,anchor} from './shop-room-rules.js'

// A small fixed sequence from the place's id, so the same shop always looks the same.
function seq(id){let s=(Math.abs(id|0)%2147483646)+1;return ()=>(s=s*16807%2147483647)/2147483647}
const words={toit:['PIIM','LEIB','PUU- JA KÖÖGIVILI','KÜLMIK'],kiosk:['AJAKIRJAD','MAIUSED'],riided:['UUS KOLLEKTSIOON','PROOVIKABIIN'],
  kingad:['SAAPAD','TOSSUD'],apteek:['RETSEPTID','VITAMIINID'],ilu:['KREEMID','LÕHNAD'],elektroonika:['TELERID','TELEFONID'],
  raud:['NAELAD','VÄRVID','TÖÖRIISTAD'],sisustus:['VALGUS','TEKSTIIL'],pagar:['VÄRSKE SAI','KOOGID'],lilled:['KIMBUD','POTILILLED'],
  raamat:['UUED RAAMATUD','LASTELE'],alko:['VEINID','KALI JA MAHL'],kalts:['KÕIK €2','VINTAGE'],loom:['KASSIDELE','KOERTELE'],sport:['JOOKS','TALI']}

export function shopRoom(w,place,{open=false,h=7,size}={}){
  const k=typeOf(place)
  size??=(k.sizes||sizes)[0]
  const l=layout(place.shop,size),{X,zb,zf}=l,g=w.root,r=seq(place.id),pick=list=>list[Math.floor(r()*list.length)%list.length]
  const [wall,floor,trim]=k.tone,half=size.half,back=size.back,depth=7.7-back,mid=(back+7.7)/2
  // The shell: floor to the facade, the side and back walls, the street wall with its opening, the ceiling and its lamps.
  box(g,floor,0,-.12,open?(back+7.75)/2:mid,2*half,.24,open?7.75-back:depth)
  for(const d of [-1,1]){
    w.wall(d*(half-.2),mid,.4,depth,h,wall)
    box(g,trim,d*(half-.42),.06,(zb+zf)/2,.05,.12,zf-zb) // skirting
  }
  w.wall(0,back+.2,2*half,.4,h,wall)
  box(g,trim,0,.06,zb+.02,2*X,.12,.05)
  if(open){
    for(const s of [-1,1])box(g,wall,s*(.8+half)/2,h/2,7.5,half-.8,h,.4)
    box(g,wall,0,(2.5+h)/2,7.5,1.6,h-2.5,.4)
  }else{
    w.wall(0,7.5,2*half,.4,h,wall)
    box(g,trim,0,1.4,7.21,2.24,2.8,.17)
  }
  sign(g,open?'TÄNAVALE':'TÄNAVALE · X',0,Math.min(3.25,h-.9),7.06,2.4,.46,'#12565a').rotation.y=Math.PI
  box(g,wall,0,h-.09,mid,2*half,.2,depth)
  for(let z=zb+1.5;z<zf-.5;z+=3)for(const x of X>4?[-X/2,X/2]:[0])box(g,0xfffbe8,x,h-.21,z,1.6,.05,.3)
  if(k.layout!=='gallery')brandSign(g,place,0,Math.min(3.55,h-.75),zb+.07,Math.min(2*X-1,place.sign?5:7),place.sign?.95:.8,'#'+trim.toString(16).padStart(6,'0'),'#ffffff')
  // A few category boards hung over the floor.
  const said=words[place.shop]||[]
  said.slice(0,X>4?2:1).forEach((t,i,a)=>sign(g,t,a.length>1?(i?1:-1)*X/2:0,Math.min(3,h-1.1),(zb+zf)/2,2.2,.42,'#ffffff','#'+trim.toString(16).padStart(6,'0')))
  const goods=k.stock
  // Goods in rows along a run: from a to b along the axis (x or z), standing on boards at the given heights, their
  // front at `at` on the other axis, looking along the sign s.
  const row=(axis,a,b,at,s,levels,make)=>{
    for(const y of levels)for(let u=a+.12;u<b-.1;u+=.16+r()*.14){
      const c=pick(goods),x=axis==='x'?u:at-s*.14,z=axis==='x'?at-s*.14:u
      make(x,y,z,c)
    }
  }
  const item=(x,y,z,c)=>{
    const t=.16+r()*.16
    if(k.bottles||r()<.18)cyl(g,c,x,y+t*.8,z,.09,t*1.6,.09)
    else box(g,c,x,y+t/2,z,.12+r()*.1,t,.18)
  }
  const shoe=(x,y,z,c)=>{box(g,c,x,y+.05,z-.05,.11,.09,.24);box(g,c,x+.13,y+.05,z+.03,.11,.09,.24)}
  const folded=(x,y,z,c)=>{for(let i=0;i<2+Math.floor(r()*3);i++)box(g,c,x,y+.04+i*.07,z,.26,.06,.3)}
  const fill=k.shoes?shoe:k.layout==='racks'?folded:item
  for(const q of l.pieces){
    const {t,x,z,w:W,d:D,h:H}=q,long=W>=D?'x':'z',a=(long==='x'?x-W/2:z-D/2),b=(long==='x'?x+W/2:z+D/2)
    const levels=[];for(let y=.4;y<H-.25;y+=.45)levels.push(y)
    if(t==='shelf'||t==='gondola'||t==='steps'){
      // A shelf: its back, boards and goods on the side(s) that look into the room.
      const faces=q.face==='both'?(long==='x'?[[0,1],[0,-1]]:[[1,0],[-1,0]]):[q.face]
      // The plinth stands in the way (a solid above the knees), the back panel only shows.
      w.wall(x,z,W,D,.36,trim)
      const bw=long==='x'?W:.06,bd=long==='z'?D:.06
      if(q.face==='both')box(g,trim,x,H/2,z,bw,H,bd)
      else box(g,trim,long==='x'?x:x-q.face[0]*(W/2-.03),H/2,long==='z'?z:z-q.face[1]*(D/2-.03),bw,H,bd)
      for(const [fx,fz] of faces){
        const s=long==='x'?fz:fx,edge=(long==='x'?z:x)+s*((long==='x'?D:W)/2)
        for(const y of levels){
          const inset=t==='steps'?(levels.indexOf(y)*.18):0
          if(long==='x')box(g,0xd9d4c8,x,y,edge-s*(.25+inset),W,.04,.5)
          else box(g,0xd9d4c8,edge-s*(.25+inset),y,z,.5,.04,D)
        }
        if(t==='steps'){
          // Buckets of flowers on the steps.
          levels.forEach((y,i)=>{for(let u=a+.3;u<b-.2;u+=.42){
            const p=edge-s*(.25+i*.18),bx=long==='x'?u:p,bz=long==='x'?p:u
            cyl(g,0x6f7f86,bx,y+.14,bz,.26,.26,.26);orb(g,pick(goods),bx,y+.42,bz,.34,.3,.34);orb(g,0x3f7f4a,bx+.06,y+.3,bz,.22,.2,.22)
          }})
        }else row(long,a,b,edge,s,levels,fill)
      }
    }else if(t==='fridge'){
      // Fridges: a white case, lit shelves of drinks and milk behind the glass doors' frames.
      box(g,0xe9eef0,x,H/2,z-D/2+.05,W,H,.1)
      for(const s of [-1,1])box(g,0xe9eef0,x+s*W/2,H/2,z,.06,H,D)
      w.wall(x,z,W,D,.36,0xb7c0c4)
      for(const y of [.4,.85,1.35])row('x',x-W/2,x+W/2,z+D/2-.05,1,[y],(px,py,pz,c)=>cyl(g,r()<.5?white:c,px,py+.14,pz,.1,.28,.1))
      for(let u=x-W/2;u<=x+W/2+.01;u+=1.2)box(g,0x9aa6ab,u,H/2,z+D/2-.02,.05,H,.05)
      box(g,0x9aa6ab,x,H-.05,z+D/2-.02,W,.1,.06);box(g,0xf4f8ff,x,H-.16,z+D/2-.08,W,.04,.04)
      for(const y of [.8,1.3,1.8])box(g,0xd9e4e8,x,y,z,W,.03,D-.12)
    }else if(t==='till'||t==='counter'||t==='display'){
      // The till: a counter, its top and the register; the bakery's has a tray of buns; the kiosk's sweets.
      w.wall(x,z,W,D,H-.04,trim)
      box(g,0xeae3d6,x,H,z,W+.06,.05,D+.06)
      const rx=x+(W>D?-W/2+.4:0),rz=z+(W>D?0:-D/2+.4)
      box(g,ink,rx,H+.12,rz,.36,.2,.3);box(g,0x2d3540,rx,H+.32,rz-.06,.3,.2,.04);box(g,0x7fd8e8,rx,H+.32,rz-.04,.26,.15,.01)
      if(t==='display'){
        box(g,0xcfe8ef,x,H+.18,z+D/4,W-.2,.02,D/2)
        for(let u=x-W/2+.35;u<x+W/2-.3;u+=.28)orb(g,pick(goods),u,H+.07,z+D/4,.22,.12,.18)
      }else if(t==='counter'&&place.shop==='kiosk'){
        for(let u=x-W/2+.8;u<x+W/2-.2;u+=.22)box(g,pick(goods),u,H+.07,z+D/3,.14,.1,.2)
      }else if(t==='counter'&&place.shop==='lilled')cyl(g,0xf3e3c8,x+W/2-.4,H+.12,z,.24,.24,.6).rotation.x=Math.PI/2
    }else if(t==='case'){
      // A glass case: a base, the goods on show and the glass top's frame.
      w.wall(x,z,W,D,.8,trim)
      for(let u=x-W/2+.2;u<x+W/2-.1;u+=.25)for(let v=z-D/2+.25;v<z+D/2-.1;v+=.4)orb(g,pick(goods),u,.86,v,.12,.1,.12)
      box(g,0xdff1f6,x,H,z,W,.03,D)
    }else if(t==='cabin'){
      // The fitting room: its walls, the curtain on the side to the room and a hook.
      w.wall(x,z,W,D,H,0xe9e2d6)
      box(g,trim,x+W/2+.02,H/2+.05,z,.04,H-.2,D-.2)
      box(g,ink,x+W/2+.03,H-.08,z,.05,.05,D)
    }else if(t==='mirror'){
      box(g,trim,x,H/2+.25,z,W+.05,H+.1,D+.05)
      box(g,0xcfe8f3,x+(W<D?-Math.sign(x)*.03:0),H/2+.25,z+(W<D?0:.03),W<D?.02:W-.1,H-.1,W<D?D-.1:.02)
    }else if(t==='rail'){
      // A clothes rail: two posts, the bar and the clothes on hangers, side by side.
      for(const s of [-1,1])box(g,ink,x+s*W/2,H/2,z,.05,H,.05)
      box(g,ink,x,H,z,W,.04,.04)
      for(let u=x-W/2+.12;u<x+W/2-.08;u+=.1+r()*.06){const c=pick(goods),len=.7+r()*.35;box(g,c,u,H-.05-len/2,z,.04,len,.5)}
      w.wall(x,z,W,.6,.4,ink)
    }else if(t==='stand'){
      // Shoes on two low steps.
      w.wall(x,z,W,D,.45,trim);box(g,trim,x,.7,z-D/4,W,.5,D/2)
      for(let u=x-W/2+.2;u<x+W/2-.2;u+=.36){shoe(u,.45,z+D/4,pick(goods));shoe(u,.95,z-D/4,pick(goods))}
    }else if(t==='screens'){
      // A wall of screens over a low shelf of boxed goods.
      w.wall(x,z,W,D,.9,trim)
      const s=x<0?1:-1
      for(let u=z-D/2+.6;u<z+D/2-.5;u+=1.2){box(g,ink,x+s*.2,1.6,u,.06,.62,1.05);box(g,pick([0x2b74d8,0x3ddc97,0xe9452f,0xf2c230]),x+s*.24,1.6,u,.02,.54,.97)}
      row('z',z-D/2,z+D/2,x+s*W/2,s,[.9],item)
    }else if(t==='table'){
      // A display table and what lies on it: phones and laptops, books in stacks, lamps and cushions.
      w.wall(x,z,W,D,H,trim);box(g,0xeae3d6,x,H,z,W+.04,.04,D+.04)
      for(let u=x-W/2+.25;u<x+W/2-.1;u+=.42)for(let v=z-D/2+.25;v<z+D/2-.1;v+=.45){
        const c=pick(goods)
        if(k.screens){box(g,ink,u,H+.03,v,.32,.02,.22);box(g,0x7fb6e8,u,H+.045,v,.28,.005,.18)}
        else if(k.books)for(let i=0;i<1+Math.floor(r()*4);i++)box(g,pick(goods),u,H+.03+i*.05,v,.26,.045,.34)
        else if(r()<.4){cyl(g,c,u,H+.2,v,.04,.4,.04);orb(g,0xfff1c8,u,H+.45,v,.22,.18,.22)}
        else box(g,c,u,H+.1,v,.34,.16,.34)
      }
    }else if(t==='unit'||t==='anchor'){
      // A shop unit of the mall (or its food hall): the glass front's frame on a kick plate that stops the walk, the
      // name over it, the walls between units and goods on show behind the glass.
      const [fx,fz]=q.face,along=t==='unit'?'z':'x',fa=t==='unit'?x+fx*W/2:z+fz*D/2,len=t==='unit'?D:W,c0=t==='unit'?z:x
      const [name,bg,fg]=t==='anchor'?anchor:units[q.name%units.length]
      const at=(u,v)=>along==='z'?[v,u]:[u,v]
      { const [px,pz]=at(c0,fa);w.wall(px,pz,along==='z'?.12:len,along==='z'?len:.12,.45,trim) }
      for(let u=c0-len/2;u<=c0+len/2+.01;u+=len/Math.max(2,Math.round(len/1.8))){const [px,pz]=at(u,fa);box(g,trim,px,1.7,pz,.08,3.4,.08)}
      { const [px,pz]=at(c0,fa);box(g,trim,px,3.45,pz,along==='z'?.14:len,.14,along==='z'?len:.14);box(g,0x2b3136,px,3.95,pz,along==='z'?.2:len,.8,along==='z'?len:.2)
        const [sx,sz]=at(c0,fa+(along==='z'?fx:fz)*.12),b=sign(g,name,sx,3.95,sz,Math.min(len-.6,6),.62,bg,fg)
        b.rotation.y=along==='z'?(fx>0?Math.PI/2:-Math.PI/2):(fz>0?0:Math.PI) }
      if(t==='unit')for(const e of [-1,1])box(g,wall,x,H/2,z+e*D/2,W,H,.12)
      // Inside: a floor of its own colour, a display table or a rail, and a shelf on the back wall.
      box(g,pick([0xcfc7b8,0xb9c4c9,0xd8cbb8]),x,.01,z,W-.1,.02,D-.1)
      const back=t==='unit'?x-fx*(W/2-.3):x,backZ=t==='unit'?z:z-fz*(D/2-.3)
      if(t==='unit'){
        box(g,trim,back,1.1,z,.5,2.2,D-1)
        for(let v=z-D/2+.8;v<z+D/2-.6;v+=.3)box(g,pick(goods),back+fx*.3,.5+Math.floor(r()*3)*.6,v,.2,.28,.22)
        if(r()<.5){box(g,0xeae3d6,x+fx*.2,.4,z,1,.8,2.4);for(let v=z-1;v<z+1.1;v+=.4)box(g,pick(goods),x+fx*.2,.9,v,.3,.2,.3)}
        else{box(g,ink,x+fx*.2,1.75,z,.04,.04,2.4);for(let v=z-1.1;v<z+1.1;v+=.13)box(g,pick(goods),x+fx*.2,1.3,v,.45,.8,.04)}
      }else{
        // The food hall: rows of shelves behind three checkouts.
        for(let u=-W/2+1.5;u<W/2-1;u+=3.2){box(g,trim,u,.5,z+.4,.7,.95,1.4);box(g,ink,u,1.1,z+.1,.3,.2,.3)}
        for(let u=-W/2+1;u<W/2-.5;u+=2.4){box(g,trim,u,.9,backZ+.3,1.8,1.8,.5);for(let v=u-.8;v<u+.8;v+=.2)for(const y of [.5,1.1,1.6])box(g,pick(goods),v,y,backZ+.55,.14,.2,.16)}
      }
    }else if(t==='bench'){
      w.wall(x,z,W,D,H,0x8a5a3b);box(g,ink,x,H/2-.1,z,W-.2,H-.2,D-.2)
    }else if(t==='planter'){
      w.wall(x,z,W,D,H,trim);orb(g,0x3f7f4a,x,H+.5,z,1.1,1,1.1);orb(g,0x56a845,x+.2,H+.9,z-.1,.8,.8,.8)
    }else if(t==='buckets'){
      w.wall(x,z,W,D,.3,trim)
      for(let u=x-W/2+.3;u<x+W/2-.1;u+=.45)for(let v=z-D/2+.3;v<z+D/2-.1;v+=.45){
        cyl(g,0x6f7f86,u,.45,v,.3,.3,.3);orb(g,pick(goods),u,.78,v,.4,.34,.4);orb(g,0x3f7f4a,u+.08,.62,v,.26,.22,.26)
      }
    }
  }
  batch(g)
}
