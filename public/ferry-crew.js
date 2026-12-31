// B2320: the people who work in a ferry harbour (ferry-harbour.js): one in a yellow waistcoat by the booths, who tells where to go, and one at
// the bar before the ramp, who looks at the tickets and waves on whoever has one. Made up. Only those of the harbour one is at are there.
import {box,cyl,group} from './art.js'
import {looks,person,drop,live,say} from './vargamae-people.js'
import {isDown} from './folk.js'
import {yards,inYard,ofYard,quayPoint,quayFrame,quayHalf,bar,hours,inMinutes} from './ferry-harbour-rules.js'
import {clock} from './ferry-rules.js'
import {harbourHere} from './ferry-harbour.js'
import {ticketAt} from './ferry.js'
import {G,p,net,onFrame,distance,testApi} from './game.js'

const vest=(body,c)=>{box(body,c,0,1.16,-.02,.47,.5,.33);for(const y of [1.02,1.24])box(body,0xe8ecef,0,y,-.02,.48,.05,.34)}
looks.praamikassa={look:2,name:'Aime',at:{model:1,hair:1,hairColor:1,skin:0,gear:0,bag:3,jewel:0,tall:4,mass:5,fit:[2,8,4,5,2,2]},
  dress({body,forearms}){vest(body,0xe9e13a);const r=group(forearms[1],0,-.36,-.06);box(r,0x1b1f24,0,0,0,.08,.2,.06);cyl(r,0x1b1f24,.02,.15,0,.015,.14,.015);return {}}}
looks.praamikai={look:1,name:'Arvo',at:{model:0,hair:0,hairColor:4,skin:0,gear:0,bag:3,tall:7,mass:9,fit:[2,8,1,2,2,2]},
  dress({head,body,forearms}){vest(body,0xf08a24);cyl(head,0x16305c,0,1.93,0,.4,.1,.42);box(head,0x16305c,0,1.89,-.2,.3,.03,.16);const r=group(forearms[1],0,-.38,-.05);cyl(r,0xe05a2a,0,-.12,0,.05,.34,.05);return {}}}
// Where they stand: by the first island on the side of the ferry, and beside the bar.
const post=y=>({kassa:{...inYard(y,y.arm-2.4,y.islands[0]),a:y.a+Math.PI},kai:{...quayPoint(y,bar.u+1.1,-(bar.half+.9)),a:y.berth.a+Math.PI}})
let crew=null,said={kai:0,kassa:0},was=''
const plan={see:null,pose:'',talk:false}
function clear(){for(const o of [crew.kassa,crew.kai])drop(o);crew=null}
onFrame(343.7,dt=>{
  const s=harbourHere(),y=s?.y
  if(crew&&(!y||crew.y!==y))clear()
  if(!y)return
  if(!crew){const at=post(y);if(Math.min(distance(at.kassa),distance(at.kai))>130)return;crew={y,at,kassa:person('praamikassa',at.kassa,{role:true,talk:false}),kai:person('praamikai',at.kai,{role:true,talk:false})}}
  const g=s.state,t=net.now()/1000,ticket=ticketAt(y),me=quayFrame(y,p.x,p.z),near=me.u>bar.u&&me.u<bar.u+16&&Math.abs(me.v)<9,letting=g.on
  // The one at the ramp: arms on the hips while nothing goes, an arm out while cars and people do.
  const kai=crew.kai,kassa=crew.kassa
  if(!isDown(kai.g)){
    const d=distance(kai.g.position);plan.see=d<20?p:null;plan.talk=letting&&(!near||!!ticket);plan.pose=near&&letting&&!ticket?'fold':letting?'point':'hips'
    if(!plan.see&&letting)plan.see=inYard(y,20,0)
    if(d<150)live(kai,dt,plan)
    const line=!near?'':!letting?g.ferry&&g.since<hours(y.q).open?'Oodake, enne tullakse maha.':'Veel ei lase. Pealesõit '+inMinutes(g.opens-t)+'.':ticket?'Aitäh! '+(p.ride?'Sõitke':'Astuge')+' peale.':'Pilet, palun! Kassa on järjekorra alguses.'
    if(line&&(line!==was||G.elapsed-said.kai>9)){was=line;said.kai=G.elapsed;say(kai,line,5)}else if(!line)was=''
  }
  if(!isDown(kassa.g)){
    const d=distance(kassa.g.position),at=ofYard(y,p.x,p.z);plan.see=d<16?p:null;plan.pose='';plan.talk=d<8&&!!kassa.bubble
    if(d<150)live(kassa,dt,plan)
    if(d<13&&at.s>y.arm-3&&G.elapsed-said.kassa>24){said.kassa=G.elapsed;say(kassa,ticket?ticket.lane&&p.ride?'Rada '+ticket.lane+', palun. Väljub '+clock(g.next.time)+'.':'Head reisi! Minge kai poole.':'Tere! Pilet kassast, siis rajale.',6)}
  }
})
testApi({ferryCrew:{get crew(){return crew},post,yards,quayHalf}})
