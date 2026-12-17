import {box,orb,group,sign,dispose,ink,white} from './art.js'
import {mapMarks} from './hud.js'
const coral=0xef4e39

function helicopter(g){
  const body=group(g)
  orb(body,coral,0,0,0,4.4,2.1,2.35)
  orb(body,0x36688b,1,.26,0,2.68,1.52,2.28)
  box(body,coral,-3,.29,0,4,.46,.49)
  box(body,white,-4.7,.76,0,.71,1.58,.26).rotation.z=.28
  for(const s of [-1,1]){
    box(body,ink,0,-1.36,s*.78,3.54,.12,.14)
    for(const x of [-1,1])box(body,ink,x,-1,s*.78,.13,.8,.14)
    box(body,white,-.5,0,s*1.14,.21,.9,.09)
    box(body,white,-.5,0,s*1.14,.86,.21,.09)
    // B889: PÄÄSTE on both sides and a blue beacon, unlike the teal player-flown Kiil K-2.
    sign(body,'PÄÄSTE',-2.4,.3,s*1.2,1.8,.5,'#ffffff','#d94f38').rotation.y=s>0?0:Math.PI
  }
  orb(body,0x2f7fff,.4,1.3,0,.35,.3,.35)
  box(body,ink,0,1.1,0,.21,.94,.21)
  const rotor=group(body,0,1.57,0)
  for(const a of [0,Math.PI/2])box(rotor,ink,0,0,0,9,.07,.29).rotation.y=a
  return {body,rotor}
}

export function airlift(w){
  const {p,net,outside}=w,flights=[]
  const radio=group(outside,0,16.3,0)
  box(radio,ink,0,.4,0,.65,.82,.48)
  box(radio,0x49ffce,0,.54,.25,.5,.24,.05)
  box(radio,ink,-.22,1.09,0,.06,.65,.06)
  sign(radio,'SOS',0,1.8,0,1,.48,'#d94f38','#fff',true)
  let ready=false,next=0
  net.air=({ready:got,flight,heal,reset})=>{
    if(reset){ready=false;next=0;return}
    if(got){ready=true;w.toast('Õhutoetus leitud · Y kutsub kopteri')}
    if(heal){
      w.stats.health=Math.min(100,w.stats.health+heal)
      w.toast('Õhuabi · +50 kuni täisterviseni')
    }
    if(!flight)return
    if(flight.owner===net.id){ready=false;next=flight.start+60000}
    const g=group(outside,flight.x,flight.y,flight.z)
    g.name='Päästekopter'
    const pack=group(g)
    box(pack,coral,0,.46,0,1.15,.88,.84)
    box(pack,white,0,.92,0,.28,.05,.79)
    for(const s of [-1,1]){
      box(pack,white,0,.46,.43*s,.16,.59,.04)
      box(pack,white,0,.46,.43*s,.59,.16,.04)
    }
    const mark={x:flight.x,z:flight.z,color:coral,icon:'✚',label:'Päästekopter'}
    mapMarks.push(mark)
    flights.push({g,pack,mark,...helicopter(g),start:flight.start})
  }
  return {
    prompt(){
      if(ready||!radio.visible||Math.abs(p.y-16)>.9||Math.hypot(p.x,p.z)>2.25)return false
      w.prompt('E','Võta õhutoetuse kutse',()=>net.send({pos:p,air:'take'}))
      return true
    },
    call(){
      if(ready&&net.online)net.send({pos:p,air:'call'})
    },
    tick(now){
      radio.visible=!ready&&now>=next&&Math.hypot(p.x,p.z)<150
      for(let i=flights.length-1;i>=0;i--){
        const {g,body,rotor,pack,start,mark}=flights[i],t=Math.max(0,(now-start)/1000)
        if(t>9){dispose(g);flights.splice(i,1);mapMarks.splice(mapMarks.indexOf(mark)>>>0,1);continue}
        mark.x=g.position.x+body.position.x
        const d=Math.min(t-3,0)+Math.max(t-5,0)
        body.position.set(d*12,12+d*d,0)
        rotor.rotation.y=t*27
        pack.visible=t>=3
        pack.position.y=10*Math.max(0,1-(t-3)/2)
        pack.rotation.y=Math.min(5,t)*2
      }
    }
  }
}