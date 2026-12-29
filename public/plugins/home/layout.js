// Pure apartment rules, shared by the furnishing and the server's validator. The items themselves are in items.js.
//
// An item is {t, r, x, z} and, only when it needs them, a and y:
//   t its key in items.js, r quarter turns 0–3, a more of it in steps of 15° (0–5), x and z its middle,
//   f the floor it is on in a home of several (B2074; none: the lowest), up how high that is (worked out, never kept),
//   s what a neon sign says (B2077; an older release does not read it and shows its TERE),
//   y how high it hangs on a wall or stands on a table (its lower edge). What stands on the floor or hangs from the ceiling has none.
// A layout is {wall, floor, tint, items} and, when some items have no place, aside: these are kept and shown to the player.
import {catalog} from './items.js'
import {pieces} from '../../furniture-rules.js'
import {homePieces} from '../../home-pieces.js'
import {neonText} from './use-rules.js'
export {catalog}
export const floors={wood:'Puit',tile:'Plaadid',carpet:'Vaip',concrete:'Betoon'}
export const HIGH=2.8 // the ceiling (index.js)
export const room={width:12,depth:10,spawn:{x:0,z:3.5}}
export const maxItems=60,topItems=200,maxAside=150
// B2068: 60 items in a home up to 60 m², then more with its floor, 200 at most.
export const limitOf=(rm=room)=>rm.floors?topItems:Math.min(topItems,Math.round(maxItems+Math.max(0,rm.width*rm.depth-60)*1.2))
export const flatPrice=75 // B1624: the key at the door; the server charges it when the flat is made
export const fresh=()=>({wall:'#e9dcc6',floor:'wood',tint:'#b98457',items:[]})
export const hex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s)
export const half=n=>Math.round(n*2)/2
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),tidyNumber=v=>Math.round(v*1000)/1000||0
export const angle=item=>((item.r||0)+(item.a||0)/6)*Math.PI/2
// How high the model itself is, which may be more than what stops a walker (a tap over the counter).
const highs=Object.fromEntries(Object.entries(catalog).map(([t,c])=>{
  const s=Array.isArray(c.scale)?c.scale[1]:c.scale||1,p=c.parts&&!c.piece?null:pieces[c.piece||t]||homePieces[t]
  return [t,c.flat?0:Math.max(c.h,c.at==='ceiling'?0:p?p.size[1]*s:0)]
}))
export const high=t=>highs[t]
// The footprint swaps width and depth on a quarter turn; turned otherwise it is the rectangle round it.
export function bounds({t,r=0,a=0}){
  const {w,d}=catalog[t]
  if(a){const q=angle({r,a}),c=Math.abs(Math.cos(q)),s=Math.abs(Math.sin(q));return {w:w*c+d*s,d:w*s+d*c}}
  return r%2?{w:d,d:w}:{w,d}
}
// Snap so the item's edges, not its centre, land on grid lines, then keep it inside the walls.
// rm is the room: Korter 62 by default, a bought home (B912) passes its own size.
export function snap(t,r,x,z,rm=room){
  const {w,d}=bounds({t,r}),W=rm.width/2,D=rm.depth/2
  return {t,r,x:clamp(half(x-w/2),-W,W-w)+w/2,z:clamp(half(z-d/2),-D,D-d)+d/2}
}
// The same with any turn and step (B2068: 10 cm while fine is held).
export function snapFine(t,r,a,x,z,step=.1,rm=room){
  const {w,d}=bounds({t,r,a}),W=rm.width/2,D=rm.depth/2,to=v=>Math.round(v/step)*step
  const item={t,r,x:tidyNumber(clamp(to(x-w/2),-W,W-w)+w/2),z:tidyNumber(clamp(to(z-d/2),-D,D-d)+d/2)}
  if(a)item.a=a
  return item
}
export const rotate=(item,rm)=>snap(item.t,((item.r||0)+1)%4,item.x,item.z,rm)
export const onGrid=item=>{
  const {w,d}=bounds(item)
  return !item.a&&Number.isInteger((item.x-w/2)*2)&&Number.isInteger((item.z-d/2)*2)
}
// ---- B2074: a home of several floors (public/luxury-rules.js roomOfHouse): rm.floors, each a room of its own in the same x and z, with
// y, how high its floor is. An item belongs to one of them and is judged with that floor's walls and things alone.
export const storey=(rm,item)=>rm?.floors?rm.floors[item?.f||0]:rm
const within=(b,q,by=.011)=>Math.abs(b.x-q.x)+b.w/2<=q.w/2+by&&Math.abs(b.z-q.z)+b.d/2<=q.d/2+by
const zoneOver=(rm,x,z)=>rm.plan.zones.find(q=>Math.abs(x-q.x)<=q.w/2&&Math.abs(z-q.z)<=q.d/2)
// An item with its floor and the height that gives it; what hangs from a ceiling hangs from that room's.
export function onFloor(item,rm){
  const s=storey(rm,item);if(!rm?.floors||!s)return item
  item.up=tidyNumber(s.y+(catalog[item.t]?.at==='ceiling'?(zoneOver(s,item.x,item.z)?.high??HIGH)-HIGH:0));if(!item.f)delete item.f
  return item
}
const base=item=>item.up||0
// ---- Boxes. Two rectangles on the floor: {x,z,w,d,q} with w, d before the turn q.
const rect=item=>{const c=catalog[item.t];return {x:item.x,z:item.z,w:c.w,d:c.d,q:angle(item),straight:!item.a}}
const reach=(b,x,z)=>(Math.abs(Math.cos(b.q)*x-Math.sin(b.q)*z)*b.w+Math.abs(Math.sin(b.q)*x+Math.cos(b.q)*z)*b.d)/2
export function meet(a,b){
  const x=b.x-a.x,z=b.z-a.z
  for(const q of a.straight&&b.straight?[0]:[a.q,b.q])for(const [u,v] of [[Math.cos(q),-Math.sin(q)],[Math.sin(q),Math.cos(q)]])
    if(Math.abs(x*u+z*v)>=reach(a,u,v)+reach(b,u,v)-1e-6)return false
  return true
}
export const lift=item=>{const c=catalog[item.t];return base(item)+(c.at==='ceiling'?HIGH-c.h:c.at==='floor'?0:item.y||0)}
export function overlaps(a,b){
  if(catalog[a.t].flat!==catalog[b.t].flat)return false
  if(!catalog[a.t].flat){
    const u=lift(a),v=lift(b)
    const by=a.up===undefined?.004:.012 // B2074: a table's edge may be a centimetre over what things stand on
    if(u+highs[a.t]<=v+by||v+highs[b.t]<=u+by)return false
  }
  return meet(rect(a),rect(b))
}
const plate=b=>({x:b.x,z:b.z,w:b.w||.12,d:b.d||.12,q:0,straight:true})
// ---- The walls one can hang things on: the room's own and both sides of its partitions. r: the turn whose front looks away from
// the wall; at: where its face is, lo and hi: from where to where along it; holes: the windows on it.
export const windowsOf=rm=>rm.plan?.terrace||rm.open?[]:(rm.width>=8?[-1,1]:[0]).map(s=>s*rm.width/4)
const known=new WeakMap()
export function facesOf(rm=room){
  if(known.has(rm))return known.get(rm)
  const W=rm.width/2,D=rm.depth/2,out=[]
  if(rm.open){ // B2074: only the walls that are listed, as thick as they are; one hangs nothing on a rail
    for(const b of rm.walls)if(!b.low)out.push(...b.w>=b.d?[{r:0,at:b.z+b.d/2,lo:b.x-b.w/2,hi:b.x+b.w/2,glass:b.glass},{r:2,at:b.z-b.d/2,lo:b.x-b.w/2,hi:b.x+b.w/2,glass:b.glass}]:
      [{r:1,at:b.x+b.w/2,lo:b.z-b.d/2,hi:b.z+b.d/2,glass:b.glass},{r:3,at:b.x-b.w/2,lo:b.z-b.d/2,hi:b.z+b.d/2,glass:b.glass}])
    known.set(rm,out);return out
  }
  if(!rm.plan?.terrace)out.push({r:0,at:-D,lo:-W,hi:W,holes:windowsOf(rm).map(x=>[x-1.1,x+1.1,.9,2.27])})
  out.push({r:2,at:D,lo:-W,hi:W,front:true},{r:1,at:-W,lo:-D,hi:D},{r:3,at:W,lo:-D,hi:D})
  for(const b of rm.walls||[]){
    // The glass wall before a terrace takes curtains only.
    if(b.glass){out.push({r:0,at:b.z+.06,lo:b.x-b.w/2,hi:b.x+b.w/2,glass:true});continue}
    if(b.w)out.push({r:0,at:b.z+.06,lo:b.x-b.w/2,hi:b.x+b.w/2},{r:2,at:b.z-.06,lo:b.x-b.w/2,hi:b.x+b.w/2})
    else out.push({r:1,at:b.x+.06,lo:b.z-b.d/2,hi:b.z+b.d/2},{r:3,at:b.x-.06,lo:b.z-b.d/2,hi:b.z+b.d/2})
  }
  known.set(rm,out)
  return out
}
const sign=r=>r===0||r===1?1:-1
// An item hung on a face: u along it, y its lower edge.
export function hang(t,f,u,y,step=.25){
  const c=catalog[t],{w,d}=c,to=v=>Math.round(v/step)*step,h=highs[t]
  // B2075: curtains go before the nearest window (window: how high their rod is).
  if(c.window&&f.holes?.length)u=f.holes.map(([a,b])=>(a+b)/2).reduce((a,b)=>Math.abs(b-u)<Math.abs(a-u)?b:a)
  if(c.window)y=c.window-h/2
  const along=c.window&&f.holes?.length?u:clamp(to(u-w/2),f.lo,f.hi-w)+w/2,across=f.at+sign(f.r)*d/2
  return {t,r:f.r,x:tidyNumber(f.r%2?across:along),z:tidyNumber(f.r%2?along:across),y:tidyNumber(c.window?c.window-h:clamp(to(y+h/2)-h/2,.1,HIGH-.12-h))}
}
export const faceOf=(item,rm=room)=>facesOf(rm).find(f=>{
  const {w,d}=catalog[item.t],u=f.r%2?item.z:item.x,v=f.r%2?item.x:item.z
  return f.r===(item.r||0)&&Math.abs(v-f.at-sign(f.r)*d/2)<.006&&u-w/2>=f.lo-.002&&u+w/2<=f.hi+.002
})
// ---- What an item stands on: a table or a shelf that holds all of it.
export function hostOf(item,items){
  const box=rect(item)
  return items.find(o=>{
    const c=catalog[o.t]
    if(!c.top||o===item||Math.abs(lift(o)+c.top-lift(item))>.01)return false
    const q=angle(o),x=item.x-o.x,z=item.z-o.z,u=x*Math.cos(q)-z*Math.sin(q),v=x*Math.sin(q)+z*Math.cos(q)
    return Math.abs(u)+reach(box,Math.cos(q),-Math.sin(q))<=c.w/2+.011&&Math.abs(v)+reach(box,Math.sin(q),Math.cos(q))<=c.d/2+.011
  })
}
export const onIt=(host,items)=>catalog[host.t].top?items.filter(o=>catalog[o.t].at==='top'&&hostOf(o,[host])):[]
// What stood on a host goes with it to its new place.
export function carried(o,from,to){
  const q=angle(to)-angle(from),x=o.x-from.x,z=o.z-from.z,turn=((o.r||0)*6+(o.a||0)+Math.round(q/Math.PI*12)+48)%24
  const item={t:o.t,r:Math.floor(turn/6),x:tidyNumber(to.x+x*Math.cos(q)+z*Math.sin(q)),z:tidyNumber(to.z-x*Math.sin(q)+z*Math.cos(q)),y:tidyNumber(o.y-(lift(from)-base(from))+lift(to)-base(to))}
  if(to.up!==undefined)item.up=to.up;if(to.f)item.f=to.f
  if(turn%6)item.a=turn%6
  return item
}
// B2063: the door stands in the middle of its wall, or where furniture or a partition is in its way, at the nearest free place
// beside it. null: nowhere.
export function doorSpot(items,rm=room){
  if(rm.door)return rm.door.x
  const D=rm.depth
  const hits=(x,deep,u,v,a,b)=>Math.abs(u-x)<a/2+.55&&v+b/2>D/2-deep
  const free=(x,deep)=>!(rm.walls||[]).some(q=>hits(x,deep,q.x,q.z,q.w,q.d))&&!items.some(o=>{
    const c=catalog[o.t]
    if(c.flat||c.at==='top'||c.at==='ceiling'||c.at==='wall'&&(o.r!==2||o.y>2.15))return false
    const {w,d}=bounds(o);return hits(x,c.at==='wall'?.4:deep,o.x,o.z,w,d)
  })
  for(const deep of [1.5,1])for(let n=0;n<=rm.width/2-.8;n+=.25)for(const x of n?[n,-n]:[0])if(free(x,deep))return x
  return null
}
export const terraceOf=rm=>rm.plan?.zones.find(q=>q.kind==='terrass')
const outside=(item,rm)=>{
  if(rm.open){const b={x:item.x,z:item.z,...bounds(item)};return rm.plan.zones.some(q=>q.kind==='terrass'&&within(b,q))}
  const q=terraceOf(rm),{w,d}=bounds(item);return !!q&&Math.abs(item.x-q.x)+w/2<=q.w/2+.01&&Math.abs(item.z-q.z)+d/2<=q.d/2+.01}
