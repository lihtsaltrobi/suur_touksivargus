import {box,group,sign,dispose,ink,white} from './art.js'
import {mapMarks} from './hud.js'
import {airframe} from './airframe.js'
const coral=0xef4e39

function helicopter(g){
  const body=group(g)
  return {body,...airframe(body,true)}
}

export function airlift(w){
  const {p,net,outside}=w,flights=[]
  const radio=group(outside,0,16.3,0)
  box(radio,ink,0,.4,0,.65,.82,.48)
  box(radio,0x49ffce,0,.54,.25,.5,.24,.05)
  box(radio,ink,-.22,1.09,0,.06,.65,.06)
  for(const d of [-1,1]){const s=sign(radio,'SOS',d*.33,.4,0,.44,.3,'#d94f38','#ffffff');s.rotation.y=d*Math.PI/2}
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
    get ready(){return ready&&net.online},
    call(){
      if(ready&&net.online)net.send({pos:p,air:'call'})
    },
    tick(now){
      radio.visible=!ready&&now>=next&&Math.hypot(p.x,p.z)<150
      for(let i=flights.length-1;i>=0;i--){
        const {g,body,rotor,tail,pack,start,mark}=flights[i],t=Math.max(0,(now-start)/1000)
        if(t>9){dispose(g);flights.splice(i,1);mapMarks.splice(mapMarks.indexOf(mark)>>>0,1);continue}
        mark.x=g.position.x+body.position.x
        const d=Math.min(t-3,0)+Math.max(t-5,0)
        body.position.set(d*12,12+d*d,0)
        rotor.rotation.y=t*27;tail.rotation.z=t*45
        pack.visible=t>=3
        pack.position.y=10*Math.max(0,1-(t-3)/2)
        pack.rotation.y=Math.min(5,t)*2
      }
    }
  }
}
