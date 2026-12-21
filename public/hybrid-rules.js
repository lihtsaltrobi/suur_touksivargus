// B1661: the start chooser's map as a hybrid (start-map.js): over the aerial photos the country's roads and the names of
// towns and villages from /country (tools/pack-country.mjs), so a start among fields still says where it is. Pure
// rules, so the tests can use them: which roads and names a view shows, and how they look.
import {unpack} from './trip-rules.js'

// The road classes of /country: 0 main, 1 basic, 2 secondary, 3 local, 4 ferry. Colour, casing and width in pixels.
export const ink=[{fill:'#ffd34d',width:4},{fill:'#ffe48a',width:3},{fill:'#fff3c4',width:2.2},{fill:'#ffffff',width:1.4},{fill:'#9fd8ff',width:1.6,dash:[5,4]}]
// The least zoom (CSS pixels per metre) a class is drawn at: main roads always, local roads only close.
export const roadZoom=[0,0,.0015,.006,.0015]
// The roads with their boxes, once.
export function roadsOf(data){
  return (data?.roads||[]).map(([c,,,,...flat])=>{
    const line=unpack(flat);let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
    for(const [x,z] of line){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
    return {c,line,box:[x0,z0,x1,z1]}
  })
}
// The roads in a view [x0, z0, x1, z1] at a zoom, most minor first so the main roads lie on top.
export function roadsIn(roads,view,zoom){
  const [a,b,c,d]=view
  return roads.filter(r=>zoom>=roadZoom[r.c]&&r.box[0]<=c&&r.box[2]>=a&&r.box[1]<=d&&r.box[3]>=b).sort((p,q)=>(q.c===4?-1:q.c)-(p.c===4?-1:p.c))
}
// The names: towns by size, the bigger ones from farther out, then villages and other places close up.
// Returns [{name, x, z, size}] in the order to place them (a label that would overlap an earlier one is left out).
export function namesIn(data,view,zoom){
  const [a,b,c,d]=view,inside=(x,z)=>x>=a&&x<=c&&z>=b&&z<=d,out=[]
  const towns=(data?.towns||[]).filter(([,x,z,people])=>inside(x,z)&&people>=townPeople(zoom)).sort((p,q)=>q[3]-p[3])
  for(const [name,x,z,people] of towns)out.push({name,x,z,size:people>=50000?14:people>=10000?13:12,town:true})
  if(zoom>=.004)for(const [name,x,z,shop] of data?.places||[])if(!shop&&inside(x,z))out.push({name,x,z,size:11,town:false})
  return out
}
// The least people a town has to have to be named at a zoom: the cities from all of Estonia, every town at a county.
export const townPeople=zoom=>zoom<.0006?20000:zoom<.0015?5000:zoom<.004?1500:0
// The view [x0, z0, x1, z1] in world metres of a w × h map centred on cx, cz at a zoom.
export const viewOf=(cx,cz,zoom,w,h)=>[cx-w/2/zoom,cz-h/2/zoom,cx+w/2/zoom,cz+h/2/zoom]
