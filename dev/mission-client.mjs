// B2011: a player who is only a connection: joins, walks and plays a mission by mission-bot.mjs. For dev/mission.mjs.
import {next,hear} from './mission-bot.mjs'
import {specialLine} from '../server/geo.mjs'
import {pose,trip,start,parseId} from '../public/transit.js'
// B2014: where the mission's own tram is just now.
function tramAt(id,now){const at=parseId(id),r=specialLine(at.index),q=trip(r,now/1000-start(r,at.k));return q&&pose(r,q.d,9.3)}
const PACE=+process.env.PACE||7 // m/s on foot
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
export async function client(url,name,at,{token=null}={}){
  const me={name,at:{...at},id:0,uid:'',token,view:null,party:null,asks:[],ends:[],errors:[],hp:100,dead:0,skew:0,bot:true,bytes:0,cast:new Map(),route:undefined,ride:'',players:new Map(),mates:new Map()}
  const ws=new WebSocket(url.replace(/^http/,'ws')),send=o=>ws.readyState===1&&ws.send(JSON.stringify(o))
  me.send=send;me.now=()=>Date.now()+me.skew
  await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=()=>no(Error(name+': no connection'))})
  me.pos=()=>({room:'city',x:me.at.x,y:me.lift??(at.y||0),z:me.at.z,a:me.at.a||0,look:me.id%4,carry:false,moving:!!me.moving,...me.boat&&{boat:me.boat},...me.ride&&{ride:me.ride,speed:me.moving?me.speed:0},name,health:me.hp,t:me.now(),input:me.now(),...me.view?.tram&&!me.view.result&&{bus:me.view.tram,stand:me.at.stand},...me.dead&&{dead:me.dead,fall:me.dead}})
  ws.onmessage=e=>{
    me.bytes+=e.data.length
    const m=JSON.parse(e.data)
    if(m.id&&!me.id)me.id=m.id
    if(m.who){me.uid=m.who.id;me.token=m.who.token||me.token}
    if(m.time)me.skew=m.time-Date.now()
    if(m.players)for(const q of m.players){const [id,x,z]=Array.isArray(q)?[q[0]]:[q.id,q.x,q.z];if(x!==undefined)me.players.set(id,{x,z})}
    if(m.party){if('view' in m.party)me.party=m.party.view;if(m.party.asks)me.asks=m.party.asks;if(m.party.error)me.errors.push(m.party.error)}
    const o=m.mission
    if(!o)return
    if('view' in o)me.view=o.view
    if(o.error)me.errors.push(o.error)
    if(o.end)me.ends.push(o.end)
    if(o.cast){hear(me.cast,o.cast);me.casts=(me.casts||0)+1}
    if(o.say)(me.said??=[]).push(o.say[1])
    if(o.up){if(o.up.hp){me.dead=0;me.hp=o.up.hp}if(o.up.x!==undefined)me.at={x:o.up.x,y:me.at.y,z:o.up.z,a:o.up.a};send({pos:me.pos()})}
    if(o.shot?.to===me.id&&!me.dead&&me.bot)me.hp-=o.shot.dmg
  }
  send({who:token});send({money:{hello:{tab:'tab-'+name.toLowerCase().padEnd(8,'x').replace(/[^a-z0-9]/g,'x')}}});send({pos:me.pos()})
  me.fall=()=>{me.dead=me.now();me.hp=0;send({pos:me.pos()})}
  // Aboard the mission's tram: where it is now, a step along the aisle nearer to z.
  const aboard=z=>{if(me.view?.tram&&!me.view.result&&me.party){const s=me.at.stand??={x:0,z:16.6-me.party.m*.85,a:0};if(z!==undefined)s.z+=Math.max(-.2,Math.min(.2,z-s.z));const q=tramAt(me.view.tram,me.now());if(q){me.at.x=q.x;me.at.z=q.z}}}
  const timer=setInterval(()=>{
    if(me.hp<=0&&!me.dead)me.fall()
    // B2013: somebody who watches the step's scene; skips: wants it skipped.
    const f=me.view?.film
    if(f&&me.party&&f.who.includes(me.party.m)&&(me.beat||0)<Date.now()&&!me.silent){me.beat=Date.now()+2000;send({mission:{film:{run:me.view.run,step:f.i,on:true,...me.skips&&{skip:true}}}})}
    me.moving=false
    let act
    if(!me.bot||me.dead)aboard()
    if(me.bot&&!me.dead&&me.party&&me.view){
      const mates=new Map(me.party.members.map(q=>[q.m,me.players.get(q.id)]).filter(q=>q[1])),n=next(me.view,me.party.m,{...me.at,boat:me.boat},mates,me.now(),me.cast,me.route)
      aboard(n.cabin)
      me.lift=n.y;me.boat=n.boat;me.ride=n.ride===true?'Car':n.ride||'';me.speed=n.ride?n.speed||14:0
      if(n.to){const d=Math.hypot(n.to.x-me.at.x,n.to.z-me.at.z);if(d>(n.near||.5)){const k=Math.min(1,(me.ride?me.speed/10:n.boat?(n.speed||12)/10:PACE*(n.slow||1)/10)/d);me.at={x:me.at.x+(n.to.x-me.at.x)*k,y:me.at.y,z:me.at.z+(n.to.z-me.at.z)*k,a:Math.atan2(me.at.x-n.to.x,me.at.z-n.to.z)};me.moving=true}}
      if(n.act&&(me.next||0)<Date.now()){act=n.act;me.next=Date.now()+300}
    }
    send({pos:me.pos(),...act&&{mission:{act}}})
  },100)
  me.close=()=>{clearInterval(timer);ws.close()}
  await sleep(400);return me
}
