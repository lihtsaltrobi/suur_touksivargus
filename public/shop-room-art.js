// B1442: the room of a shop from the map (shop-room-rules.js layout): walls of its size, the floor plan's shelves,
// fridges, racks, tables and buckets filled with made-up goods, the till and the shop's name on the back wall. Every
// part is a shared box, ball or tube, batched at the end into one instanced mesh per shape (art.js batch), so a room
// full of goods is a handful of draw calls. w is the room's world: root, wall(x,z,w,d,top,colour) for parts that block.
import {way} from './room-door.js'
import {box,cyl,sign,batching,ink} from './art.js'
import {late,finish} from './build-steps.js'
import {brandSign} from './brand-sign.js'
import {layout,sizes,typeOf,units,anchor} from './shop-room-rules.js'
import {place,glossy} from './furniture-model.js'
import {counter,shelves,wares,tone} from './furniture-set.js'

// A small fixed sequence from the place's id, so the same shop always looks the same.
function seq(id){let s=(Math.abs(id|0)%2147483646)+1;return ()=>(s=s*16807%2147483647)/2147483647}
const words={toit:['PIIM','LEIB','PUU- JA KÖÖGIVILI','KÜLMIK'],kiosk:['AJAKIRJAD','MAIUSED'],riided:['UUS KOLLEKTSIOON','PROOVIKABIIN'],
  kingad:['SAAPAD','TOSSUD'],apteek:['RETSEPTID','VITAMIINID'],ilu:['KREEMID','LÕHNAD'],elektroonika:['TELERID','TELEFONID'],
  raud:['NAELAD','VÄRVID','TÖÖRIISTAD'],sisustus:['VALGUS','TEKSTIIL'],pagar:['VÄRSKE SAI','KOOGID'],lilled:['KIMBUD','POTILILLED'],
  raamat:['UUED RAAMATUD','LASTELE'],alko:['VEINID','KALI JA MAHL'],kalts:['KÕIK €2','VINTAGE'],loom:['KASSIDELE','KOERTELE'],sport:['JOOKS','TALI']}

