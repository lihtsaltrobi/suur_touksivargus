// B2116: made-up drivers for the column's test (dev/haul-career-check.mjs column): each is only a connection. They join the order of a
// driver, sit in their lorries on a road one behind the other and drive along it, telling where they are as a page does.
// mates(url, n, {k: the row of the driver to join, way: [[x, z, a, y] …] a point every 4 m}) → {joined, told, drive(), say(i), close()}
import * as H from '../public/haul-rules.js'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function one(url,i,{k,way}){
  const me={name:'Rekkavend '+(i+1),id:0,rev:0,values:{},view:null,errors:[],skew:0,at:null,s:null,go:0,v:0,ride:'',seq:0}
  const ws=new WebSocket(url.replace(/^http/,'ws')),send=o=>ws.readyState===1&&ws.send(JSON.stringify(o));me.send=send
  await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=()=>no(Error('no connection'))})
  const now=()=>Date.now()+me.skew
  const pos=()=>send({pos:{room:'city',x:me.at.x,y:me.at.y??41,z:me.at.z,a:me.at.a,look:i%4,carry:false,moving:me.v>0,name:me.name,health:100,t:now(),input:now(),...me.ride&&{ride:'Rig',speed:me.v,rideKey:me.key,rig:[Math.max(-H.FOLD,Math.min(H.FOLD,H.bendOf(me.s,me.at))),0,0]}}})
  ws.onmessage=e=>{
    const m=JSON.parse(e.data);if(m.id&&!me.id)me.id=m.id
    if(m.time)me.skew=m.time-Date.now()
    if(m.state&&(m.key||'city')==='city'){me.rev=m.state.rev;if(m.state.values)me.values=m.state.values}
    if(m.patch)me.rev=m.patch.rev??me.rev
    if(m.vedu?.me)me.view=m.vedu.me;if(m.vedu?.error)me.errors.push(m.vedu.error)
    if(m.vedu?.column)me.column=m.vedu.column
  }
  me.at={x:way[0][0],z:way[0][1],a:way[0][2]};send({who:null});send({money:{hello:{tab:'tab-rekkavend'+i+'xx'}}});pos();await sleep(500)
  me.vedu=o=>send({vedu:o});me.vedu({look:true});await sleep(200);me.vedu({test:{n:4+i,exp:900}});me.vedu({look:true});await sleep(250)
  me.vedu({join:k});await sleep(350);if(!me.view?.job)return me
  // Its place in the row: 34 m and more before the page's own lorry.
  me.d=30+i*32;place(me,way);me.s=H.straight(me.at);me.vedu({test:{step:'road',on:true,ev:[],lorry:me.at,tr:me.s}});pos();await sleep(500)
  const key='ride:haul-'+me.view.k,v=me.values[key];me.key='haul-'+me.view.k
  send({change:{[key]:{...v||{type:'Rig',id:me.key,wear:0,tyres:0,color:0x1f6f78,turbo:false},x:me.at.x,z:me.at.z,a:me.at.a,owner:me.id}},rev:me.rev,seq:++me.seq});await sleep(300);me.ride='Rig';pos()
  me.timer=setInterval(()=>{if(me.go){me.v=Math.min(9,me.v+.12);me.d=Math.min(me.d+me.v*.1,way.length*4-8)}place(me,way);me.s=H.roll(me.s,me.at);pos()},100);return me
}
function place(me,way){const u=me.d/4,i=Math.min(way.length-2,Math.floor(u)),f=u-i,[ax,az,aa,ay=41]=way[i],[bx,bz,ba,by=41]=way[i+1],a=aa+H.wrap(ba-aa)*f;me.at={x:ax+(bx-ax)*f+Math.cos(a)*1.6,z:az+(bz-az)*f-Math.sin(a)*1.6,a,y:ay+(by-ay)*f+.1}}
export async function mates(url,n,o){
  const l=[];for(let i=0;i<n;i++)l.push(await one(url,i,o));await sleep(1500)
  return {l,joined:l.filter(q=>q.view?.job?.col===o.k).length,told:l.map(q=>[q.view?.job?.col,q.errors.at(-1)]),drive(){for(const q of l)q.go=1},say(i){l[0].vedu({cb:i})},close(){for(const q of l){clearInterval(q.timer);q.send({vedu:{quit:true}})}}}
}
