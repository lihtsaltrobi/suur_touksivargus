// B1662: enclosed links above streets. End wall centres, widths and roof heights from Maa- ja
// Ruumiamet LoD2, checked against OSM. The underside is estimated one storey below the roof.
// Forelli (OSM 26848637, layer 1 over covered way 115076751) has level ground, 7.51–7.54 m
// in dtm-1. The road stays there. Only the link rises, even with the offline flat ground.
import {solid} from './roadway.js'

const links=[
  {from:[-2548.23,2141.8],to:[-2537.91,2119.2],width:3.6,roof:7.68}, // B1662: Forelli
  {from:[-743.68,908.69],to:[-739.82,918.19],width:3.4,roof:11.58}, // B1662: Ülase
  {from:[3716.15,1707.12],to:[3728,1707.02],width:2.37,roof:9.63}, // B1662: Keevise
  {from:[5699.15,1462.52],to:[5725.51,1460.49],width:6.8,roof:10.01}, // B1662: Vesse
  {from:[92381.8,7931.65],to:[92384.3,7923.65],width:2.1,roof:12.07} // B1662: Parkali
]

// B1662: LoD2 sometimes joins the link onto one house. Remove just the two
// corners of the projecting tip, closing the wall at the root. Keep the courtyard
// and shift the indices of shared walls in a stepped house.
function detach(b,from,to,w){
  const near=([x,z],[u,v])=>Math.hypot(u-x,v-z)<w/2+.5
  const tip=b.line.findIndex(p=>near(p,from))
  if(tip<1||tip+2>=b.line.length||!near(b.line[tip+1],from)||
    !near(b.line[tip-1],to)||!near(b.line[tip+2],to))return b
  const line=b.line.slice()
  line.splice(tip,2)
  const cover=b.cover?.map((v,i)=>i%3===0&&v>tip?v-2:v)
  return {...b,line,cover}
}

export function splitSkybridge(blocks,X,Z){
  if(!blocks?.length)return {blocks}
  for(const {from,to,width,roof} of links){
    const x=(from[0]+to[0])/2,z=(from[1]+to[1])/2
    if(Math.round(x/300)*300!==X||Math.round(z/300)*300!==Z)continue
    const dx=to[0]-from[0],dz=to[1]-from[1],length=Math.hypot(dx,dz),s=dx/length,c=dz/length
    let start=-length/2-.4,end=length/2+.4
    const parts=blocks.map(b=>{
      if(!solid(b,x,z))return b
      // B1662: a separate outline (always in the bundled map) can reach further
      // into a recess in the end wall. Span that distance too, up to 5 m at Forelli.
      if(b.line.every(([u,v])=>Math.abs((u-x)*c-(v-z)*s)<width/2+1.5&&Math.abs((u-x)*s+(v-z)*c)<length/2+5)){
        for(const [u,v] of b.line){
          const along=(u-x)*s+(v-z)*c
          start=Math.min(start,along-.4)
          end=Math.max(end,along+.4)
        }
        return null
      }
      return detach(b,from,to,width)
    })
    if(parts.some((b,i)=>b!==blocks[i])){
      const shift=(start+end)/2
      return {blocks:parts.filter(Boolean),span:{x:x+s*shift,z:z+c*shift,w:width,d:end-start,a:Math.atan2(dx,dz),roof}}
    }
  }
  return {blocks}
}