// Why an item cannot stand there, in the player's words; '' when it can.
export function whyNot(item,items,rm=room){
  if(rm.floors){const s=storey(rm,item);return s?whyNot(item,items.filter(o=>o===item||(o.f||0)===(item.f||0)),s):'Seda korrust ei ole'}
  const c=catalog[item.t],{w,d}=bounds(item),{x,z}=item,box=rect(item)
  if(Math.abs(x)+w/2>rm.width/2+1e-6||Math.abs(z)+d/2>rm.depth/2+1e-6)return 'See ei mahu seinte vahele'
  const across=b=>meet(box,plate(b))
  if(rm.open&&c.at!=='wall'&&!rm.plan.zones.some(q=>within({x,z,w:.02,d:.02},q)))return 'Siin ei ole põrandat'
  if(c.at==='floor'){
    if(c.out&&!outside(item,rm))return terraceOf(rm)?'See käib terrassile':'See käib terrassile · selles kodus seda ei ole'
    if(!c.flat&&Math.abs(x-rm.spawn.x)<w/2+.5&&Math.abs(z-rm.spawn.z)<d/2+.5)return 'Ukse ees peab ruumi jääma'
    // B1559: a home with a floor plan: nothing across a partition, in the sauna or in a door's passage.
    if(rm.walls?.some(b=>meet(box,{x:b.x,z:b.z,w:b.w,d:b.d,q:0,straight:true})))return 'Vahesein on ees'
    const kept=rm.keep?.find(b=>meet(box,{x:b.x,z:b.z,w:b.w,d:b.d,q:0,straight:true}));if(kept)return kept.why||'Läbikäik peab vabaks jääma'
  }else if(c.at==='wall'){
    const f=!item.a&&faceOf(item,rm),y=item.y,h=highs[item.t]
    if(!f)return 'See käib seinale'
    if(!(y>=.05&&y+h<=HIGH-.05))return 'See ei mahu lae alla'
    const u=f.r%2?z:x
    if(c.window){if(!f.glass&&!f.holes?.some(([a,b])=>Math.abs((a+b)/2-u)<.03))return 'See käib akna ette'}
    else if(f.glass)return 'Klaasile ei saa midagi riputada'
    else if(f.holes?.some(([a,b,lo,hi])=>u+c.w/2>a+1e-6&&u-c.w/2<b-1e-6&&y+h>lo&&y<hi))return 'Aken on ees'
    if(rm.walls?.some(across))return 'Vahesein on ees'
    if(f.front&&doorSpot([...items.filter(o=>o!==item),item],rm)===null)return 'Uksele peab ruumi jääma'
  }else if(c.at==='ceiling'){
    const ter=terraceOf(rm)
    if(rm.open){if((zoneOver(rm,x,z)?.high??99)>20)return 'Siin ei ole lage'}
    else if(ter&&z-d/2<ter.z+ter.d/2)return 'Siin ei ole lage'
    if(rm.walls?.some(across))return 'Vahesein on ees'
  }else if(!hostOf(item,items))return 'See käib laua või riiuli peale'
  return items.some(other=>other!==item&&overlaps(item,other))?'Teine ese on ees':''
}
// Inside the walls, clear of the spawn point by the door and of every other item.
export const canPlace=(item,items,rm=room)=>!whyNot(item,items,rm)

