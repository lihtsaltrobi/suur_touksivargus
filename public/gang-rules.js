// B1494: the endless gang war of Southeast Estonia. Three made-up lads from Põlva and three from Võru meet on a
// road near you, shout about nothing (whose kama is better, who tilted the Taevaskoja rock) and go at it with
// their fists. You may walk on, back a side or try to make peace; driving past in a Kombi-Kalle (the game's
// estate, parody-names.js) starts a fresh row about the car. Pure rules for gangs.js and the tests.
import {cars} from './parody-names.js'
import {moves} from './fists.js'
import {headingTo} from './facing.js'

// Põlva and Võru counties and round them: south of about 58.25° N and east of 26.4° E (projection.js).
export const inSoutheast=(x,z)=>x>99000&&z>130000&&z<215000
export const every=90,last=45,size=3,reach=4 // seconds between clashes, how long one lasts, lads a side, E reach
export const sides={
  polva:{name:'Põlvakad',jacket:0x3f7a4a,shout:'Põlva!'},
  voru:{name:'Võrukad',jacket:0x31375a,shout:'Võro!'},
}
// What they fight about this time.
export const reasons=[
  'Kelle kama on parem?!','Kes pani Taevaskoja kivi viltu?!','Võru keeles on „kõkk“, mitte kook!',
  'Põlva piim on valgem!','Teie bussijaam on väiksem kui meie kuur!','Kes sõi ära jaanipäeva viimase šašlõki?!',
  'Suur Munamägi on meie mägi!','Teie küla koerad hauguvad valesti!',
]
export const reasonOf=seed=>reasons[Math.abs(seed|0)%reasons.length]
export const estate=cars.Estate
// A new row when you drive past in the estate.
export const carRow=['„'+estate+'? See on ju meie auto!“','„Ei ole, meie oma! Võrus sõidavad kõik '+estate+'ga!“']
export const answers=[['Aita põlvakaid','polva'],['Aita võrukaid','voru'],['Proovi neid lepitada','peace'],['Mine mööda','walk']]
// The outcome of your answer: money got, health lost, the line, who won. roll is 0..1.
export function outcome(id,roll=0){
  if(id==='walk')return {money:0,health:0,text:'Sa lähed mööda. Selja taga käib kaklus edasi ja keegi karjub „'+sides.polva.shout+'“.',winner:''}
  if(id==='peace'){
    if(roll<.5)return {money:5,health:0,text:'„No olgu siis…“ Mõlemad pooled lasevad käed alla, surume kätt ja üks pakub sulle €5 kama raha eest.',winner:'peace'}
    return {money:0,health:20,text:'„Mis sina siia trügid?!“ Mõlemad pooled on korraga sinu peale vihased.',winner:''}
  }
  const side=sides[id],other=sides[id==='polva'?'voru':'polva']
  if(!side)return {money:0,health:0,text:'',winner:''}
  return {money:15,health:10,text:side.name+' võitsid! Nad annavad tänuks €15. '+other.name+' jõudsid enne põgenemist ühe korra sulle virutada.',winner:id}
}

// ---- B1829: the fight itself. Before, both sides only swung in place 3 m apart with their backs to each other. Now they
// shout a while, until you are near or patience runs out, then each goes for the nearest foe still up, strikes with the
// game's own punches and kicks (fists.js), staggers back when hit and lies down when he has had enough. The side with
// nobody up has lost. Places are in the clash's own frame: Põlva at -x, Võru at +x, the road along z. No blood.
export const fight={near:16,patience:10,pace:2.4,at:1.2,apart:1.05,hp:62,kick:.25,hit:.74,block:.3,rest:[.35,.8],flee:3.4,up:1.5}
export const lineup=()=>['polva','voru'].flatMap(side=>Array.from({length:size},(_,i)=>{
  const way=side==='polva'?-1:1
  return {side,i,x:way*(1.5+(i%2)*.5),z:(i-1)*1.45,a:way*Math.PI/2,hp:fight.hp,wait:.2+i*.25,act:null,due:0,foe:null,down:-1,n:i}
}))
export const up=q=>q.down<0
// One step of dt seconds at t (seconds); rand 0..1. hold: you are being asked, so nobody goes down meanwhile. Moves the
// lads and returns what happened: [{kind:'hit'|'block'|'down',who,by}].
export function brawl(lads,t,dt,rand=Math.random,hold=false){
  const out=[]
  for(const q of lads){
    if(!up(q))continue
    if(q.act&&t-q.act.at>(q.act.k==='stagger'?.6:q.act.k==='block'?.35:moves[q.act.k].show/1000))q.act=null
    let foe=null,d=Infinity
    for(const o of lads)if(o.side!==q.side&&up(o)){const e=Math.hypot(o.x-q.x,o.z-q.z)-(o===q.foe?.4:0);if(e<d){d=e;foe=o}}
    q.foe=foe
    if(!foe){q.due=0;q.act=null;continue}
    q.a=headingTo(q,foe);d=Math.hypot(foe.x-q.x,foe.z-q.z)
    if(q.act?.k==='stagger')continue
    if(q.due&&t>=q.due){
      q.due=0
      // The foe may have stepped back or gone down since.
      if(q.act&&d<moves[q.act.k].range&&rand()<fight.hit){
        if(!foe.act&&rand()<fight.block){foe.act={k:'block',at:t};out.push({kind:'block',who:foe,by:q})}
        else{
          foe.hp-=moves[q.act.k].damage
          if(hold)foe.hp=Math.max(1,foe.hp)
          foe.due=0
          // A step back, straight away from the one who struck.
          foe.x+=(foe.x-q.x)/(d||1)*.18;foe.z+=(foe.z-q.z)/(d||1)*.18
          if(foe.hp>0){foe.act={k:'stagger',at:t};out.push({kind:'hit',who:foe,by:q})}
          else{foe.act=null;foe.down=t;foe.a=headingTo(q,foe);out.push({kind:'down',who:foe,by:q})}
        }
      }
    }
    if(d>fight.at){if(!q.act){const s=Math.min(d-fight.at+.02,fight.pace*dt)/d;q.x+=(foe.x-q.x)*s;q.z+=(foe.z-q.z)*s}}
    else if(!q.act&&up(foe)&&(q.wait-=dt)<=0){
      const k=rand()<fight.kick?'kick':'punch'
      q.n++;q.act={k,t:q.n,at:t};q.due=t+moves[k].windup/1000
      q.wait=moves[k].cooldown/1000+fight.rest[0]+rand()*fight.rest[1]
    }
  }
  // Nobody stands in another, mate or foe.
  for(const q of lads)for(const o of lads)if(q!==o&&up(q)&&up(o)){
    const dx=q.x-o.x,dz=q.z-o.z,d=Math.hypot(dx,dz),least=q.side===o.side?fight.apart:.8
    if(d<least){const s=(least-d)*Math.min(1,dt*6);q.x+=(d?dx/d:0)*s;q.z+=(d?dz/d:q.i-o.i)*s}
  }
  return out
}
// The side with somebody up while the other lies: it has won. '' while both have one up.
export const won=lads=>{const on=side=>lads.some(q=>q.side===side&&up(q));return on('polva')?on('voru')?'':'polva':'voru'}
