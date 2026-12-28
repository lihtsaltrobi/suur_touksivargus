import {quits} from './pad-extras.js'
import {parcel} from './task-art.js'
import {group,cyl,sign,dispose} from './art.js'
import {deed} from './game.js'
import {perkLine} from './work-rules.js'
import {courierBlocked} from './employ.js'
import {earned} from './earn.js'
import {track} from './job-registry.js'
import {routeFor,nextFor,line,picked,stage,ouch} from './courier-rules.js'
export {routeFor}

// B1945: the courier job on the page: J, the mark and the line. The server keeps the run (server/courier.mjs): it says the
// time, the pay, the parcel's state and what happens on the way; courier-way.js shows and sounds that.
export const live={run:null,on:()=>{}} // what the server said last, and who wants to hear of it
const reach=4,patience=6000

export function courier(w){
  const {net}=w
  let n=0,run=null,asked=0,seen,begins=0
  const marker=group(w.outside)
  marker.visible=false
  const ring=cyl(marker,0xffce36,0,.19,0,2.1,.09,2.1)
  let pack=null,look=''
  sign(marker,'J · PAKK',0,3.8,0,2.1,.53,'#39243e','#ffe468',true)
  // The parcel over the mark looks as the one carried does.
  function dress(){
    const s=run?.picked?stage(run.state):0,key=s+(run?.fragile?'f':'')
    if(key===look)return
    if(pack)dispose(pack)
    look=key;pack=parcel(marker,s,!!run?.fragile)
  }
  dress()
  const goal=()=>run?.picked?run.to:run?.from
  const there=q=>w.distance(q)<=reach&&Math.abs(w.p.y-w.ground(q))<=3
  const second=()=>!!run?.second&&there(run.second)
  const left=()=>(run.until-w.now())/1000
  const send=o=>{if(!net.online){w.toast('Levi pole');return false}asked=performance.now();net.send({courier:o});return true}
  function aim(){
    const q=goal(),d=w.destination
    if(!q){if(d?.courier)w.destination=null}
    else if(!d?.courier||d.x!==q.x||d.z!==q.z)w.destination={...q,courier:true}
  }
  function receive(m){
    const was=run
    run=live.run=m.run||null
    if(Number.isInteger(m.next))n=m.next
    if(m.did||m.error||m.run)asked=begins=0
    dress()
    if(!run!==!was||run?.to.x!==was?.to.x||!!run?.picked!==!!was?.picked)aim()
    if(m.error)w.toast(m.error)
    else if(m.did==='take')w.toast(run.parcel+' · '+run.from.label+' → '+run.to.label+' · €'+run.pay+' + kiiruslisa · '+(run.seconds+run.extra)+' s'+perkLine('courier'))
    else if(m.did==='pick')w.toast(picked(run,left()))
    else if(m.did==='late')w.toast('Aeg läbi · klient tellis juba uue')
    else if(m.did==='give'){
      if(m.paid)earned(m.paid,'parcel')
      deed('job')
      w.toast((m.paid?'Kohal! +€'+m.paid:'Kohal! Kontori kassa on selleks tunniks tühi')+(m.saved?' · '+m.saved+' s varem':'')+' · „'+m.words+'“')
    }else if(m.hurt)w.toast(ouch[m.hurt])
    if(m.say)w.toast(m.say)
    live.on(m,was)
  }
  net.onCourier=receive
  quits(()=>run&&!w.game?'Kulleritöö':'')
  // B1881: the phone's Tööotsad takes the order itself, so the first step is the way to the parcel.
  const api={
    get action(){
      if(!run)return null
      if(second())return 'Võta teine pakk'
      return there(goal())?run.picked?'Anna pakk üle':'Võta pakk':false
    },
    press(){
      if(courierBlocked(w.toast)){if(run)send({drop:true});return} // B1479: fired, so no parcel and no pay
      if(performance.now()-asked<400)return
      if(!run){
        if(!begins&&send({take:true}))begins=performance.now()
        return
      }
      if(second())return send({second:true})
      if(!there(goal()))return w.toast('Mine kollase tähise juurde · X katkestab')
      send(run.picked?{give:true}:{pick:true})
    },
    cancel(){
      if(!run&&!begins||!send({drop:true}))return
      begins=0;run=live.run=null;aim();w.toast('Tellimus katkestatud')
    },
    tick(){
      // A new connection asks what became of the run.
      if(net.online&&net.uid&&seen!==net.id){seen=net.id;net.send({courier:{look:true}})}
      if(begins&&performance.now()-begins>patience){begins=0;w.toast('Kontor ei vasta · proovi uuesti')}
      if(!run){marker.visible=false;return}
      const q=goal(),d=w.distance(q)
      if(!w.destination)aim()
      marker.visible=d<270
      if(marker.visible){
        marker.position.set(q.x,w.ground(q),q.z)
        ring.scale.x=ring.scale.z=2.2+.22*Math.sin(w.now()*.004)
      }
      return line(run,{left:run.picked?left():0,d,at:api.action||'',label:q.label,perk:perkLine('courier')})
    }
  }
  const next=()=>routeFor(nextFor(n,w.p)).from
  track('courier',{
    at:()=>run?goal():next(),
    start(){if(!run)api.press();return !!run||!!begins},
    stop(){api.cancel()},
    step:()=>run?run.picked?{i:1,at:run.to,text:'Vii pakk enne aja lõppu kohale: '+run.to.label}:{i:0,at:run.from,text:'Mine järele ja võta pakk: '+run.from.label}
      :begins?{i:0,at:next()}:null
  })
  return api
}
