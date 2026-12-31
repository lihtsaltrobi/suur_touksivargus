// B2123: the rest of a chase that others near see besides its officers and cars (police-play.js showChase): the spikes on the road, the
// helicopter, and for one's own brigade or gang the ring the police search, on their maps too. {tee:{ring,strips,heli}} twice a second.
import {dispose} from './art.js'
import {theRing} from './police-sight.js'
import {blocks,spikes} from './police-blocks.js'
import {heli,craft,dark} from './police-heli.js'
import {mapAreas,mates} from './map-view.js'
import {G,p,w,net,onFrame,onEvent,seldom,testApi} from './game.js'

const others=new Map(),r1=n=>Math.round(n*10)/10,num=(l,n)=>Array.isArray(l)&&l.length===n&&l.every(v=>Number.isFinite(v)&&Math.abs(v)<1e6)
let next=0,sent=false
onFrame(431,()=>{
  if(G.elapsed<next)return seldom
  next=G.elapsed+.5
  if(!net.online)return
  const ring=w.wanted>0?theRing():null,strips=blocks.filter(b=>b.strip).map(({strip:s})=>[s.x,s.z,s.ux,s.uz,s.half].map(n=>Math.round(n*100)/100)),h=heli()
  if(!ring&&!strips.length&&!h){if(sent){sent=false;net.emit({tee:{}})}return}
  sent=true;net.emit({tee:{...ring&&{ring:[ring.x,ring.z,ring.r].map(r1)},...strips.length&&{strips:strips.slice(0,4)},...h&&{heli:[h.x,h.y,h.z].map(r1).concat(Math.round(h.a*100)/100)}}})
})
function end(o){for(const m of o.strips.values())dispose(m);if(o.craft)dispose(o.craft.g);const i=mapAreas.indexOf(o.ring);if(i>=0)mapAreas.splice(i,1)}
onEvent(162,(e,by)=>{
  const t=e.tee;if(!t||typeof t!=='object'||w.game||p.room!=='city')return
  let o=others.get(by);if(!o)others.set(by,o={strips:new Map(),craft:null,to:null,ring:{x:0,z:0,r:0,color:'#ffca28',fill:'rgba(255,202,40,.14)'}})
  o.until=G.elapsed+2.5
  const told=(Array.isArray(t.strips)?t.strips:[]).slice(0,4).filter(l=>num(l,5)&&l[4]<12),keys=new Set(told.map(String))
  for(const [k,m] of o.strips)if(!keys.has(k)){dispose(m);o.strips.delete(k)}
  for(const l of told)if(!o.strips.has(String(l)))o.strips.set(String(l),spikes({x:l[0],z:l[1],ux:l[2],uz:l[3],half:l[4]}))
  o.to=num(t.heli,4)?t.heli:null
  if(o.to&&!o.craft){o.craft=craft();o.craft.g.position.set(o.to[0],o.to[1],o.to[2])}
  if(!o.to&&o.craft){dispose(o.craft.g);o.craft=null}
  const q=(w.others||[]).find(q=>q.id===by),mine=q&&mates.of(q)&&num(t.ring,3),i=mapAreas.indexOf(o.ring)
  if(mine){[o.ring.x,o.ring.z,o.ring.r]=t.ring;if(i<0)mapAreas.push(o.ring)}else if(i>=0)mapAreas.splice(i,1)
})
onFrame(432,dt=>{
  if(!others.size)return seldom
  for(const [by,o] of others){
    if(G.elapsed>o.until){end(o);others.delete(by);continue}
    if(!o.craft)continue
    const g=o.craft.g,f=1-Math.exp(-dt*2.2),[x,y,z,a]=o.to
    g.position.x+=(x-g.position.x)*f;g.position.y+=(y-g.position.y)*f;g.position.z+=(z-g.position.z)*f
    g.rotation.y+=Math.atan2(Math.sin(a-g.rotation.y),Math.cos(a-g.rotation.y))*f;o.craft.spin(dt);o.craft.lamp(dark())
  }
})
testApi({chaseShare:{get others(){return [...others.values()].map(o=>({ring:mapAreas.includes(o.ring),strips:o.strips.size,heli:!!o.craft}))}}})
