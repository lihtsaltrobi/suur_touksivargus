// Debug tools: the pure parts (search, ?at= links, free spots, camera aims, nearest feature), for node tests.
export const fold=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
// Rows [label,x,z,a] matching every word of q: whole label, label start, word start, anywhere. Shorter first.
export function rank(rows,q,limit=40){
  const words=fold(q).split(/\s+/).filter(Boolean)
  if(!words.length)return rows.slice(0,limit)
  const full=words.join(' '),scored=[]
  for(const row of rows){
    const name=fold(row[0])
    if(!words.every(w=>name.includes(w)))continue
    const score=name===full?0:name.startsWith(full)?1:(' '+name).includes(' '+words[0])?2:3
    scored.push([score,name.length,row])
  }
  return scored.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).slice(0,limit).map(s=>s[2])
}
const num=v=>{const n=Number(v);return Number.isFinite(n)&&Math.abs(n)<5e5?n:null}
// ?at=x,z,a for the player, plus cx,cy,cz,yaw,pitch for the free camera.
export function parseAt(search){
  const raw=new URLSearchParams(search).get('at')
  if(!raw)return null
  const v=raw.split(',').map(num)
  if(v.length<2||v.slice(0,2).some(n=>n==null))return null
  const at={x:v[0],z:v[1],a:v[2]??0}
  if(v.length>=8&&v.slice(3,8).every(n=>n!=null))at.cam={x:v[3],y:v[4],z:v[5],yaw:v[6],pitch:v[7]}
  return at
}
const f1=n=>String(Math.round(n*10)/10),f3=n=>String(Math.round(n*1000)/1000)
export function formatAt(p,cam){
  const out=[f1(p.x),f1(p.z),f3(p.a||0)]
  if(cam)out.push(f1(cam.x),f1(cam.y),f1(cam.z),f3(cam.yaw),f3(cam.pitch))
  return out.join(',')
}
// The same URL with at= set (null removes it); other parameters stay.
export function withAt(href,value){
  const u=new URL(href)
  if(value==null)u.searchParams.delete('at');else u.searchParams.set('at',value)
  return u.href.replace(/%2C/g,',')
}
// The nearest point to (x,z) that blocked() lets stand, on rings `step` m apart, up to `most` m out.
export function nudge(x,z,blocked,step=1,most=60){
  if(!blocked(x,z))return {x,z}
  for(let r=step;r<=most;r+=step){
    const n=Math.max(8,Math.round(2*Math.PI*r/step))
    for(let k=0;k<n;k++){const u=x+r*Math.cos(2*Math.PI*k/n),v=z+r*Math.sin(2*Math.PI*k/n);if(!blocked(u,v))return {x:u,z:v}}
  }
  return {x,z}
}
// Camera yaw and pitch (pitch > 0 looks down) from one point at another, as view.js sets rotation (-pitch,yaw).
export function aim(from,to){
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z
  return {yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(-dy,Math.hypot(dx,dz))}
}
// Where the free camera looks at a spot from: behind its heading, or from the side for a bridge.
// size: a building's height, so a tall one is seen whole from further out.
export function viewpoint(spot,y,side=false,size=0){
  const a=spot.a+(side?Math.PI/2:0),back=Math.max(side?38:26,size*1.6),up=Math.max(side?9:12,size*.7)
  const cam={x:spot.x+Math.sin(a)*back,y:y+up,z:spot.z+Math.cos(a)*back}
  return {...cam,...aim(cam,{x:spot.x,y,z:spot.z})}
}
// Distance from (x,z) to a polyline [[x,z],…] (a closed ring repeats its first point).
export function lineDistance(line,x,z){
  let best=Infinity
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz
    const f=l?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)):0
    best=Math.min(best,Math.hypot(x-ax-dx*f,z-az-dz*f))
  }
  return line.length===1?Math.hypot(x-line[0][0],z-line[0][1]):best
}
// Inside a ring, by crossings.
export function within(ring,x,z){
  let c=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,az]=ring[i],[bx,bz]=ring[j]
    if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)c=!c
  }
  return c
}
// The feature under or nearest to (x,z): a building containing it wins, else the closest way edge within reach.
export function pick(ways,blocks,x,z,reach=25){
  const house=blocks.find(b=>within(b.line,x,z))
  if(house)return {kind:'block',item:house,d:0}
  let best=null
  for(const w of ways){const d=lineDistance(w.line,x,z)-(w.width||0)/2;if(d<reach&&(!best||d<best.d))best={kind:'way',item:w,d:Math.max(0,d)}}
  for(const b of blocks){const d=lineDistance(b.line,x,z);if(d<Math.min(reach,best?.d??Infinity))best={kind:'block',item:b,d}}
  return best
}
// B1416: the free camera `dist` metres from a target, looking at it along a compass heading (degrees, 0 north
// = -z, 90 east = +x) and pitched down by `pitch` degrees, as yaw and pitch the way fly mode keeps them.
export function orbit(target,dist,heading=0,pitch=30){
  const yaw=-heading*Math.PI/180,down=pitch*Math.PI/180
  const f={x:-Math.sin(yaw)*Math.cos(down),y:-Math.sin(down),z:-Math.cos(yaw)*Math.cos(down)}
  return {x:target.x-f.x*dist,y:target.y-f.y*dist,z:target.z-f.z*dist,yaw,pitch:down}
}
// Seconds into the weather cycle (weather.js) where it is plainly clear, or raining (snowing in winter).
export const weathers={clear:20,rain:150,snow:150}
// HH:MM to city minutes, or null.
export function clockMinutes(text){
  const m=/^(\d{1,2}):(\d{2})$/.exec(String(text||'').trim())
  return m&&+m[1]<24&&+m[2]<60?+m[1]*60+ +m[2]:null
}
// Every source footprint under (x,z) and what became of it: used, covered by a later source (houses over live
// over the archive, as city.js mergeBlocks), or left out by the tile (shelters, old town).
export function verdicts(sources,blocks,x,z){
  const order=['tile','live','houses'],out=[]
  for(const from of order)for(const b of sources[from]||[]){
    if(b.beyond)continue // B1791: a house of the next tile, only there to cover the map's copy of it
    if(!within(b.line,x,z))continue
    const k=sources[from].indexOf(b)
    if(blocks.includes(b)){out.push({from,k,b,state:'used'});continue}
    const by=order.slice(order.indexOf(from)+1).find(o=>(sources[o]||[]).some(t=>(t.beyond||blocks.includes(t))&&overlaps(t.line,b.line)))
    out.push({from,k,b,state:by?'covered':'left',by:by||null})
  }
  return out
}
const box=line=>{const xs=line.map(q=>q[0]),zs=line.map(q=>q[1]);return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]}
function overlaps(a,b){
  const [ax0,ax1,az0,az1]=box(a),[bx0,bx1,bz0,bz1]=box(b)
  return ax0<bx1&&ax1>bx0&&az0<bz1&&az1>bz0
}
// Shots (dev/shots.mjs): the one moment every frozen picture is taken at, in server milliseconds. A fixed city day
// (day 1000 after the epoch), at the given city minutes, so two servers freeze traffic, walkers and the weather
// cycle at the same moment and before/after pictures compare. dayMs and epoch as clock.js has them.
export function frozenAt(minutes,epoch,dayMs=45*60*1000,day=1000){
  const m=((Number(minutes)||0)%1440+1440)%1440
  return epoch+day*dayMs+((m-720+1440)%1440)/1440*dayMs
}