// B1248: the shops with a tiled floor, which mirrors softly; the others have wood, carpet or concrete.
const tiled=new Set(['toit','kiosk','apteek','ilu','elektroonika','alko','pagar','keskus'])
export const shopRoom=(w,shop,how)=>finish(shopRooming(w,shop,how))
// B1837: the same with pauses, for a room built behind its door in the city (interiors.js).
export function* shopRooming(w,shop,{open=false,h=7,size}={}){
  const k=typeOf(shop)
  size??=(k.sizes||sizes)[0]
  const l=layout(shop.shop,size),{X,zb,zf}=l,g=w.root,r=seq(shop.id),pick=list=>list[Math.floor(r()*list.length)%list.length]
  const [wall,floor,trim]=k.tone,half=size.half,back=size.back,depth=7.7-back,mid=(back+7.7)/2
  // The shell: floor to the facade, the side and back walls, the street wall with its opening, the ceiling and its lamps.
  const ground=box(g,floor,0,-.12,open?(back+7.75)/2:mid,2*half,.24,open?7.75-back:depth)
  if(tiled.has(shop.shop))glossy(ground,'tile')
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
    way(w,0,7.3,Math.PI,{half:1,high:2.4,frame:trim,label:''})
  }
  sign(g,'TÄNAVALE',0,Math.min(3.25,h-.9),7.06,2.4,.46,'#12565a').rotation.y=Math.PI
  if(late())yield // B1982: every new sign draws its letters and reads them back
  box(g,wall,0,h-.09,mid,2*half,.2,depth)
  for(let z=zb+1.5;z<zf-.5;z+=3)for(const x of X>4?[-X/2,X/2]:[0])box(g,0xfffbe8,x,h-.21,z,1.6,.05,.3)
  if(k.layout!=='gallery')brandSign(g,shop,0,Math.min(3.55,h-.75),zb+.07,Math.min(2*X-1,shop.sign?5:7),shop.sign?.95:.8,'#'+trim.toString(16).padStart(6,'0'),'#ffffff')
  if(late())yield
  // A few category boards hung over the floor.
  const said=words[shop.shop]||[]
  said.slice(0,X>4?2:1).forEach((t,i,a)=>sign(g,t,a.length>1?(i?1:-1)*X/2:0,Math.min(3,h-1.1),(zb+zf)/2,2.2,.42,'#ffffff','#'+trim.toString(16).padStart(6,'0')))
  const goods=k.stock
  // B1828: the furniture and the goods are pieces of the shared collection (furniture-model.js, furniture-set.js).
  const usual=wares(r,()=>pick(goods),{bottles:k.bottles})
  const fill=k.shoes?(g,x,y,z)=>{place(g,'shoes',{x:x+.08,y,z:z-.05,colours:{cloth:pick(goods)}});return .27+r()*.08}
    :k.layout==='racks'?(g,x,y,z)=>{place(g,'folded',{x:x+.1,y,z:z-.03,colours:{cloth:pick(goods),cloth2:pick(goods)}});return .32+r()*.1}
    :k.books?(g,x,y,z)=>{place(g,'books',{x:x+.06,y,z,scale:[1,.95+r()*.2,1],colours:{paper:pick(goods),band:pick(goods),paper2:pick(goods)}});return r()<.15?.4:.215}
    :usual
  const pale=0xeae3d6
  for(const q of l.pieces){
    if(late())yield
    const {t,x,z,w:W,d:D,h:H}=q,long=W>=D?'x':'z',a=(long==='x'?x-W/2:z-D/2),b=(long==='x'?x+W/2:z+D/2)
    const levels=[];for(let y=.4;y<H-.25;y+=.45)levels.push(y)
    if(t==='shelf'||t==='gondola'||t==='steps'){
      // A shelf: its back, boards and goods on the side(s) that look into the room. It stands in the way (a solid above the knees).
      w.wall(x,z,W,D,.36,null)
      const both=q.face==='both',turn=both?(long==='x'?0:Math.PI/2):Math.atan2(q.face[0],q.face[1]),steps=t==='steps'
      shelves(g,x,z,long==='x'?W:D,H,long==='x'?D:W,{a:turn,two:both,levels,frame:trim,back:tone(trim,1.12),inset:i=>steps?i*.18:0,from:steps?.3:.12,
        goods:steps?(o,u,y,d)=>{place(o,'bucket',{x:u,y,z:d-.02,a:r()*6,scale:.85,colours:{flower:pick(goods),flower2:pick(goods)}});return .42}:fill})
    }else if(t==='fridge'){
      // Fridges for drinks and milk, a door each 1.2 m.
      w.wall(x,z,W,D,.36,null)
      const n=Math.max(1,Math.round(W/1.2)),s=W/n
      for(let i=0;i<n;i++){
        const u=x-W/2+(i+.5)*s
        place(g,'cooler',{x:u,z,scale:[s/1.2,H/2.11,D/.65],colours:{head:trim}})
        for(const y of [.262,.812,1.262])for(let v=-s/2+.12;v<s/2-.1;v+=.14+r()*.05){
          const milk=r()<.45,at={x:u+v,y:y*H/2.11,z:z+.06,scale:milk?1.1:[1,.92,1]}
          place(g,milk?'carton':'bottle',{...at,colours:milk?{band:pick(goods)}:{glass:pick(goods)}})
        }
      }
    }else if(t==='till'||t==='counter'||t==='display'){
      // The till: a counter, its top and the register; the bakery's has a tray of buns; the kiosk's sweets.
      w.wall(x,z,W,D,H-.04,null)
      const turned=W<=D,wide=turned?D:W,o=counter(g,x,z,wide+.04,(turned?W:D)+.06,H+.025,{a:turned?-Math.PI/2:0,body:trim,top:pale,trim:tone(trim,1.5),till:.45-wide/2}),y=H+.025
      if(t==='display'){
        for(let u=-wide/2+1.05,i=0;u<wide/2-.25;u+=.56,i++)if(i%3===2)for(const d of [-.13,.03,.19])place(o,'loaf',{x:u+d,y,z:-.06,scale:.95,colours:{bun:pick(goods)}});else place(o,'bread',{x:u,y,z:-.06,colours:{bun:pick(goods)}})
      }else if(t==='counter'&&shop.shop==='kiosk'){
        for(let u=1-wide/2;u<wide/2-.2;u+=.2)place(o,'pack',{x:u,y,z:-.02,scale:[.75,.5,1],colours:{paper:pick(goods),band:pick(goods)}})
      }else if(t==='counter'&&shop.shop==='lilled')cyl(g,0xf3e3c8,x+W/2-.4,H+.14,z,.24,.6,.24).rotation.z=Math.PI/2
    }else if(t==='case'){
      // A glass case: a base with panels, the goods on its cloth and the glass top's frame.
      w.wall(x,z,W,D,.8,null);place(g,'vitrine',{x,z,scale:[W/1.12,1,D/2.4],colours:{plinth:tone(trim,.4),body:trim,panel:tone(trim,1.18)}})
      for(let u=x-W/2+.2;u<x+W/2-.1;u+=.24)for(let v=z-D/2+.25;v<z+D/2-.1;v+=.3)place(g,r()<.6?'bottle':'can',{x:u,y:.784,z:v,scale:[.9,.5,.9],colours:{glass:pick(goods),paper:pick(goods)}})
    }else if(t==='cabin'){
      // The fitting room, its curtain on the side to the room.
      w.wall(x,z,W,D,H,null);place(g,'cabin',{x,z,scale:[W/1.3,H/2.3,D/1.3],colours:{cloth:trim}})
    }else if(t==='mirror'){
      const flat=W<D;place(g,'mirror',{x,z,y:.05,a:flat?(x>0?-1:1)*Math.PI/2:0,scale:[(flat?D:W)/.9,H/1.9,1],colours:{frame:trim}})
    }else if(t==='rail'){
      // A clothes rail: two posts, the bar and the clothes on hangers, side by side.
      place(g,'rack',{x,z,scale:[W/1.79,H/1.75,1]})
      for(let u=x-W/2+.16;u<x+W/2-.1;u+=.12+r()*.06)place(g,'garment',{x:u,y:H*.97,z,a:(r()-.5)*.2,scale:[1,.85+r()*.35,.9],colours:{cloth:pick(goods),trim:pick(goods)}})
      w.wall(x,z,W,.6,.4,null)
    }else if(t==='stand'){
      // Shoes on two low steps.
      w.wall(x,z,W,D,.45,null);place(g,'step',{x,z,scale:[W/1.8,1,D/.6],colours:{wood:tone(trim,1.35),frame:trim}})
      for(let u=x-W/2+.2;u<x+W/2-.15;u+=.33)for(const [y,d] of [[.45,.14],[.95,-.14]])place(g,'shoes',{x:u,y,z:z+d,colours:{cloth:pick(goods)}})
    }else if(t==='screens'){
      // A wall of screens over a low shelf of boxed goods.
      w.wall(x,z,W,D,.9,null)
      const s=x<0?1:-1,o=counter(g,x,z,D,W,.9,{a:s*Math.PI/2,body:trim,top:pale,trim:tone(trim,1.5)})
      for(let u=-D/2+.6;u<D/2-.5;u+=1.2)place(o,'wallscreen',{x:u,y:1.62,z:-.18,colours:{screen:pick([0x2b74d8,0x3ddc97,0xe9452f,0xf2c230])}})
      for(let u=-D/2+.3;u<D/2-.2;u+=.3+r()*.25)place(o,r()<.4?'gadget':'pack',{x:u,y:.9,z:.12,colours:{paper:pick(goods),band:pick(goods)}})
    }else if(t==='table'){
      // A display table and what lies on it: phones and laptops, books in stacks, lamps and cushions.
      w.wall(x,z,W,D,H,null);place(g,'showtable',{x,z,scale:[W/1.64,H/.82,D/1.04],colours:{frame:trim,top:pale,wood:tone(trim,1.3)}})
      for(let u=x-W/2+.25,i=0;u<x+W/2-.1;u+=.42,i++)for(let v=z-D/2+.25,n=0;v<z+D/2-.1;v+=.45,n++){
        const c=pick(goods),y=H
        if(k.screens)(i+n)%2?place(g,'laptop',{x:u,y,z:v,scale:.95}):place(g,'gadget',{x:u,y,z:v,scale:1.5})
        else if(k.books)place(g,'pile',{x:u,y,z:v,a:r()-.5,colours:{paper:c,band:pick(goods),paper2:pick(goods)}})
        else if(r()<.45)place(g,'potted',{x:u,y,z:v,a:r()*6,colours:{pot:c}})
        else place(g,'folded',{x:u,y,z:v,scale:1.1,colours:{cloth:c,cloth2:pick(goods)}})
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
      w.wall(x,z,W,D,H,null);place(g,'bench',{x,z,scale:[W/1.2,H/.5,D/.64],colours:{seat:trim}})
    }else if(t==='planter'){
      w.wall(x,z,W,D,H,null);place(g,'bigplant',{x,z,scale:[2.5,1.3,2.5],colours:{pot:trim}})
    }else if(t==='buckets'){
      w.wall(x,z,W,D,.3,trim)
      for(let u=x-W/2+.3;u<x+W/2-.1;u+=.45)for(let v=z-D/2+.3;v<z+D/2-.1;v+=.45){
        place(g,'bucket',{x:u,y:.3,z:v,a:r()*6,colours:{flower:pick(goods),flower2:pick(goods)}})
      }
    }
  }
  yield* batching(g)
}
