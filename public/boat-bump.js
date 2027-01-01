// B2357: a boat meets another (boat-bump-rules.js): one that lies at a quay gives on its ropes and swings back; one that another player sails is struck
// by way of the server, and that player's page moves it. Every page lets the moored ones swing by the boats it sees go, so nothing is sent for them.
import {boats} from './boat-rules.js'
import {ram} from './shoved-rules.js'
import {bump,touch,body,velocity,meet,thrown,drifts,sway,swing,apart} from './boat-bump-rules.js'
import * as sound from './sound.js'
import {G,net,p,w,onFrame,seldom,distance,testApi} from './game.js'

// Who knows of boats that lie somewhere: each answers [{key,type,x,z,a}], fixed: nothing moves it (one on show).
export const berthed=[]
let list=[],listed=-9
function lying(){
  if(G.elapsed-listed>.5){listed=G.elapsed;list=berthed.flatMap(f=>f())}
  return list
}
const swinging=new Map(),none={x:0,z:0,a:0} // key → {s, at}
// How far one is off its berth now, for whoever draws it.
export const offBerth=key=>swinging.get(key)?.s||none
const felt=new Map(),counts={moored:0,told:0,felt:0,refused:0}
const noise=(blow,at=p)=>{const d=distance(at);if(d<60)sound.thud(Math.min(6,.8+blow*.7)*(1-d/60))}
let sails=null // the water as a hull asks for it (boats.js)
export const on=water=>{sails=water}
// One that is sailed (a {type,x,z,a}, its velocity v) among those that lie: each that it touches swings. Answers the contact that gives it the
// hardest blow back, {hit}, or null; own: it is this page's own and is pushed out of them.
function among(a,v,own){
  let hardest=null;const yields=own&&Math.hypot(v[0],v[1])<bump.yields
  for(const at of lying()){
    if(Math.abs(at.x-a.x)>14||Math.abs(at.z-a.z)>14)continue
    if(!own&&at.type===a.type&&Math.hypot(at.x-a.x,at.z-a.z)<2.5)continue // it is the very boat they took there
    const o=swinging.get(at.key),s=o?.s||none,b={type:at.type,x:at.x+s.x,z:at.z+s.z,a:at.a+s.a},c=touch(a,b);if(!c)continue
    const B=body(b,o?.s.vx,o?.s.vz,o?.s.w);if(at.fixed||yields||o?.s.held){B.kg*=1e4;B.inertia*=1e4}
    const hit=meet(body(a,...v),B,c)
    if(hit.closing>.05&&(!hardest||hit.a.blow>hardest.a.blow))hardest=hit
    if(at.fixed){if(own)apart(a,1,c,{kg:1,s:{held:true},at},sails);continue}
    let q=o;if(!q)swinging.set(at.key,q={s:sway(),at})
    if(hit.closing>.05&&!yields){Object.assign(q.s,{vx:hit.b.vx,vz:hit.b.vz,w:hit.b.w})}
    apart(own?a:{...a},own?boats[a.type].kg:1e9,c,{kg:boats[at.type].kg,s:q.s,at},sails,yields)
  }
  return hardest
}
// This player's boat b, once a frame after its own step; harm(blow): what a blow does to it.
export function meets(b,dt,harm){
  drifts(b,dt,sails)
  if(b.dive?.depth>1.5)return
  const hit=among(b,velocity(b),true)
  if(hit){thrown(b,hit.a.vx,hit.a.vz,hit.a.w);if(hit.closing>.8&&G.elapsed-(b.hitAt??-9)>.5){b.hitAt=G.elapsed;counts.moored++;noise(hit.a.blow);G.shake=Math.max(G.shake||0,Math.min(.4,hit.a.blow*.08));harm(hit.a.blow)}}
  for(const q of w.others){
    if(!boats[q.boat]||q.sub?.d>1.5||q.chill||p.chill||Math.abs(q.x-b.x)>14||Math.abs(q.z-b.z)>14)continue
    // As it is drawn here: that is what one sailed into.
    const o=G.actors.get(q.id),at={type:q.boat,x:o?.position.x??q.x,z:o?.position.z??q.z,a:o?.rotation.y??q.a},c=touch(b,at);if(!c)continue
    const B=body(at,...seen(q.id)),blow=meet(body(b,...velocity(b)),B,c)
    apart(b,boats[b.type].kg,c,null,sails)
    if(blow.closing<ram.least||G.elapsed-(felt.get(q.id)??-9)<ram.gap/1000+.05)continue
    felt.set(q.id,G.elapsed);counts.told++
    thrown(b,blow.a.vx,blow.a.vz,blow.a.w);noise(blow.a.blow);G.shake=Math.max(G.shake||0,Math.min(.4,blow.a.blow*.08));harm(blow.a.blow)
    net.send({pos:p,contact:{id:q.id,ram:{x:at.x,z:at.z,a:at.a,cx:c.cx,cz:c.cz,nx:c.nx,nz:c.nz}}})
  }
}
// The server's word: another one sailed into this player's boat. Once for one blow: both pages may have found it.
G.boatStruck=o=>{
  const b=G.boat;if(o.no){counts.refused++;counts.why=o.no;return}
  if(!b||!o.boat||net.now()-o.at>1500||![o.dx,o.dz,o.dw,o.blow].every(Number.isFinite)||G.elapsed-(felt.get(o.by)??-9)<ram.gap/1000+.1)return
  felt.set(o.by,G.elapsed);counts.felt++
  const [vx,vz,spin]=velocity(b);thrown(b,vx+o.dx,vz+o.dz,spin+o.dw);noise(o.blow);G.shake=Math.max(G.shake||0,Math.min(.4,o.blow*.08));b.struck?.(o.blow)
}
// How the others' boats go, from where they are drawn.
const ways=new Map(),still=[0,0]
const seen=id=>ways.get(id)?.v||still
onFrame(483.5,dt=>{
  let any=false
  if(!w.game&&p.room==='city')for(const q of w.others){
    if(!boats[q.boat]||q.sub?.d>1.5||Math.abs(q.x-p.x)>300||Math.abs(q.z-p.z)>300)continue
    const o=G.actors.get(q.id)?.position;if(!o)continue
    any=true;let s=ways.get(q.id);if(!s)ways.set(q.id,s={x:o.x,z:o.z,v:[0,0]})
    if(dt>0){const far=Math.hypot(o.x-s.x,o.z-s.z),k=Math.min(1,dt*8);for(const [i,d] of [o.x-s.x,o.z-s.z].entries())s.v[i]=far>5?0:s.v[i]+(d/dt-s.v[i])*k}
    s.x=o.x;s.z=o.z
    among({type:q.boat,x:o.x,z:o.z,a:G.actors.get(q.id).rotation.y},s.v,false)
  }else if(ways.size)ways.clear()
  if(!any&&ways.size)ways.clear()
  for(const [key,o] of swinging)if(!swing(o.s,o.at,dt,sails))swinging.delete(key)
  return any||swinging.size||G.boat?undefined:seldom
})
testApi({boatBump:{counts,swinging,lying}})
