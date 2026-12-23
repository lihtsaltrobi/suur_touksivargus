// B1494: the endless gang war of Southeast Estonia. Three made-up lads from Põlva and three from Võru meet on a
// road near you, shout about nothing (whose kama is better, who tilted the Taevaskoja rock) and go at it with
// their fists. You may walk on, back a side or try to make peace; driving past in a Volask V70 (the game's
// estate, parody-names.js) starts a fresh row about the car. Pure rules for gangs.js and the tests.
import {cars} from './parody-names.js'
import {moves} from './fists.js'
import {headingTo,headingOf} from './facing.js'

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
export const carRow=['„'+estate+'? See on ju meie auto!“','„Ei ole, meie oma! Võrus sõidavad kõik '+estate+'-ga!“']
export const answers=[['Aita põlvakaid','polva'],['Aita võrukaid','voru'],['Proovi neid lepitada','peace'],['Mine mööda','walk']]
// The outcome of your answer: money got, health lost, the line, who won. roll is 0..1, chance how easily they make peace.
export function outcome(id,roll=0,chance=.5){
  if(id==='walk')return {money:0,health:0,text:'Sa lähed mööda. Selja taga käib kaklus edasi ja keegi karjub „'+sides.polva.shout+'“.',winner:''}
  if(id==='peace'){
    if(roll<chance)return {money:5,health:0,text:'„No olgu siis…“ Mõlemad pooled lasevad käed alla, surume kätt ja üks pakub sulle €5 kama raha eest.',winner:'peace'}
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
// One step of dt seconds at t (seconds); rand 0..1. hold: you are being asked, so nobody goes down
// meanwhile; with a side's name only that side stays up (B1833: you back it). Moves the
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
          if(hold===true||hold===foe.side)foe.hp=Math.max(1,foe.hp)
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
  spread(lads,dt)
  return out
}
// Nobody stands in another, mate or foe.
function spread(lads,dt){
  for(const q of lads)for(const o of lads)if(q!==o&&up(q)&&up(o)){
    const dx=q.x-o.x,dz=q.z-o.z,d=Math.hypot(dx,dz),least=q.side===o.side?fight.apart:.8
    if(d<least){const s=(least-d)*Math.min(1,dt*6);q.x+=(d?dx/d:0)*s;q.z+=(d?dz/d:q.i-o.i)*s}
  }
}
// The side with somebody up while the other lies: it has won. '' while both have one up.
export const won=lads=>{const on=side=>lads.some(q=>q.side===side&&up(q));return on('polva')?on('voru')?'':'polva':'voru'}

// ---- B1833: how a meeting goes. Its id is the time window it falls in, so every page that meets them then has the same
// row, the same mood and the same luck in making peace. Half of them end in a real fight; the others only shout and part,
// shove each other and calm down, or find out they are friends and leave together. What you do counts for more: backing a
// side is always a fight, peace comes easier while no fist has flown, and with the police about they scatter.
export const seedOf=now=>Math.imul(Math.floor(now/(every*1000))+1,2654435761)>>>0
export function dice(seed,salt=0){
  let t=(seed^Math.imul(salt+1,0x9e3779b1))+0x6d2b79f5|0
  t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61)
  return ((t^t>>>14)>>>0)/2**32
}
export const moods=[['fight',.5],['shout',.18],['shove',.16],['friends',.16]]
export function moodOf(seed){let r=dice(seed,1);for(const [mood,share] of moods)if((r-=share)<0)return mood;return 'fight'}
export const peaceChance=mood=>({fight:.4,shove:.7,shout:.8,friends:1})[mood]
// Seconds a mood without a fight lasts once they are at it, and how it ends.
export const lasts={shout:5,shove:7.5,friends:4},ends={shout:'calm',shove:'calm',friends:'peace'}
export const copsAt=40 // metres
// What they say at the end: one from Põlva, one from Võru.
const last2={
  shout:[['„Mis me siin karjume, lehmad on lüpsmata!“','„Meil kah! Homme samal ajal?“'],['„Hääl läts ärä. Vaidleme teinekõrd.“','„Mul kah. Tervitä vanaimmä!“'],['„Buss lätt viie minuti peräst!“','„Oot-oot, meil kah!“']],
  shove:[['„Sa astsit mu varba pääle!“','„Ega ma meelega. Anna andis, velekene!“'],['„Ettevaatust, ema kudas selle kampsuni!“','„Ilus muster. No läämi sis kodo.“'],['„Kiä tõukas?!“','„Tuul oll. Nägemist!“']],
  friends:[['„Tegelt om teie kama kah hää.“','„Ja teie piim! Läämi üten kohvikuhe!“'],['„Oot, su vanaimä om mu vanaimä sõsar!“','„Sugulanõ! Tulõ siiä!“'],['„Meil om šašlõkk. Kellel om kurk?“','„Meil! Läämi üten!“']],
  police:[['„Politsei! Meid es olõ siin!“','„Mi korjami siin seeni!“'],['„Politsei! Kes ees, see mees!“','„Uma jala selgä!“']],
}
export const lastWords=(kind,seed)=>{const list=last2[kind];return list[Math.floor(dice(seed,2)*list.length)]}
// One step of a shoving match: each goes for the one opposite and pushes him a step back, nobody is hurt.
export function shoves(lads,t,dt,rand=Math.random){
  const out=[]
  for(const q of lads){
    const foe=lads.find(o=>o.side!==q.side&&o.i===q.i)
    if(q.act&&t-q.act.at>(q.act.k==='stagger'?.6:.5))q.act=null
    if(!up(q)||!up(foe)){q.due=0;continue}
    q.a=headingTo(q,foe)
    const d=Math.hypot(foe.x-q.x,foe.z-q.z)
    if(q.due&&t>=q.due){
      q.due=0
      if(q.act?.k==='push'&&d<1.2){foe.act={k:'stagger',at:t};foe.due=0;foe.x+=(foe.x-q.x)/(d||1)*.35;foe.z+=(foe.z-q.z)/(d||1)*.35;out.push({kind:'shove',who:foe,by:q})}
    }else if(q.act)continue
    else if(d>.85){const s=Math.min(d-.83,1.5*dt)/d;q.x+=(foe.x-q.x)*s;q.z+=(foe.z-q.z)*s}
    else if((q.wait-=dt)<=0){q.act={k:'push',at:t};q.due=t+.22;q.wait=.9+rand()*1.5}
  }
  return out
}
// How they leave, since: seconds after the last words began. calm: back to their own side, then each side its own way
// along the road; peace: together in the middle, a handshake, then all the same way; police: off at once.
export const talked=2.6,stroll=1.5
export function depart(lads,how,since,dt){
  for(const q of lads){
    if(!up(q))continue
    const own=q.side==='polva'?-1:1,x=own*(how==='peace'?.42:1.5+(q.i%2)*.5)
    q.act=null
    if(how==='police'||since>talked){
      const way=how==='peace'?1:own
      q.z+=way*(how==='police'?fight.flee:stroll)*dt;q.a=headingOf(0,way);q.x+=Math.max(-dt,Math.min(dt,x-q.x))
      continue
    }
    const z=(q.i-1)*1.45,d=Math.hypot(x-q.x,z-q.z)
    if(d>.02){const s=Math.min(1,1.8*dt/d);q.x+=(x-q.x)*s;q.z+=(z-q.z)*s}
    q.a=headingOf(-own,0)
  }
  spread(lads,dt)
}