// ---- What is kept and sent. The part every release since B912 can read stands as it always did: wall, floor, tint and in
// items the first 21 kinds of furniture on the half-metre grid, 60 at most. All else is beside it in more, in short lists:
// {i: [[t, x, z, r, a, y, s]…] the other items, a: the same of what is set aside}. An older release reads the first part, writes
// only that, and does not touch more (the server keeps it in a column of its own), so nothing is lost by going back.
const first=new Set(['sofa','armchair','bed','table','cafe','dining','glass','low','trestle','side','chair','counter','stove','fridge','tv','lamp','plant','rug','shelf','desk','wardrobe'])
const plain=o=>!o.f&&first.has(o.t)&&o.y===undefined&&onGrid(o)
const short=o=>{const v=[o.t,o.x??0,o.z??0,o.r||0,o.a||0];if(o.y!==undefined)v.push(o.y);if(o.s&&o.y!==undefined)v.push(o.s);if(o.f){while(v.length<7)v.push(null);v.push(o.f)}return v}
export function wire(layout){
  const items=[],i=[]
  for(const o of layout.items)if(plain(o)&&items.length<maxItems)items.push({t:o.t,r:o.r||0,x:o.x,z:o.z});else i.push(short(o))
  const a=(layout.aside||[]).map(short)
  return {wall:layout.wall,floor:layout.floor,tint:layout.tint,items,more:i.length||a.length?{i,a}:null}
}
// The same from the server to a page: more only when there is some. (A page that saves always says more, if only null: one that
// says nothing of it is from before B2068.)
export const posted=layout=>{const v=layout?.items?wire(layout):layout||null;if(v&&!v.more)delete v.more;return v}
// One item as it came: {item} when it is sound (its place is not asked here), {odd} when only its name can be made out.
const named=t=>typeof t==='string'&&/^[a-z][a-z0-9-]{0,23}$/i.test(t),number=(v,most=20)=>Number.isFinite(v)&&Math.abs(v)<most
function tidy(o){
  if(Array.isArray(o))o={t:o[0],x:o[1],z:o[2],r:o[3],a:o[4],y:o[5],s:o[6],f:o[7]}
  if(!o||typeof o!=='object'||!named(o.t))return {}
  const at=Object.hasOwn(catalog,o.t)?catalog[o.t].at:null,high=at==='wall'||at==='top'
  const sound=at&&[0,1,2,3].includes(o.r??0)&&[0,1,2,3,4,5].includes(o.a??0)&&number(o.x)&&number(o.z)&&(!high||number(o.y,4))
  const item={t:o.t,r:[1,2,3].includes(o.r)?o.r:0,x:number(o.x)?tidyNumber(o.x):0,z:number(o.z)?tidyNumber(o.z):0}
  if([1,2,3,4,5].includes(o.a))item.a=o.a
  if([1,2,3,4].includes(o.f))item.f=o.f
  if((high||!at)&&number(o.y,4))item.y=tidyNumber(o.y)
  if(o.t==='neon'&&item.y!==undefined){const said=neonText(o.s);if(said)item.s=said}
  return sound?{item}:{odd:item}
}
// What was kept, as it can stand in the room now. An item that has no place any more, or that this release does not know, goes to
// aside with nothing else touched. null: there is nothing to read.
export function readLayout(v,rm=room){
  if(!v||typeof v!=='object'||!Array.isArray(v.items))return null
  const base=fresh(),items=[],aside=[],later=[],most=limitOf(rm)
  const put=item=>{if(items.length<most&&canPlace(item,items,rm))items.push(item);else aside.push(item)}
  for(const o of [...v.items,...Array.isArray(v.more?.i)?v.more.i:[]]){
    const {item,odd}=tidy(o)
    if(odd)aside.push(odd)
    else if(item&&onFloor(item,rm))catalog[item.t].at==='top'?later.push(item):put(item)
  }
  later.forEach(put)
  for(const o of [...Array.isArray(v.aside)?v.aside:[],...Array.isArray(v.more?.a)?v.more.a:[]]){const {item,odd}=tidy(o);if(item)delete item.f;if(item||odd)aside.push(item||odd)}
  const out={wall:hex(v.wall)?v.wall.toLowerCase():base.wall,floor:typeof v.floor==='string'&&Object.hasOwn(floors,v.floor)?v.floor:base.floor,tint:hex(v.tint)?v.tint.toLowerCase():base.tint,items}
  if(aside.length)out.aside=aside
  return out
}
const listed=v=>v===undefined||v===null||Array.isArray(v)
// The same for what comes from the network to be saved: a clean copy, or null when anything in it is not as it should be.
export function validLayout(v,rm=room){
  if(!v||typeof v!=='object'||!hex(v.wall)||!hex(v.tint)||typeof v.floor!=='string'||!Object.hasOwn(floors,v.floor)||!Array.isArray(v.items))return null
  if(v.more!==undefined&&(typeof v.more!=='object'||v.more&&!(listed(v.more.i)&&listed(v.more.a)))||!listed(v.aside))return null
  const placed=[...v.items,...v.more?.i||[]],kept=[...v.aside||[],...v.more?.a||[]]
  if(placed.length>limitOf(rm)||kept.length>maxAside||placed.some(o=>!tidy(o).item)||kept.some(o=>{const q=tidy(o);return !q.item&&!q.odd}))return null
  const out=readLayout(v,rm)
  return (out.aside?.length||0)===kept.length?out:null
}
