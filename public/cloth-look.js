// B2386: what the flags look like (cloth-flags.js): one picture with a square for each pattern, so that all flags are one draw. A flag of one colour
// takes the white square and its colour goes with its points.
import {T} from './art.js'
import {thinAll} from './back-light-rules.js'

const SIDE=1024,CELL=128,PAD=5,ACROSS=SIDE/CELL,NEAR=CELL-2*PAD
export const cells=new Map()
let paper=null,ctx=null,map=null
const css=c=>typeof c==='number'?'#'+c.toString(16).padStart(6,'0'):c
// A country of flags-rules.js [name, kind, colours], a list of stripes from the top, or {key, paint}.
function paint(look,x,w,h){
  if(look.paint){look.paint(x,w,h);return}
  const named=typeof look[1]==='string',c=(named?look[2]:look).map(css),kind=named?look[1]:'h'
  if(kind==='h')c.forEach((v,i)=>{x.fillStyle=v;x.fillRect(0,i*h/c.length,w,h/c.length+1)})
  else if(kind==='v')c.forEach((v,i)=>{x.fillStyle=v;x.fillRect(i*w/c.length,0,w/c.length+1,h)})
  else{
    x.fillStyle=c[0];x.fillRect(0,0,w,h);x.fillStyle=c[1];x.fillRect(w*.27,0,w*.17,h);x.fillRect(0,h*.375,w,h*.25)
    if(c[2]){x.fillStyle=c[2];x.fillRect(w*.313,0,w*.083,h);x.fillRect(0,h*.4375,w,h*.125)}
  }
}
export const keyOf=look=>typeof look==='number'?'':look.key??(typeof look[1]==='string'?look[0]:look.join())
// The square of a look: {u, v: its upper left corner, w, h: to the right and down}.
export function cellOf(look){
  const key=keyOf(look),had=cells.get(key);if(had)return had
  const i=Math.min(cells.size,ACROSS*ACROSS-1),X=i%ACROSS*CELL,Y=Math.floor(i/ACROSS)*CELL
  sheet()
  ctx.save();ctx.beginPath();ctx.rect(X,Y,CELL,CELL);ctx.clip();ctx.translate(X,Y);ctx.imageSmoothingEnabled=false
  ctx.save();ctx.translate(PAD,PAD);if(key)paint(look,ctx,NEAR,NEAR);else{ctx.fillStyle='#fff';ctx.fillRect(0,0,NEAR,NEAR)}ctx.restore()
  // The hem, and its edges drawn on outwards, for the picture's smaller copies take from beside it.
  ctx.fillStyle='rgba(20,24,32,.1)';ctx.fillRect(PAD,PAD,NEAR,1.5);ctx.fillRect(PAD,PAD+NEAR-1.5,NEAR,1.5);ctx.fillRect(PAD+NEAR-2,PAD,2,NEAR);ctx.fillRect(PAD,PAD,2.5,NEAR)
  ctx.drawImage(paper,X+PAD,Y+PAD,1,NEAR,0,PAD,PAD,NEAR);ctx.drawImage(paper,X+PAD+NEAR-1,Y+PAD,1,NEAR,PAD+NEAR,PAD,PAD,NEAR)
  ctx.drawImage(paper,X,Y+PAD,CELL,1,0,0,CELL,PAD);ctx.drawImage(paper,X,Y+PAD+NEAR-1,CELL,1,0,PAD+NEAR,CELL,PAD)
  ctx.restore();map.needsUpdate=true
  const cell={u:(X+PAD)/SIDE,v:1-(Y+PAD)/SIDE,w:NEAR/SIDE,h:NEAR/SIDE}
  cells.set(key,cell);return cell
}
function sheet(){
  if(map)return map
  paper=document.createElement('canvas');paper.width=paper.height=SIDE;ctx=paper.getContext('2d')
  map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  cellOf(0xffffff);return map
}
// Thin wool: lit from both sides, and the sun comes through it (B1251).
export const cloth=()=>thinAll(new T.MeshStandardMaterial({map:sheet(),side:T.DoubleSide,roughness:.9,vertexColors:true}),1)
