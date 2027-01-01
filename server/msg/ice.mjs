// B2379: {ice:{…}}: the sea ice (server/ice.mjs). To everybody at joining and when it changes: {sheet, on, cracks, holes, road}; one crack or
// hole as it comes ({sheet, crack} or {sheet, hole}), the numbers of those the frost has closed ({sheet, gone}); to who is near {groan: {x, z}};
// to the driver alone {me: {strain, stage, why, gap}} and {crossed: {to, took, kmh}}. A page says nothing but, on a test or DEBUG server, {ice:{wish:{…}}}.
import {put} from '../ride-put.mjs'
import {iceKeeper} from '../ice.mjs'
import {seaThere} from '../shore.mjs'

export const iceOf=(w,climate)=>{
  const city=function*(){for(const p of w.peers.values())if(p.room==='city')yield p}
  return iceKeeper({climate,sea:seaThere,players:city,rides:()=>w.room('city').values,sink:(id,v)=>put(w,id,v),
    all:o=>{for(const s of w.peers.keys())w.send(s,{ice:o})},
    near:(x,z,r,o)=>{for(const [s,p] of w.peers)if(p.room==='city'&&Math.hypot(p.x-x,p.z-z)<r)w.send(s,{ice:o})},
    to:(p,o)=>{for(const [s,q] of w.peers)if(q===p)return w.send(s,{ice:o})}})
}
export const iceField=free=>({ice(m,{now,w}){if(free&&m.ice&&typeof m.ice.wish==='object'&&m.ice.wish)w.ice?.wish(m.ice.wish,now)}})
