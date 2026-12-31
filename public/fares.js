// Taxi job: in a stolen green Takso, L starts taking fares. A walker hails
// from the pavement, gets in when the taxi stops beside them and pays at a
// street point 300–1500 m away. The rules are pure so node tests can check them.
import {fit} from './goal-rules.js'
import {distanceText} from './distance-rules.js'
import {headingTo} from './facing.js'
import {fare,graph,plan} from './taxi.js'
import {group,orb,cyl,sign,figure,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {deed} from './game.js'
import {payFor,perkLine} from './work-rules.js'
import {earn} from './earn.js'
import {track,nearest} from './job-registry.js'

export const reach=4,crawl=1.6,arrive=12
// Boarding needs the taxi nearly stopped right beside the walker.
export const canBoard=(speed,gap)=>Math.abs(speed||0)<crawl&&gap<reach
export const arrived=(speed,gap)=>Math.abs(speed||0)<crawl*1.5&&gap<arrive
// Time for the bonus: a fair city pace plus a little to pull away.
export const par=metres=>Math.round(20+metres/9)
// The metered fare, up to half again for beating par, €3 off per crash. Never below €1.
export function payout(metres,seconds,crashes=0){
  const base=fare(metres),limit=par(metres)
  const bonus=seconds<limit?Math.round(base*.5*(limit-seconds)/limit):0,penalty=3*Math.max(0,crashes)
  return {base,bonus,penalty,total:Math.max(1,base+bonus-penalty)}
}
// The nearest free walker 12–90 m away to hail the taxi.
export function hailer(walkers,x,z,min=12,max=90){
  let best=null,d0=max
  for(const o of walkers){
    if(!o.actor.visible||o.talking)continue
    const d=Math.hypot(o.actor.position.x-x,o.actor.position.z-z)
    if(d>=min&&d<d0){best=o;d0=d}
  }
  return best
}
// A street corner between near and far metres away, picked by r.
export function destination(nodes,x,z,r=Math.random,near=300,far=1500){
  const all=[...nodes],fits=all.filter(n=>{const d=Math.hypot(n.x-x,n.z-z);return d>=near&&d<=far})
  if(fits.length)return fits[Math.floor(r()*fits.length)%fits.length]
  // Near the edge of the loaded streets, the farthest corner over 150 m will do.
  let best=null,d0=150
  for(const n of all){const d=Math.hypot(n.x-x,n.z-z);if(d>d0){best=n;d0=d}}
  return best
}

export function fares({p,stats,town,root,toast,driving,street,rides=()=>[]}){
  let phase='',who=null,spot=null,goal=null,metres=0,clock=0,started=0,wear=0,crashes=0,scan=0,waited=0,leaving=[]
  const marker=group(root),flag=group(root)
  marker.visible=flag.visible=false
  orb(marker,0x27c46f,0,2.55,0,.34,.34,.34)
  sign(marker,'TAKSO!',0,3.05,0,1.25,.36,'#10351f','#ffffff',true)
  const ring=cyl(flag,0x27c46f,0,.19,0,3,.09,3)
  sign(flag,'L · SÕIT',0,3.6,0,1.9,.5,'#10351f','#9dffc8',true)
  const gap=q=>Math.hypot(q.x-p.x,q.z-p.z)
  const walkers=()=>[...town.tiles.values()].flatMap(t=>t.walkers).filter(o=>!o.mount)
  function release(show){
    if(who){who.talking=false;who.still=null;if(show)who.actor.visible=true}
    who=spot=null;marker.visible=false
  }
  function stop(note){
    if(!phase)return
    release(true);phase='';goal=null;flag.visible=false
    if(note)toast(note)
  }
  function hail(){
    // B2094: from the pavement, not out on the road; and there the cars see it (road-art.js still).
    const o=hailer(walkers().filter(o=>o.still==null&&!o.onRoad?.(o.actor.position.x,o.actor.position.z)),p.x,p.z)
    if(!o)return
    who=o;o.talking=true;o.still=o.clock?.()??null;o.pace=0;waited=0
    const q=o.actor.position;spot={x:q.x,y:q.y,z:q.z}
    phase='hail';toast('Klient viipab · peatu tema kõrval')
  }
  function board(){
    const g=graph([...town.tiles.values()].flatMap(t=>t.ways))
    let to=null,route=null
    for(let i=0;i<6&&!route;i++){to=destination(g.nodes.values(),p.x,p.z);route=to&&plan(g,p,to)}
    if(!route)return stop('Pole tänavat, kuhu klient viia')
    who.actor.visible=marker.visible=false
    goal={x:to.x,z:to.z,label:street(to.x,to.z)}
    metres=Math.round(route.length);started=clock;wear=p.wear||0;crashes=0;phase='ride'
    toast('Klient peal · '+goal.label+' · '+metres+' m · €'+fare(metres))
  }
  function pay(){
    const {total:meter,bonus,penalty}=payout(metres,clock-started,crashes),total=payFor('taxi',meter),tip=total-meter
    earn(stats,total,'taxi');deed('fare')
    toast('+€'+total+(bonus?' · fast +€'+bonus:'')+(penalty?' · avarii −€'+penalty:'')+(tip?' · tips +€'+tip:'')) // B911 upgrade tips
    // The passenger gets out on the kerb side and walks off.
    if(who){
      const o=figure(root,who.look,who.profile),a=p.a
      o.position.set(p.x+Math.cos(a)*1.6,p.y,p.z-Math.sin(a)*1.6);o.rotation.y=a-Math.PI/2
      folk(o,{name:'Sõitja',lines:['Aitäh sõidu eest!']}) // B1920
      leaving.push({o,t:0,dx:Math.cos(a),dz:-Math.sin(a)})
    }
    release(true);goal=null;flag.visible=false;phase='look';scan=clock+2
  }
  const api={
    get phase(){return phase},
    // The map pin: the hailing walker, then the destination.
    get pin(){return phase==='ride'?goal:phase==='hail'?spot:null},
    press(){
      if(phase)return stop('Taksotöö lõppes')
      if(!driving())return toast('Taksotööks võta roheline takso')
      phase='look';scan=0;toast('Taksotöö · otsin klienti')
    },
    cancel:stop,
    // Runs after the traffic has moved. Returns the objective line.
    tick(dt){
      clock+=dt
      for(const l of leaving){
        if(isDown(l.o))continue
        l.t+=dt;l.o.position.x+=l.dx*1.3*dt;l.o.position.z+=l.dz*1.3*dt
        l.o.userData.animate?.(l.t,true,false,false)
        if(l.t>4)dispose(l.o)
      }
      leaving=leaving.filter(l=>l.t<=4)
      const on=driving()
      if(!phase)return on?'L · Alusta taksotööd':''
      if(!on||p.wear>=3)return stop(p.wear>=3?'Takso on romu · töö läbi':'Tulid taksost välja · töö läbi'),''
      if(phase==='look'){
        if(clock>=scan){scan=clock+1;hail()}
        return phase==='look'?'Otsi klienti: sõida ringi, kuni keegi viipab':''
      }
      if(phase==='hail'){
        // The walker waits on the spot and waves, facing the taxi.
        const a=who.actor
        if(!a.visible||!walkers().includes(who)){release(false);phase='look';return ''}
        a.position.set(spot.x,spot.y,spot.z);a.rotation.y=headingTo(spot,p)
        a.userData.animate?.(clock,false,false,false)
        marker.visible=true;marker.position.set(spot.x,spot.y+Math.sin(clock*4)*.12,spot.z)
        waited+=dt
        const d=gap(spot)
        if(d>160||waited>90){release(true);phase='look';scan=clock+1;return ''}
        if(canBoard(p.speed,d))board()
        return phase==='hail'?'Peatu viipaja kõrval · '+Math.round(d)+' m':''
      }
      // Each knock that dents the bodywork is one crash, however hard.
      if((p.wear||0)>wear)crashes++
      wear=p.wear||0
      const d=gap(goal),left=Math.ceil(par(metres)-(clock-started))
      flag.visible=d<270
      if(flag.visible){flag.position.set(goal.x,town.height(goal.x,goal.z),goal.z);ring.scale.x=ring.scale.z=1+.1*Math.sin(clock*4)}
      if(arrived(p.speed,d))pay()
      return phase==='ride'?fit('Vii sõitja: ',goal.label,' · '+distanceText(d)+' · €'+payFor('taxi',fare(metres))+(left>0?' · lisatasu veel '+left+' s':'')):''
    }
  }
  // B1881: the steps for the phone's Tööotsad. Behind the wheel the work begins by itself, once for each time one gets in.
  const cabs=()=>[...[...town.tiles.values()].flatMap(t=>t.cars||[]).filter(c=>c.taxi&&!c.stolen).map(c=>c.actor.position),...rides().filter(v=>v.taxi)]
  let begun=false
  track('taxi',{
    at:q=>{const o=nearest(cabs(),q);return o&&{x:o.x,z:o.z,label:'Takso'}},
    tick(){if(!driving())begun=false;else if(!phase&&!begun){begun=true;api.press()}},
    step:()=>!driving()?{i:0,at:nearest(cabs(),p),move:true}:phase==='ride'?{i:4,at:goal,text:'Vii sõitja kohale: '+goal.label}:phase==='hail'?{i:3,at:null}:{i:phase?2:1,at:null}
  })
  return api
}
