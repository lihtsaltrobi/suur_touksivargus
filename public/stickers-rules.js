// B1027: stickers on the rear window and the bumper of some private cars: "Maksud sõidavad Lätti", the game's own
// parties (parody-names.js) and other light-hearted ones. Pure rules for stickers.js and stickers-art.js, so node tests
// check them: the stickers and their cells in one small atlas, which car has which (from its stable id, so every
// client sees the same car the same way) and where on the car's back each fits (from the baked model itself).
import {PLAIN,GLASS,PAINT} from './car-shine-rules.js'
import {table} from './car-types.js'
import {finish} from './build-steps.js'

// Sizes: [columns, rows] of 64 px atlas units and [width, height] on the car in metres, a little over life size so
// that they read from a few metres behind.
export const sizes={
  strip:{cells:[4,1],metres:[.48,.12]},
  band:{cells:[4,2],metres:[.42,.21]},
  oval:{cells:[3,2],metres:[.27,.18]},
  round:{cells:[2,2],metres:[.2,.2]}
}
// place: 'glass' (white vinyl or a printed sticker on the rear window), 'bumper' (printed, on the bumper or the boot)
// or 'any'. look: how stickers-art.js draws it; lines: its words (all of them go through the real-names test).
// weight: how common it is among the stickered cars. Made up, Estonian and friendly: no real party, politician,
// brand or radio, nothing against any people.
export const stickers=[
  {id:'lati',size:'strip',place:'bumper',look:'lati',lines:['MAKSUD SÕIDAVAD LÄTTI'],weight:4},
  {id:'tousk2',size:'strip',place:'bumper',look:'scooter',lines:['Mu teine auto','on tõuks!'],weight:2},
  {id:'parit',size:'strip',place:'bumper',look:'plain',lines:['Ära sõida mulle sisse,','ma olen siit pärit!'],bg:'#f4f1e8',ink:'#1b1f27',weight:2},
  {id:'pidurid',size:'strip',place:'bumper',look:'plain',lines:['Hoia distantsi –','mu pidurid on pigem idee'],bg:'#ff8a1f',ink:'#1b1f27',weight:2},
  {id:'rehvid',size:'strip',place:'bumper',look:'snow',lines:['Talverehvid','aastast 2009'],bg:'#d9e3ea',ink:'#1d3a6e',weight:1},
  {id:'augud',size:'strip',place:'bumper',look:'plain',lines:['Kiirus ei tapa –','Tallinna augud tapavad'],bg:'#16181c',ink:'#ffd23f',weight:1},
  {id:'katki',size:'strip',place:'bumper',look:'plain',lines:['Mu teine auto on ka katki'],bg:'#c8202a',ink:'#ffffff',weight:1},
  {id:'tuut',size:'strip',place:'any',look:'plain',lines:['Ära tuuta, ma mõtlen'],bg:'#ffffff',ink:'#1f4fa8',weight:1},
  {id:'kalamaja',size:'strip',place:'bumper',look:'plain',lines:['Kalamajas parkimine','on ekstreemsport'],bg:'#2f9e5b',ink:'#ffffff',weight:1},
  {id:'saun',size:'strip',place:'bumper',look:'plain',lines:['Rohkem saunu,','vähem ummikuid'],bg:'#8a5a34',ink:'#fff1d6',weight:1},
  {id:'raadio',size:'strip',place:'any',look:'radio',lines:['Raadio Kapsas','101,7 FM'],bg:'#7cc242',ink:'#173518',weight:1},
  {id:'teetood',size:'strip',place:'bumper',look:'cone',lines:['Tallinnas on','alati teetööd'],bg:'#ffc21a',ink:'#1b1f27',weight:1},
  {id:'saaremaa',size:'strip',place:'glass',look:'mill',lines:['SAAREMAA MEES'],weight:1},
  {id:'tartu',size:'strip',place:'glass',look:'vinyl',lines:['Tartu on parem'],weight:1},
  // The four parties of the game's election, with their logos (posters-art.js) and short calls.
  {id:'vali-tousk',size:'band',place:'any',look:'party',party:'tousk',lines:['Vali','Tõukside Liit!','Tõuks on tulevik!'],weight:2},
  {id:'vali-seapraad',size:'band',place:'any',look:'party',party:'seapraad',lines:['Seapraadi','Erakond','Kõht täis!'],weight:2},
  {id:'vali-ratas',size:'band',place:'any',look:'party',party:'ratas',lines:['Rattarahva','Ühendus','Rohkem rattateid!'],weight:2},
  {id:'vali-kass',size:'round',place:'glass',look:'wink',party:'kass',lines:['Nurr linnale!'],weight:2},
  {id:'pere',size:'band',place:'glass',look:'family',lines:[],weight:2},
  {id:'band',size:'band',place:'glass',look:'band',lines:['ROOSTES ROOLIRATAS','Euroopa tuur 2026'],weight:1},
  {id:'est',size:'oval',place:'any',look:'est',lines:['EST'],weight:2},
  {id:'kala',size:'oval',place:'any',look:'fish',lines:['KALA'],weight:1},
  {id:'laps',size:'round',place:'glass',look:'child',lines:['Laps autos','(ja koer ka)'],weight:2},
  {id:'siil',size:'round',place:'glass',look:'hedgehog',lines:['Pidurdan','siilidele'],weight:1}
]

