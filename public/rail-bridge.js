// A measured rail bridge (server/grades.json): a concrete deck under the tracks with edge walls and
// an abutment at each end. The deck is a solid with a base, so traffic passes under and people
// on the embankment can walk across.
import {group,box} from './art.js'
import {bridges} from './grades.js'
import {abutmentShift} from './piers.js'
import {railing} from './props-rules.js'
import {span} from './boat-clear-rules.js'

const concrete=0x9c9a92,edge=0x7f7d77
export function railBridges(t,solid,fitted){
  for(const b of bridges(t.grades||[])){
    const [[ax,az],[bx,bz]]=[b.from,b.to],mx=(ax+bx)/2,mz=(az+bz)/2
    // Drawn by the tile that holds the middle of the deck.
    if(Math.round(mx/300)*300!==t.x||Math.round(mz/300)*300!==t.z)continue
    // B1532: an abutment that would stand on a lane under the bridge moves out along it, and the deck with it.
    const [e0,e1]=abutmentShift(t,b),length=Math.hypot(bx-ax,bz-az)+e0+e1,a=Math.atan2(bx-ax,bz-az),{width,y}=b
    const shift=(e1-e0)/2,cx=mx+Math.sin(a)*shift,cz=mz+Math.cos(a)*shift
    const g=group(t.g,cx,y,cz,a)
    // B1534: the beams occupy the lower part of the slab. The solid stays full depth.
    const depth=fitted?.has(b.to)?.46:1.4
    box(g,concrete,0,-.02-depth/2,0,width,depth,length)
    for(const side of [-1,1]){
      if(!fitted?.has(b.from))box(g,edge,side*(width/2-.15),.5,0,.3,1.1,length)
      box(g,concrete,0,-5,side*(length/2+.6),width+1,10,1.2)
      // B2273: in pieces, found by their middles (props-rules.js grid()).
      const n=Math.ceil(length/8),at=k=>{const u=side*(width/2-.15),v=length*(k/n-.5);return [cx+u*Math.cos(a)+v*Math.sin(a),cz-u*Math.sin(a)+v*Math.cos(a)]}
      for(let k=0;k<n;k++)(t.railings??=[]).push(railing(...at(k),...at(k+1),.3,y+1.05,y-.05))
    }
    // B2383: for a boat its slab and the abutments at its ends.
    const on=v=>({x:cx+v*Math.sin(a),z:cz+v*Math.cos(a),nx:Math.cos(a),nz:-Math.sin(a)}),piece=(v0,v1,w,wall)=>(t.spans??=[]).push(span(on(v0),on(v1),{e:[w,w,w,w],y:Array(4).fill(y-1.42),wall}))
    piece(-length/2,length/2,width/2,false);for(const s of [-1,1])piece(s*length/2+.6*s-.6,s*length/2+.6*s+.6,(width+1)/2,true)
    t.solids.push({...solid(cx,cz,width,length,y,a),base:y-1.4})
  }
}
