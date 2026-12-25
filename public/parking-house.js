// B959: a multi-storey car park, simplified: concrete decks with a dark gap over each, laid round the house the map
// has there, and a blue P above its longest side.
import {box,sign} from './art.js'
import {within} from './roadway.js'
import {terrain} from './streets.js'
import {replaces} from './landmark-rules.js'

export function parkingHouses(t){
  for(const [dx,dz,levels] of t.parking?.h||[]){
    const x=t.x+dx/10,z=t.z+dz/10,b=t.blocks?.find(b=>b.h>3.5&&within(b.line,x,z));if(!b||t.marks?.length&&replaces(t.marks,b.line))continue // B2004: a landmark with a garage in it is no car park
    const line=b.line,y=b.ground??terrain(t,...line[0]),n=levels>1&&b.h/levels>2.2?levels:Math.max(1,Math.round(b.h/3)),storey=b.h/n
    const turn=line.reduce((s,p,k)=>k?s+line[k-1][0]*p[1]-p[0]*line[k-1][1]:0,0)>0?1:-1
    let longest=null
    for(let k=1;k<line.length;k++){
      const [a,c]=line[k-1],[u,v]=line[k],len=Math.hypot(u-a,v-c);if(len<.4)continue
      const at=[(a+u)/2,(c+v)/2],angle=-Math.atan2(v-c,u-a),out=[(v-c)/len*turn,-(u-a)/len*turn]
      box(t.g,0xb9b7b0,at[0],y+b.h/2-.1,at[1],len+.3,b.h+.3,.44).rotation.y=angle
      for(let s=0;s<n;s++)box(t.g,0x23282e,at[0],y+s*storey+storey*.62,at[1],Math.max(.2,len-.7),storey*.42,.5).rotation.y=angle
      for(let d=-len/2+6;d<len/2-3;d+=6)box(t.g,0xa9a7a0,at[0]+(u-a)/len*d,y+b.h/2,at[1]+(v-c)/len*d,.45,b.h,.6).rotation.y=angle
      if(!longest||len>longest.len)longest={len,at,out}
    }
    if(!longest)continue
    const {at,out}=longest,face=Math.atan2(out[0],out[1]),sx=at[0]+out[0]*.5,sz=at[1]+out[1]*.5
    box(t.g,0x1d5fb8,sx,y+b.h+1,sz,2.6,2.6,.3).rotation.y=face
    for(const d of [-1,1])sign(t.g,'P',sx+out[0]*d*.17,y+b.h+1,sz+out[1]*d*.17,2.4,2.4,'#1d5fb8','#ffffff').rotation.y=face+(d<0?Math.PI:0)
  }
}