// The atlas: 16 × 8 units of 64 px, 1024 × 512. Each sticker takes the first free place, the tall ones first.
export const unit=64,columns=16,rows=8
export function layout(list=stickers){
  const used=Array.from({length:rows},()=>new Array(columns).fill(false)),out=new Array(list.length)
  const order=list.map((q,i)=>i).sort((a,b)=>sizes[list[b].size].cells[1]-sizes[list[a].size].cells[1]||a-b)
  for(const i of order){
    const [w,h]=sizes[list[i].size].cells,free=(r,c)=>{for(let v=r;v<r+h;v++)for(let u=c;u<c+w;u++)if(used[v][u])return false;return true}
    find:for(let r=0;r+h<=rows;r++)for(let c=0;c+w<=columns;c++)if(free(r,c)){
      for(let v=r;v<r+h;v++)for(let u=c;u<c+w;u++)used[v][u]=true
      out[i]={x:c*unit,y:r*unit,w:w*unit,h:h*unit};break find
    }
  }
  return out
}
export const cells=layout()
// Where the words of a sticker go in its cell, [x, y, w, h] in px: beside the logo or picture on the left of the
// printed ones, under the picture of the round ones, the whole cell for the rest.
const beside=new Set(['scooter','snow','radio','cone','party','mill','lati'])
export function textArea(q,cell=cells[stickers.indexOf(q)]){
  const {w,h}=cell,pad=Math.round(h*.14)
  if(q.size==='round')return [Math.round(h*.08),Math.round(h*.6),w-2*Math.round(h*.08),Math.round(h*.3)]
  if(q.size==='oval')return [Math.round(w*.2),Math.round(h*.22),Math.round(w*.6),Math.round(h*.56)]
  const left=beside.has(q.look)?Math.round(h*(q.size==='band'?.75:1.05)):pad
  return [left,pad,w-left-pad,h-2*pad]
}
// A cell as texture coordinates [u0,v0,u1,v1] (v up: the canvas is flipped), a pixel in from each edge.
export const uvOf=({x,y,w,h})=>[(x+1)/(columns*unit),1-(y+h-1)/(rows*unit),(x+w-1)/(columns*unit),1-(y+1)/(rows*unit)]

