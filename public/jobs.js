import {stops} from './rail.js'
import {parcel} from './task-art.js'
import {group,cyl,sign} from './art.js'
import {deed} from './game.js'
import {courierJob,perkLine} from './work-rules.js'
import {courierBlocked} from './employ.js'
import {earn} from './earn.js'
import {track} from './job-registry.js'

const office={x:6/Math.SQRT2,z:14/Math.SQRT2,label:'Industry62'}
const [tallinn,tartu]=stops
export function routeFor(n){
  return [
    {from:office,to:tallinn,parcel:'Kohvitellimus',pay:45,seconds:110},
    {from:tallinn,to:tartu,parcel:'Kiirpost',pay:85,seconds:95},
    {from:tartu,to:office,parcel:'Tagastuspakk',pay:110,seconds:155}
  ][n%3]
}

export function courier(w){
  let n=0,job,deadline=0
  const marker=group(w.outside)
  marker.visible=false
  const ring=cyl(marker,0xffce36,0,.19,0,2.1,.09,2.1)
  parcel(marker)
  sign(marker,'J · PAKK',0,3.8,0,2.1,.53,'#39243e','#ffe468',true)
  const clear=()=>{job=null;deadline=0;w.destination=null;marker.visible=false}
  // B1881: the phone's Tööotsad takes the order itself, so the first step is the way to the parcel.
  const api={
    get action(){
      if(!job)return null
      if(w.distance(w.destination)>4||Math.abs(w.p.y-w.ground(w.destination))>3)return false
      return deadline?'Anna pakk üle':'Võta pakk'
    },
    press(){
      if(courierBlocked(w.toast))return clear() // B1479: fired, so no parcel and no pay
      if(!job){
        job=courierJob(routeFor(n));w.destination=job.from // B911: the bag adds time and pay
        return w.toast(job.parcel+' · '+job.from.label+' → '+job.to.label+' · €'+job.pay+' · '+job.seconds+' s')
      }
      if(w.distance(w.destination)>4||Math.abs(w.p.y-w.ground(w.destination))>3)return w.toast('Mine kollase tähise juurde · X katkestab')
      if(!deadline){
        w.destination=job.to;deadline=w.now()+job.seconds*1000
        return w.toast('Pakk käes · '+job.to.label)
      }
      if(w.now()<=deadline){
        earn(w.stats,job.pay,'parcel');deed('job');w.toast('Kohal! +€'+job.pay);n++
      }else w.toast('Aeg läbi')
      clear()
    },
    cancel(){if(job){clear();w.toast('Tellimus katkestatud')}},
    tick(){
      if(!job)return
      const now=w.now(),goal=w.destination
      if(deadline&&now>deadline){clear();w.toast('Aeg läbi');return}
      const d=Math.round(w.distance(goal))
      marker.visible=d<270
      if(marker.visible){
        marker.position.set(goal.x,w.ground(goal),goal.z)
        ring.scale.x=ring.scale.z=2.2+.22*Math.sin(now*.004)
      }
      const timer=deadline?' · '+Math.ceil((deadline-now)/1000)+' s':''
      return 'J · '+(deadline?'Anna üle':'Võta pakk')+' · '+goal.label+' · '+(d<1000?d+' m':(d/1000).toFixed(1)+' km')+' · €'+job.pay+timer+perkLine('courier')
    }
  }
  track('courier',{
    at:()=>job?w.destination:routeFor(n).from,
    start(){if(!job)api.press();return !!job},
    stop(){if(job)api.cancel()},
    step:()=>job&&(deadline?{i:1,at:job.to,text:'Vii pakk enne aja lõppu kohale: '+job.to.label}:{i:0,at:job.from,text:'Mine järele ja võta pakk: '+job.from.label})
  })
  return api
}
