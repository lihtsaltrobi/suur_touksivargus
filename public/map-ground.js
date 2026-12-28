// B2162: draws the ground of the big map, one square picture at a time, off the page's thread (map-worker.js) or, where a
// worker has no canvas, on it (big-map.js). In: /plan (server/map-plan.mjs) and, far out, /country. No page, no game.
import {SIZE,scaleOf,COUNTRY,boxOf,plansOf,lift,outlines} from './map-ground-rules.js'

export const ink={sea:'#0d4a70',shore:'#4d9cc4',land:'#1d293b',green:'#1f4038',wall:'#2c3a52',roof:'#4a5b78',line:'#5d7092',
  way:['#46566f','#5b6c88','#8fa1be','#d3ddeb'],rail:'#8fa1be',ferry:'#c3cede'}
const least=[1,1.6,2.6,4.4],real=[1.6,4,7,11] // a street's width on the screen at the least, and in metres
const KEPT=24,CELLS=3
// The way round a list of steps in tenths of a metre, from x,z.
function trace(path,l,from,x,z,up=0,shut=false){
  let a=0,b=0;for(let i=from;i<l.length;i+=2){a+=l[i];b+=l[i+1];i===from?path.moveTo(x+a/10,z+b/10-up):path.lineTo(x+a/10,z+b/10-up)}
  if(shut)path.closePath()
}
// Paths for a square, in 3 × 3 cells of 700 m: a picture close by strokes only the cells it touches.
function laid(d,i,j){
  const x=i*300,z=j*300,cells=new Map(),of=(l,from)=>{
    const u=Math.max(0,Math.min(CELLS-1,Math.floor((l[from]/10+1050)/700))),v=Math.max(0,Math.min(CELLS-1,Math.floor((l[from+1]/10+1050)/700))),k=u+v*CELLS
    let c=cells.get(k);if(!c)cells.set(k,c={ways:[0,1,2,3].map(()=>new Path2D()),wall:new Path2D(),roof:new Path2D(),box:[1e9,-1e9,1e9,-1e9]})
    let a=0,b=0;const q=c.box;for(let n=from;n<l.length;n+=2){a+=l[n]/10;b+=l[n+1]/10;q[0]=Math.min(q[0],x+a);q[1]=Math.max(q[1],x+a);q[2]=Math.min(q[2],z+b);q[3]=Math.max(q[3],z+b)}
    return c
  }
  for(const w of d.r)trace(of(w,1).ways[w[0]],w,1,x,z)
  for(const h of d.h){
    const c=of(h,1),up=lift(h[0]);trace(c.wall,h,1,x,z,0,true);trace(c.roof,h,1,x,z,up,true)
    // The walls between the foot and the roof.
    let a=x+h[1]/10,b=z+h[2]/10;for(let n=3;n<h.length;n+=2){const u=a+h[n]/10,v=b+h[n+1]/10;c.wall.moveTo(a,b);c.wall.lineTo(u,v);c.wall.lineTo(u,v-up);c.wall.lineTo(a,b-up);c.wall.closePath();a=u;b=v}
  }
  const water=new Path2D(),sea=new Path2D(),green=new Path2D(),rail=new Path2D(),known=new Path2D()
  for(const rings of d.w)for(const r of rings)trace(water,r,0,x,z,0,true)
  for(const [a,b,c,e] of d.s)sea.rect(x+a,z+c,b-a+.2,e-c+.2)
  const cells10=new Uint8Array(210*210);for(const [a,b,w] of d.g)cells10.fill(1,(b+1050)/10*210+(a+1050)/10,(b+1050)/10*210+(a+w+1050)/10)
  for(const p of outlines((c,r)=>cells10[r*210+c],210,10,x-1050,z-1050)){for(let i=0;i<p.length;i+=2)i?green.lineTo(p[i],p[i+1]):green.moveTo(p[i],p[i+1]);green.closePath()}
  for(const l of d.t)trace(rail,l,0,x,z)
  for(let n=0;n<49;n++)if(d.k[n]==='1')known.rect(x+(n%7-3)*300-150,z+(Math.floor(n/7)-3)*300-150,300.2,300.2)
  return {cells:[...cells.values()],water,sea,green,rail,known,names:d.n.map(([a,b,name,width,turn])=>({x:x+a,z:z+b,name,width,turn})),ways:d.r.length}
}
// The country: its shapes and the main roads by class, in cells of 40 km.
function nation(d){
  const land=new Path2D(),cells=new Map(),steps=(p,l,from)=>{let a=0,b=0;const q=[1e9,-1e9,1e9,-1e9];for(let i=from;i<l.length;i+=2){a+=l[i];b+=l[i+1];i===from?p.moveTo(a,b):p.lineTo(a,b);q[0]=Math.min(q[0],a);q[1]=Math.max(q[1],a);q[2]=Math.min(q[2],b);q[3]=Math.max(q[3],b)}return q}
  for(const s of d.land){steps(land,s,0);land.closePath()}
  for(const r of d.roads){
    const k=Math.floor(r[4]/40000)+','+Math.floor(r[5]/40000);let c=cells.get(k);if(!c)cells.set(k,c={ways:[0,1,2,3,4].map(()=>new Path2D()),box:[1e9,-1e9,1e9,-1e9]})
    const q=steps(c.ways[r[0]],r,4);c.box=[Math.min(c.box[0],q[0]),Math.max(c.box[1],q[1]),Math.min(c.box[2],q[2]),Math.max(c.box[3],q[3])]
  }
  return {land,cells:[...cells.values()]}
}
// get(path) → the data or null. names(key,list): the street names of a square, once it is in.
export function grounds({get,names=()=>{},canvas}){
  const plans=new Map();let whole=null
  const country=()=>whole??=get('/country').then(d=>d&&nation(d)).then(q=>{if(!q)setTimeout(()=>{whole=null},10000);return q},()=>{whole=null;return null})
  function planAt(i,j){
    const key=i+','+j;let q=plans.get(key)
    if(q){plans.delete(key);plans.set(key,q);return q}
    q=get('/plan/'+i+'/'+j).then(d=>{if(!d){setTimeout(()=>plans.delete(key),10000);return null}const l=laid(d,i,j);names(key,l.names);return l},()=>{plans.delete(key);return null})
    plans.set(key,q);if(plans.size>KEPT)plans.delete(plans.keys().next().value)
    return q
  }
  // ratio: screen pixels in a CSS pixel. Returns the picture, or null when nothing of it could be had.
  async function draw(tile,ratio){
    const [x,z,side]=boxOf(tile),s=scaleOf(tile.level),px=ratio/s,near=s/ratio>=COUNTRY*.8
    const [land,...squares]=await Promise.all([country(),...near?plansOf(x,z,side).map(q=>planAt(...q)):[]]),list=squares.filter(Boolean)
    if(!land&&!list.length)return null
    const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),hits=b=>b[0]<x+side+30&&b[1]>x-30&&b[2]<z+side+30&&b[3]>z-30
    c.setTransform(1,0,0,1,0,0);c.fillStyle=ink.sea;c.fillRect(0,0,SIZE,SIZE);c.setTransform(s,0,0,s,-x*s,-z*s);c.lineJoin=c.lineCap='round'
    if(land){if(!near){c.strokeStyle=ink.shore;c.lineWidth=2.8*px;c.stroke(land.land)}c.fillStyle=ink.land;c.fill(land.land)} // filled over the line: the shore stays, the borders between counties go
    if(near){
      c.fillStyle=ink.land;for(const q of list)c.fill(q.known)
      c.fillStyle=ink.green;for(const q of list)c.fill(q.green,'evenodd')
      c.fillStyle=ink.sea;for(const q of list){c.fill(q.sea);c.fill(q.water,'evenodd')}
      c.strokeStyle=ink.shore;c.lineWidth=1.2*px;for(const q of list)c.stroke(q.water)
      const cells=list.flatMap(q=>q.cells).filter(q=>hits(q.box)),zoom=s/ratio
      const streets=k=>{if(!k&&zoom<1.4)return;c.strokeStyle=ink.way[k];c.lineWidth=Math.max(least[k]*Math.min(1,.45+zoom*.6)*px,real[k]*.8);for(const q of cells)c.stroke(q.ways[k])}
      streets(0);streets(1)
      if(zoom>.35){
        c.fillStyle=ink.wall;for(const q of cells)c.fill(q.wall)
        c.fillStyle=ink.roof;for(const q of cells)c.fill(q.roof)
        if(zoom>.8){c.strokeStyle=ink.line;c.lineWidth=.9*px;for(const q of cells)c.stroke(q.roof)}
      }
      streets(2)
      c.strokeStyle=ink.rail;c.lineWidth=Math.max(1.4*px,1.2);c.setLineDash([6*px,4*px]);c.lineCap='butt';for(const q of list)c.stroke(q.rail);c.setLineDash([]);c.lineCap='round'
      streets(3)
    }
    // The main roads of the country: all there is far out, and nearer where no street is known.
    if(land&&(!near||!list.some(q=>q.ways))){
      const zoom=s/ratio
      for(const k of [3,4,2,1,0]){
        if(k===3&&zoom<.012)continue
        c.strokeStyle=k===4?ink.ferry:ink.way[k===3?0:k===2?1:k===1?2:3];c.lineWidth=[2.6,2,1.5,1,1.2][k]*(zoom>.03?1.4:.8)*px;c.setLineDash(k===4?[6*px,6*px]:[])
        for(const q of land.cells)if(hits(q.box))c.stroke(q.ways[k])
      }
      c.setLineDash([])
    }
    return canvas
  }
  return {draw}
}