// How many private cars carry a sticker, by body style; police, MUPO, taxis, buses, vans and the rest none. B1884: the supercar neither,
// its rear window is a slot.
export const share=table(c=>c.share||undefined)
// A stable number from a string (FNV-1a and a mix), and a small generator from it.
function hash(s){
  let h=0x811c9dc5
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193)
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16
  return h>>>0
}
function numbers(seed){
  let a=seed
  return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
const total=stickers.reduce((s,q)=>s+q.weight,0)
function pick(r,not=-1){
  let x=r*(total-(not>=0?stickers[not].weight:0))
  for(let i=0;i<stickers.length;i++){if(i===not)continue;x-=stickers[i].weight;if(x<0)return i}
  return stickers.length-1-(not===stickers.length-1)
}
// The same car keeps its id when it leaves the traffic (rides.js steal: 'traffic:' + its id) or its car park
// (parked-cars.js park: 'p' + its place), so its stickers go with it.
export const carKey=id=>String(id).replace(/^traffic:/,'')
// The stickers of one car: [{sticker, place, side}], none for most. flags: {police, mupo, taxi}.
export function stickersOf(id,type,flags={}){
  if(flags.police||flags.mupo||flags.taxi||!share[type]||id==null||id==='')return []
  const next=numbers(hash('b1027:'+carKey(id)))
  if(next()>=share[type])return []
  const placeOf=q=>q.place==='any'?(next()<.5?'glass':'bumper'):q.place,side=()=>next()<.55?'left':'right'
  const first=pick(next()),out=[{sticker:first,place:placeOf(stickers[first]),side:side()}]
  // About one in four has a second one, never the same.
  if(next()<.26){
    const second=pick(next(),first),place=placeOf(stickers[second])
    out.push({sticker:second,place,side:place===out[0].place?(out[0].side==='left'?'right':'left'):side()})
  }
  return out
}
// Seen from this far (metres) a sticker fades out, by `far` it is gone.
export const fade=[30,40]
export const fadeAt=d=>Math.max(0,Math.min(1,(fade[1]-d)/(fade[1]-fade[0])))

// The kind (car-shine-rules.js) of each triangle of a baked model from its first vertex's red: 2 × kind on top of the
// colour; the standing cars mark their paint with a red below 0 (parked-cars.js).
// pieces: the parts that move on their own close by (prims-art.js bakedGeometry, parts.js: wheels, wipers, a spare
// wheel that rolls along): they hide what is behind them, but no sticker goes on them.
export const MOVING=-3
// B2130: a number plate or a reversing lamp, told by its light colour (the paint is a kind of its own): no sticker goes over it.
export const WHITE=-4
export function kindsOf(color,pieces=[]){
  const n=color.length/9,out=new Int8Array(n)
  for(let t=0;t<n;t++){const r=color[t*9];out[t]=r<0?PAINT:r>.5&&r<2?WHITE:Math.floor(r*.5)}
  for(const {from,count} of pieces)out.fill(MOVING,Math.floor(from/3),Math.ceil((from+count)/3))
  return out
}
// The back of a model as seen from far behind it (the model faces -z): on a grid of step metres across x and y, the
// rearmost surface there, its kind and its normal turned to the viewer. pos: the xyz of each triangle's corners.
// B1982: both searches in steps (…ing), a yield after each, for stickers.js: of a body first seen they took 11 ms of one picture.
export const rearView=(...of)=>finish(viewing(...of)),spotOn=(...of)=>finish(spotting(...of))
export function* viewing(pos,kinds,step=.025){
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  for(let i=0;i<pos.length;i+=3){x0=Math.min(x0,pos[i]);x1=Math.max(x1,pos[i]);y0=Math.min(y0,pos[i+1]);y1=Math.max(y1,pos[i+1])}
  const nx=Math.ceil((x1-x0)/step)+1,ny=Math.ceil((y1-y0)/step)+1
  const z=new Float32Array(nx*ny).fill(-Infinity),kind=new Int8Array(nx*ny).fill(-9),nrm=new Float32Array(nx*ny*3)
  for(let t=0;t<kinds.length;t++){
    if(t%32===31)yield
    const o=t*9,ax=pos[o],ay=pos[o+1],az=pos[o+2],bx=pos[o+3],by=pos[o+4],bz=pos[o+5],cx=pos[o+6],cy=pos[o+7],cz=pos[o+8]
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az
    let n0=uy*vz-uz*vy,n1=uz*vx-ux*vz,n2=ux*vy-uy*vx
    const len=Math.hypot(n0,n1,n2);if(len<1e-12)continue
    n0/=len;n1/=len;n2/=len
    if(Math.abs(n2)<.02)continue
    if(n2<0){n0=-n0;n1=-n1;n2=-n2}
    const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if(Math.abs(d)<1e-12)continue
    const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-x0)/step-1e-9)),i1=Math.min(nx-1,Math.floor((Math.max(ax,bx,cx)-x0)/step+1e-9))
    const j0=Math.max(0,Math.ceil((Math.min(ay,by,cy)-y0)/step-1e-9)),j1=Math.min(ny-1,Math.floor((Math.max(ay,by,cy)-y0)/step+1e-9))
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const px=x0+i*step,py=y0+j*step,l1=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/d,l2=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/d,l3=1-l1-l2
      if(l1<-1e-6||l2<-1e-6||l3<-1e-6)continue
      const pz=l1*az+l2*bz+l3*cz,k=j*nx+i
      if(pz>z[k]){z[k]=pz;kind[k]=kinds[t];nrm[3*k]=n0;nrm[3*k+1]=n1;nrm[3*k+2]=n2}
    }
  }
  return {x0,y0,step,nx,ny,z,kind,nrm}
}
// Where a w × h metre sticker fits on the back of a model (rearView): 'glass' low in a corner of the rear window,
// 'bumper' on the flat upright back below the lamps (or the boot or a spare wheel); side 'left' or 'right' as seen from
// behind. Its whole face and a margin must lie flat on that one surface: not over a lamp, the plate or an edge.
// Returns {c: centre, n: normal, r: right, u: up} or null.
const surface={
  glass:(k,nz,y,nx)=>k===GLASS&&nz>.3&&Math.abs(nx)<.2,
  bumper:(k,nz,y,nx)=>(k===PLAIN||k===PAINT)&&nz>.8&&y>.3&&y<1.15&&Math.abs(nx)<.2
}
export function* spotting(view,w,h,place,side,margin=.015){
  const {x0,y0,step,nx,ny,z,kind,nrm}=view,ok=surface[place],at=(x,y)=>{
    const i=Math.round((x-x0)/step),j=Math.round((y-y0)/step)
    return i<0||j<0||i>=nx||j>=ny?-1:j*nx+i
  }
  const xs=[]
  for(let i=0;i<nx;i++)xs.push(x0+i*step)
  if(side==='right')xs.reverse()
  const ys=[]
  for(let j=0;j<ny;j++)ys.push(y0+j*step)
  if(place==='bumper')ys.sort((a,b)=>Math.abs(a-.62)-Math.abs(b-.62))
  for(const cy of ys){yield;for(const cx of xs){
    if(side==='left'?cx>0:cx<0)break
    const k=at(cx,cy)
    if(k<0||!ok(kind[k],nrm[3*k+2],cy,nrm[3*k]))continue
    const n=[nrm[3*k],nrm[3*k+1],nrm[3*k+2]],zc=z[k]
    // right: x made square to the normal; up: normal × right.
    let r=[1-n[0]*n[0],-n[0]*n[1],-n[0]*n[2]];const rl=Math.hypot(...r);r=r.map(v=>v/rl)
    const u=[n[1]*r[2]-n[2]*r[1],n[2]*r[0]-n[0]*r[2],n[0]*r[1]-n[1]*r[0]]
    let fits=true
    const sa=Math.ceil((w+2*margin)/step),sb=Math.ceil((h+2*margin)/step)
    for(let a=0;a<=sa&&fits;a++)for(let b=0;b<=sb;b++){
      const da=-w/2-margin+a*(w+2*margin)/sa,db=-h/2-margin+b*(h+2*margin)/sb
      const px=cx+r[0]*da+u[0]*db,py=cy+r[1]*da+u[1]*db,q=at(px,py)
      if(q<0||!ok(kind[q],nrm[3*q+2],py,nrm[3*q])||nrm[3*q]*n[0]+nrm[3*q+1]*n[1]+nrm[3*q+2]*n[2]<.97){fits=false;break}
      // How far the surface at that grid point stands out of the sticker's plane.
      const gx=x0+q%nx*step-cx,gy=y0+Math.floor(q/nx)*step-cy,off=(z[q]-zc)*n[2]+n[0]*gx+n[1]*gy
      if(off>.008||off<-.03){fits=false;break}
    }
    if(fits)return {c:[cx,cy,zc],n,r,u}
  }}
  return null
}