// ---- B1922: the same meeting on every page near by. What a page adds (somebody has come close, backs a side, hits one)
// is a list of events in the note the server keeps (shared-people-rules.js); from its seed and those events a meeting runs
// the same everywhere, in steps of STEP s, with its own dice. A page that hears of an event late, or comes late, runs it
// again from the start: at most some thousand steps of six lads. Times here are seconds since the meeting's slot began.
//   s begun · q somebody is asked · u let go · b side backed · e peace tried · c the estate drove past · p police · h a lad hit
export const STEP=1/30,sideOf=['polva','voru']
export const meeting=seed=>({seed,mood:moodOf(seed),lads:lineup(),n:-1,next:0,dice:100,since:0,winner:'',ended:0,over:0,back:'',words:null,asked:false,answered:'',car:false})
function brawlNow(c,t){
  if(c.mood!=='fight')for(const q of c.lads){q.act=null;q.due=0}
  c.mood='fight';c.since||=t
}
function finish(c,how,kind,t){
  c.winner=how;c.ended=t;c.over=t+(how==='police'?9:16);c.words=lastWords(kind,c.seed)
  for(const q of c.lads)q.act=null
}
function apply(c,[what,,,...v],t){
  if(what==='c'){c.car=true;return}
  if(what==='q'){c.asked=!c.winner;return}
  if(what==='u'){c.asked=false;return}
  if(c.winner&&what!=='h')return
  if(what==='s')c.since||=t
  if(what==='b'){c.asked=false;c.answered=c.back=sideOf[v[0]]||'polva';brawlNow(c,t)}
  if(what==='e'){
    c.asked=false;c.answered='peace'
    if(outcome('peace',dice(c.seed,3),peaceChance(c.mood)).winner)finish(c,'peace','friends',t);else brawlNow(c,t)
  }
  if(what==='p')finish(c,'police','police',t)
  if(what==='h'){
    const q=c.lads[v[0]]
    if(!q||!up(q))return
    q.hp=0;q.down=t;q.act=null;q.rise=null;q.blow=[v[1],v[2]/100]
    if(!c.winner)brawlNow(c,t)
  }
}
// Runs c up to t; ev: the events with their times in s, oldest first. Returns what happened in the last third of a second.
export function run(c,ev,t){
  const out=[]
  if(c.n<0){if(!ev.length||ev[0][1]>t)return out;c.n=Math.floor(ev[0][1]/STEP)}
  const rand=()=>dice(c.seed,c.dice++)
  while((c.n+1)*STEP<=t&&!(c.over&&c.n*STEP>c.over)){
    const now=++c.n*STEP
    while(c.next<ev.length&&ev[c.next][1]<=now)apply(c,ev[c.next++],now)
    for(const q of c.lads){q.px=q.x;q.pz=q.z}
    const fists=!c.winner
    if(fists&&c.since&&(c.mood==='fight'||c.mood==='shove')){
      const hits=c.mood==='shove'?shoves(c.lads,now,STEP,rand):brawl(c.lads,now,STEP,rand,c.asked||c.back)
      if(t-now<.34)out.push(...hits)
      const w=won(c.lads)
      if(w){c.winner=w;c.over=now+7}
    }
    if(!c.winner&&c.since&&c.mood!=='fight'){if(c.asked)c.since+=STEP;else if(now-c.since>lasts[c.mood])finish(c,ends[c.mood],c.mood,now)}
    if(!c.winner)continue
    // The beaten get up and run off along the road, each side its own way; those who part walk off (depart()).
    for(const q of c.lads){
      const lost=!c.ended&&q.side!==c.winner
      if(up(q)?!lost:!lost&&!c.ended)continue
      if(!up(q)){
        if(now-q.down>1.7)q.rise??=now
        if(q.rise==null||now-q.rise<.55)continue
        if(c.ended){q.down=-1;q.rise=null;continue}
      }
      if(lost){const way=q.side==='polva'?-1:1;q.z+=way*fight.flee*STEP;q.a=headingOf(0,way)}
    }
    if(c.ended)depart(c.lads,c.winner,now-c.ended,STEP)
  }
  return out
}
