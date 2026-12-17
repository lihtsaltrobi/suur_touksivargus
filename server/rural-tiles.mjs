// B1400: the compact tile format of server/rural.bin (all of Estonia outside the city and belt archives), so the
// whole country fits in git. Street names sit once in server/rural.json. A tile is {w:[[width*2,name index+1,flags,x,z,dx,dz…]],b:[[h*10,x,z,dx,dz…]]} in
// whole decimetres from the tile centre, each point after the first as a step from the one before; houses
// leave out the closing point. flags: 1 bridge, 2 passage known, 4 passage, surface class index from 8 up.
// decode() gives back the {ways,blocks} the city archives hold.
import {classes} from '../public/road-surface.js'

const dm=v=>Math.round(v*10)
function steps(line,cx,cz){
  const out=[]
  let px=dm(cx),pz=dm(cz)
  for(const [x,z] of line){const u=dm(x),v=dm(z);out.push(u-px,v-pz);px=u;pz=v}
  return out
}
function points(row,from,cx,cz,ring){
  const line=[]
  let x=dm(cx),z=dm(cz)
  for(let k=from;k<row.length;k+=2){x+=row[k];z+=row[k+1];line.push([x/10,z/10])}
  if(ring)line.push(line[0].slice())
  return line
}
export function encode(i,j,{ways,blocks},names){
  const cx=i*300,cz=j*300
  const name=s=>{if(!s)return 0;if(!names.has(s))names.set(s,names.size);return names.get(s)+1}
  const w=ways.map(r=>[Math.round(r.width*2),name(r.name),(r.bridge?1:0)|(r.passage!==undefined?2:0)|(r.passage?4:0)|
    Math.max(0,classes.indexOf(r.surface||'asphalt'))*8,...steps(r.line,cx,cz)])
  const b=blocks.map(({line,h})=>[Math.round(h*10),...steps(line.slice(0,-1),cx,cz)])
  return {w,b}
}
export function decode(i,j,{w,b},n){
  const cx=i*300,cz=j*300
  return {
    ways:w.map(r=>{
      const way={line:points(r,3,cx,cz),width:r[0]/2,name:r[1]?n[r[1]-1]:''},f=r[2]
      if(f&1)way.bridge=true
      if(f>>3)way.surface=classes[f>>3]
      if(f&2)way.passage=!!(f&4)
      return way
    }),
    blocks:b.map(r=>({line:points(r,1,cx,cz,true),h:r[0]/10}))
  }
}
