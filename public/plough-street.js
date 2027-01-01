// B2106: the clearing firm in the city: the places with what lies on them, the owner at the wheel with the blade down, the machines of the
// staff at work, the yard with its machines, and the people one meets there. The ground is moved here at once by the functions of
// plough-ground-rules.js and told to the server ({pind:{…}}, server/msg/plough.mjs), whose copy is the one that counts. Where the staff
// work follows from the clock, so nothing is sent for their driving. Nothing runs while no place is near.
import {offer} from './pad-extras.js'
import * as R from './plough-rules.js'
import {reach,poseOf,placed,sweep,result,covered,partly,laps,along,far,world,onGround,unpack,cells,sumOf,EDGE,C} from './plough-ground-rules.js'
import {ground,implement,beside,depot,depotSolids,fascia,kebabStand,mess} from './plough-art.js'
import {customers,stuff,sorts,said,surprises,chanceLooks} from './plough-lines.js'
import {said as lines} from './business-lines.js'
import {who as staffOf} from './business-staff.js'
import {waiting} from './business-parts.js'
import {say as euro,dayOf} from './business-rules.js'
import {staffMenu,vest} from './business-people.js'
import {firm,live,send,guide,drives} from './plough.js'
import {firmStreet} from './firm-street.js'
import {colourOf} from './crew-art.js'
import {T,vehicle,pedestrian,dispose} from './art.js'
import {puff} from './puffs.js'
import {folk,isDown} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {headingTo} from './facing.js'
import {leash} from './vehicle-trip.js'
import {swing} from './venue-people.js'
import {grounds,floors} from './clearings.js'
import {setExtras,slab} from './props-rules.js'
import {now as today,onSeason} from './season.js'
import {unseat} from './rides.js'
import {releaseMouse} from './input.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {G,w,p,ui,net,phoneApp,town,scene,outside,down,onSetup,onFrame,onKey,onPrompt,ask,testApi,distance,floor,seldom} from './game.js'

const {places,byId,yard,rates,stuffOf,fallOf,jobAt,dealAt,doneOf,machineSpot,mayFound,skillWord,payOf,dayPay,dayNumber}=R,MINE=R.MINE,rideTypes={traktor:'Tractor',kastiauto:'Hiiluks'},CREWS=3
const hex=c=>new T.Color(colourOf(c)).getHex(),kindNow=()=>firm.view&&!firm.view.rest?stuffOf(firm.view.season):stuffOf(today.season)
// Nothing of the city stands on a place, before its garages or in the yard.
const inYard=(x,z)=>{if(Math.abs(x-yard.x)>20||Math.abs(z-yard.z)>20)return false;const [u,v]=R.toYard(x,z);return Math.abs(u)<=yard.len/2+1&&Math.abs(v)<=yard.wide/2+1}
grounds.push((x,z)=>onGround(x,z,1.5)||places.some(s=>s.kind==='tanav'&&Math.abs(x-s.x)<50&&Math.abs(z-s.z)<50&&far(s,x,z)<=EDGE*C+4.2&&s.zones.some(q=>{const [a,b]=world(s,(q.u0+q.u1)/2,s.wide/2+EDGE*C+1.6);return Math.hypot(x-a,z-b)<3.4}))||inYard(x,z))
// The trees of a tile go by circles: rows of them over each place.
const rounds=[...places,{...yard,yard:true}].flatMap(s=>{const r=s.wide/2+3.4,n=Math.ceil((s.len+4)/(r*1.1));return Array.from({length:n+1},(_,i)=>{const u=-2+(s.len+4)*i/n,[x,z]=s.yard?R.inYard(u-s.len/2,0):world(s,u,s.kind==='tanav'?1.6:0);return [x,z,s.kind==='tanav'?r+1.6:r]})})
floors.push(t=>{for(const c of rounds)if(Math.abs(t.x-c[0])<150+c[2]&&Math.abs(t.z-c[1])<150+c[2])t.keep.push(c)})
mapMarks.push({x:yard.x,z:yard.z,color:0xe2852a,icon:'L',label:yard.name+' · oma äri'})

// ---- The places near the player. q: {s, art, tile, things, g, k (what lies there), key, rec (the server's own record), n, line, flight}.
const near=new Map(),crews=new Map();let kebabs=[],B=null,looked='',scan=9,sentAt=0
const amountNow=k=>{const t=net.now(),n=dayNumber(dayOf(t)),f=fallOf(n,k);return hourNow(t)>=f.hour?f.amount:0}
const hours=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Tallinn',hour:'2-digit',hourCycle:'h23'}),hourNow=t=>+hours.format(t)
const shareOf=c=>Math.min(.995,Math.max(c.f+(net.now()-c.at)/1000*c.rate,10/laps(byId[c.p]).len))
// What a place shows: what the server has of it, else what one of the staff has done, else what has fallen today.
function truth(q){
  const id=q.s.id,c=crews.get(id),j=B&&jobAt(B,id);let k,a,share=0,key
  if(q.rec&&!(q.rec.done&&j&&G.elapsed>(q.rec.till||0)))return // a clean one is covered anew when the next job comes
  q.rec=null
  if(c&&!c.done){k=c.k;a=c.a;share=shareOf(c);key='c'+k+a}
  else if(j){k=j.k;a=j.a;share=doneOf(j);key='j'+k+a}
  else if(c?.done){k=kindNow();a=Math.max(1,amountNow(k));share=1;key='d'+k}
  else{k=kindNow();a=amountNow(k);key='s'+k+a}
  if(q.key!==key||!q.g||q.g.at===undefined||share<q.g.at-.02){q.key=key;q.k=k;q.g={...covered(q.s,a),at:0,neat:true};q.amount=a;q.fresh=true}
  q.share=share
}
// The laps already driven are done anew a piece a picture, so that a place one comes to costs no hitch.
function catchUp(q){
  if(q.rec||!q.g||q.g.at===undefined||q.g.at>=q.share-1e-4){if(!q.fresh)return;q.fresh=false}
  else{const to=Math.min(q.share,q.g.at+.012);partly(q.s,q.amount,to,1.35,q.g);if(to<q.share&&q.art?.ready&&(q.skip=(q.skip||0)+1)%6)return}
  q.art?.show(q.g,q.k)
}
function open(s){const q={s,art:null,tile:null,things:null,g:null,rec:null,key:'',k:'lumi',share:0,n:0,line:[],flight:[]};near.set(s.id,q);if(net.online)net.send({pind:{look:s.id}});return q}
function bare(q){q.art?.drop();q.things?.drop();q.art=q.things=q.tile=null;solidsDue=true}
function shut(q){bare(q);near.delete(q.s.id)}
let solidsDue=false
function look(){
  const on=p.room==='city'&&!w.game;B=firm.view&&!firm.view.rest?live():null
  if(looked!==net.id&&net.online){looked=net.id;for(const q of near.values()){q.rec=null;q.flight=[];net.send({pind:{look:q.s.id}})}}
  for(const s of places){
    let q=near.get(s.id);const d=distance(s)
    if(!q){if(!on||d>reach.see)continue;q=open(s)}
    else if(!on||d>reach.see+30){shut(q);continue}
    const t=town.current?.(s.x,s.z);if(q.tile&&q.tile!==t)bare(q) // the tile may be built again
    truth(q)
    if(!q.art&&t?.built&&q.g){q.tile=t;q.art=ground(s);q.fresh=true;q.art.show(q.g,q.k)}
    if(q.art?.ready&&(!q.things||q.things.k!==q.k)){q.things?.drop();q.things=beside(s,q.k);q.things.k=q.k;solidsDue=true}
  }
  if(solidsDue){solidsDue=false;setExtras('plough-places',[...near.values()].flatMap(q=>q.things?.solids||[]))}
}
onSeason(()=>{for(const q of near.values()){q.key='';if(q.things){q.things.drop();q.things=null}}})

// ---- What the server says of the ground.
function receive(m){
  if(Array.isArray(m.crews)){
    crews.clear();kebabs=[];for(const c of m.crews){if(c.kebab)kebabs.push(c);else if(byId[c.p])crews.set(c.p,c)}
    return
  }
  const q=near.get(m.id);if(!q)return
  if(m.error){toast(m.error);if(!q.rec?.mine||m.error!=='Tule masinaga lähemale'){q.rec=null;q.key='';drop(q);net.send({pind:{look:m.id}})}return}
  if(m.over)return over(q,m.over)
  if(m.s){ // somebody else's strokes
    if(!q.rec||q.rec.mine)return net.send({pind:{look:m.id}})
    for(let i=1;i<m.s.length;i++)sweep(q.s,q.g,m.s[i-1],m.s[i],m.w);q.art?.show(q.g,q.k);return
  }
  if(typeof m.c!=='string'){q.rec=null;q.key='';truth(q);return}
  const c=unpack(m.c,cells(q.s));if(!c)return
  const mine=m.by===net.id&&!m.done;q.rec={mine,done:!!m.done,by:m.by};q.k=m.k;q.g={cells:c,hit:m.hit||0};q.n=Math.max(q.n,m.n||0)
  if(mine){ // what the server had not had yet when it said so is done again on top of it
    q.flight=q.flight.filter(f=>f.n>(m.n||0));for(const line of [...q.flight.map(f=>f.line),q.line])for(let i=1;i<line.length;i++)sweep(q.s,q.g,line[i-1],line[i],wide())
  }else{q.flight=[];q.line=[]}
  q.art?.show(q.g,q.k);told=''
}
function over(q,o){
  const c=customers[q.s.id];q.rec={mine:false,done:true,till:G.elapsed+8};drop(q);sound.ping()
  toast(c.who+': „'+c.thanks+'“'+(o.fixed?'':' · kassasse +'+euro(o.pay)))
  if(o.harm)setTimeout(()=>toast('Kahju: '+euro(o.harm)+' · sahk riivas asju'),2600)
  else if(o.blocked?.length)setTimeout(()=>toast('Vall jäi ette: '+q.s.zones[o.blocked[0]].text.replace(/ pääseb.*| saab.*| on vaba/,'')+'. Tasu on väiksem'),2600)
  glad={id:q.s.id,till:G.elapsed+40}
}
let glad=null
const drop=q=>{q.line=[];q.flight=[]}

// ---- The owner at the wheel. at: the machine of one's own firm that one drives.
let own=null,told='',spoke=0,dustAt=0,line=''
const wide=()=>own?own.wide||rates.sahk.machines[own.type].wide+(firm.view?.kit.includes('lai')?rates.lai.wide:0):1.35
// B2280: the city's tractor of the night round (night-plough.js) has the same blade, keys and snow: own() gives {ride, type, wide} when one
// drives it, place() the street under it, all() those near; wide(id): half the blade of another player who does.
export const lent={own:()=>null,place:()=>null,all:()=>[],wide:()=>0}
const ridden=()=>{
  if(!p.ride||w.game||p.room!=='city')return null
  if(G.rideId?.startsWith('oosahk-'))return own?.ride===G.rideId?own:lent.own()
  if(!G.rideId?.startsWith('sahk-')||!firm.view?.mine)return null
  if(own?.ride===G.rideId)return own
  const m=firm.view.machines.find(m=>m.i===firm.view.mine.m);return m&&G.rideId.endsWith('-'+m.i)?{ride:G.rideId,i:m.i,type:m.type}:null
}
function takeOut(i){
  if(p.ride||p.seat)return toast('Tule enne sõidukist välja')
  send('drive',{m:i},m=>{const id=m?.ride||firm.view?.machines.find(q=>q.i===i)&&Object.keys(net.state).find(k=>k.startsWith('ride:sahk-')&&k.endsWith('-'+i))?.slice(5);if(id)enter(id,8)})
}
function enter(id,tries){
  const v=net.state['ride:'+id];if(!v)return tries?setTimeout(()=>enter(id,tries-1),300):toast('Masin ootab õues · istu sisse')
  net.change({['ride:'+id]:{...v,owner:net.id}},()=>{
    p.ride=v.type;G.rideId=v.id;Object.assign(p,{x:v.x,z:v.z,a:v.a,wear:0,tyres:0,speed:0,color:v.color,turbo:false})
    if(!spoken){spoken=true;toast('G langetab ja tõstab '+(kindNow()==='lumi'?'saha':'harja')+' · lumi läheb paremale')}
  },()=>toast('Masin ootab õues · istu sisse'))
}
let spoken=false
function bringIn(){send('park',{},()=>{unseat();const [x,z]=R.inYard(0,yard.wide/2-1);p.x=x;p.z=z;p.y=floor(x,z)})}
drives({fn:i=>{phoneApp.close?.(false);takeOut(i)},home:()=>!!own})
function lower(to){
  if(!own)return;p.blade=to;const w_=stuff[kindNow()];sound.thud(.4);line='';toast(to===2?w_.down:w_.up)
  if(to!==2)liftAll()
}
const liftAll=but=>{for(const q of near.values())if(q!==but&&q.last)lift(q);for(const q of lent.all())if(q!==but&&q.last)lift(q)}
function lift(q){flush(q,true);q.last=null;q.line=[]}
function flush(q,all){
  if(q.line.length<2||!all&&performance.now()-sentAt<220)return
  sentAt=performance.now();const l=q.line,o={push:l,n:++q.n,sum:sumOf(q.g)};net.send(q.field?{[q.field]:o}:{pind:{id:q.s.id,...o}});q.flight.push({n:q.n,line:l});if(q.flight.length>12)q.flight.shift();q.line=[l.at(-1)]
}
const struck=g=>typeof g.hit==='number'?g.hit:g.hit.reduce((a,b)=>a+b,0)
// The blade goes over the ground: at once here, a few times a second to the server.
function plough(q){
  const s=q.s,pose=poseOf(s,p.x,p.z,-Math.sin(p.a),-Math.cos(p.a))
  if(!q.last){q.last=pose;q.line=[pose];return}
  if(Math.hypot(pose[0]-q.last[0],pose[1]-q.last[1])<18)return flush(q)
  if(!q.rec?.mine){
    if(q.field){q.last=pose;q.line=[pose];return}
    const j=B&&jobAt(B,s.id);if(q.rec&&!q.rec.done||!j){q.last=pose;q.line=[pose];if(told!==s.id){told=s.id;toast(q.rec&&!q.rec.done?'Siin lükkab praegu keegi teine':'Siin sind keegi ei oota · vali leping')}return}
    if(q.rec){q.last=pose;q.line=[pose];return}
    const g=partly(s,j.a,doneOf(j));q.rec={mine:true,done:false,by:net.id};q.k=j.k;q.g={cells:g.cells,hit:0};q.key=''
  }
  const hit=struck(q.g),moved=sweep(s,q.g,q.last,pose,wide());q.last=pose;q.line.push(pose);if(q.line.length>30)flush(q,true)
  if(struck(q.g)!==hit){sound.clang(2);if(q.struck)q.struck();else toast('Riivasid '+(s.kind==='parkla'?'asju':'autot')+' · kahju '+euro(rates.sahk.own.hit))}
  if(moved){
    q.art?.show(q.g,q.k);const t=performance.now()
    if(t>dustAt){
      dustAt=t+110;const l=wide()+.4,f=2.4-l*.35,a=p.a,fx=-Math.sin(a),fz=-Math.cos(a),rx=-fz,rz=fx,x=p.x+fx*f+rx*l,z=p.z+fz*f+rz*l,n=Math.min(3,1+moved/60)
      for(let i=0;i<n;i++)puff(q.k==='lumi'?'snow':'dust',x,p.y+.35,z,rx*(1.5+Math.random())+fx,rz*(1.5+Math.random())+fz,q.k==='lumi'?.8:.6)
    }
    if(t>spoke){spoke=t+380;sound.rustle(.4)}
  }
  flush(q)
}
const nearest=most=>{let best=null,d=most;for(const q of near.values()){const l=far(q.s,p.x,p.z);if(l<d){d=l;best=q}}return best}
onFrame(221.6,()=>{
  own=ridden()
  if(!own){if(p.blade!==undefined){delete p.blade;liftAll()}if(G.tool)G.tool='';return p.ride?undefined:seldom}
  p.blade??=1;const k=stuff[kindNow()];G.tool=p.blade===2?k.tool+' üles':k.tool+' alla'
  if(p.blade!==2)return
  const top=own.type==='traktor'?4.6:5.6;if(p.speed>top)p.speed=top;if(p.speed<-top)p.speed=-top
  const q=own.lent?lent.place():nearest(7);liftAll(q)
  if(q?.g)plough(q)
})
offer('KeyG',()=>!!own&&!w.game&&G.tool)
onKey(65.4,e=>{if(e.code!=='KeyG'||e.repeat||!own||w.game)return;lower(p.blade===2?1:2);return true})

// The line over the small map: how far it is, what is in the way, how long there is.
let state=null,stateAt=0
function status(){
  const t=performance.now();if(t<stateAt)return line;stateAt=t+300;state=null
  const q=nearest(10),j=q&&B&&jobAt(B,q.s.id)
  if(q?.rec?.mine){
    const r=state=result(q.s,q.g),c=customers[q.s.id];state.id=q.s.id
    line='Puhasta õu: '+c.name+' · puhas '+Math.floor(r.share*100)+'%'+(r.blocked.length?' · vaata, et '+q.s.zones[r.blocked[0]].text:r.ready?' · valmis':j?' · aega '+R.hoursTo(j.due,net.now()):'')
  }else if(j)line='Lase '+(j.k==='lumi'?'sahk':'hari')+' alla ja puhasta õu: '+customers[q.s.id].name
  else{const o=B&&[...B.jobs].filter(j=>!j.who||j.who===MINE).sort((x,y)=>x.due-y.due)[0];line=o?'Sõida järgmist õue puhastama: '+customers[o.p].name+' · '+Math.round(distance(byId[o.p]))+' m':'Vii masin tagasi firma õue, tööd praegu ei ole'}
  return line
}
onFrame(302.95,()=>{if(!own||own.lent)return seldom;const l=status();if(!w.game&&!G.objective)G.goal('plough',l)})
const hand=id=>{const q=near.get(id);if(q){lift(q);net.send({pind:{hand:id}})}}
onPrompt(76.35,()=>{
  if(!own||own.lent||w.game||p.seat||Math.abs(p.speed||0)>2)return false
  if(state?.ready){const q=near.get(state.id);if(q?.rec?.mine&&far(q.s,p.x,p.z)<reach.hand)return ask('E','Anna üle · puhas '+Math.floor(state.share*100)+'%',()=>hand(state.id))}
  if(inYard(p.x,p.z))return ask('E','Jäta masin õue',bringIn)
  return false
})

// ---- The machines one sees: those of the staff at work (the nearest few), those that stand in the yard, and the plough before every machine.
const cars=new Map(),fronts=new Map(),movers=[];let solidAt=null
function car(key,type,colour,k,at,down_,run,dt){
  let o=cars.get(key);const paint=hex(colour),is=[type,paint,k].join()
  if(o?.is!==is){if(o)dispose(o.g);const g=new T.Group();outside.add(g);vehicle(g,rideTypes[type],paint);o={is,g,front:implement(g,rideTypes[type],k,rates.sahk.machines[type].wide,paint),down:0};g.name='Lumefirma masin';cars.set(key,o)}
  o.seen=G.elapsed;o.g.position.set(at.x,floor(at.x,at.z),at.z);o.g.rotation.y=at.a
  o.down+=((down_?1:0)-o.down)*Math.min(1,dt*4);o.front.userData.set(o.down,run?1:0);return o
}
// Where one of the staff drives at this moment: up to where the place is clear, and back again.
function drives_(c,q){
  const s=q.s,{len}=laps(s),D=shareOf(c)*len,L=Math.min(60,D),t=((net.now()/1000-(c.lag||0))*2.2)%(2*L),d=t<L?D-L+t:D-(t-L),l=along(s,Math.max(0,d)/len),o=placed(s,l.pose);return {...o,down:t<L&&l.down,back:t>=L}
}
function machines(dt){
  movers.length=0;let first=null
  const l=[...crews.values()].filter(c=>!c.done&&near.get(c.p)?.art?.ready&&!near.get(c.p).rec&&distance(byId[c.p])<170).sort((a,b)=>distance(byId[a.p])-distance(byId[b.p])).slice(0,CREWS)
  for(const c of l){
    let o=drives_(c,near.get(c.p));const dir=o.back?-1:1,ahead={x:o.x-Math.sin(o.a)*3.4*dir,z:o.z-Math.cos(o.a)*3.4*dir}
    if(distance(ahead)<2.9){c.lag=(c.lag||0)+dt;o=drives_(c,near.get(c.p));c.stopped=true}else c.stopped=false // they wait for whoever stands in the way
    // B2388: it drives after that place by its wheels (vehicle-trip.js leash), back again in reverse.
    const b=(c.on??=leash(rideTypes[c.type])).go(o.x,o.z,o.a,o.back,dt);o.x=b[0];o.z=b[1];o.a=b[2]
    c.x=o.x;c.z=o.z;car('c'+c.p,c.type,c.colour,c.k,o,o.down,!c.stopped,dt)
    movers.push({x:o.x,y:floor(o.x,o.z),z:o.z,a:o.a,ride:true,flow:true,hard:true,half:2.3});if(distance(o)<14&&!first)first=o
  }
  for(const c of kebabs)if(c.type&&distance(R.kebab)<150)car('k'+c.n,c.type,c.colour,kindNow(),{x:R.kebab.x+4.4,z:R.kebab.z+1.5,a:.9},false,false,dt)
  if(distance(yard)<150&&p.room==='city'){
    const b=firm.view||firm.front,k=b?stuffOf(b.season):'';if(b&&!b.rest)b.machines.forEach((m,i)=>{if(firm.view?R.busy(b,m):m.out)return;car('y'+i,m.type,b.colour,k,{...machineSpot(i),a:headingYard},false,false,dt)})
  }
  // What a walker cannot go through: the parked ones and the nearest that works.
  const key=[...cars].filter(([k,o])=>o.seen===G.elapsed&&k[0]!=='c').map(([k])=>k).join()+(first?Math.round(first.x*1.6)+','+Math.round(first.z*1.6):'')
  if(key!==solidAt){solidAt=key;const l=[];for(const [k,o] of cars)if(o.seen===G.elapsed&&(k[0]!=='c'||first&&o.g.position.x===first.x&&o.g.position.z===first.z))l.push(slab(o.g.position.x,o.g.position.z,1.9,4,o.g.position.y+2.4,o.g.rotation.y));setExtras('plough-cars',l)}
}
const headingYard=headingTo({x:0,z:0},{x:-Math.sin(yard.a),z:Math.cos(yard.a)})
// The plough on a machine that a player drives, one's own or another's.
function front(id,o,type,down_,color,run,dt,broad){
  let f=fronts.get(id);const k=broad?'lumi':kindNow(),is=type+k+color+!!broad;if(f?.is!==is){if(f)dispose(f.g);const t=type==='Tractor'?'traktor':'kastiauto';f={is,down:0,g:implement(outside,type,k,broad||rates.sahk.machines[t].wide,color||0xe2852a)};fronts.set(id,f)}
  f.seen=G.elapsed;f.g.position.copy(o.position);f.g.rotation.y=o.rotation.y;f.down+=((down_?1:0)-f.down)*Math.min(1,dt*6);f.g.userData.set(f.down,run?1:0)
}
onFrame(475.3,dt=>{
  const out=p.room!=='city'||w.game
  if(!out){
    machines(dt)
    if(own){const o=G.actors.get('me');if(o)front('me',o,p.ride,p.blade===2,p.color,true,dt,own.wide)}
    for(const q of w.others)if(q.blade&&(q.ride==='Tractor'||q.ride==='Hiiluks')){const o=G.actors.get(q.id);if(o&&distance(o.position)<200)front(q.id,o,q.ride,q.blade===2,q.color,q.blade===2,dt,lent.wide(q.id))}
  }else movers.length=0
  for(const [k,o] of cars)if(o.seen!==G.elapsed){dispose(o.g);cars.delete(k)}
  for(const [k,o] of fronts)if(o.seen!==G.elapsed){dispose(o.g);fronts.delete(k)}
  return cars.size||fronts.size||near.size?undefined:seldom
})
onSetup(()=>{net.onGround=receive;town.movers.push(()=>movers)}) // the traffic waits for them

// ---- The people: who wants a place cleared, who has come to say something, the staff in the yard and at the kebab stand.
const cast=new Map();let peopleAt=0,stand=null,trouble=null,wasBeside=''
const looksOf=id=>{const i=places.findIndex(s=>s.id===id),c=customers[id];return c.model?{model:1,skin:i%2,hair:[2,7,3,1][i%4],hairColor:i%6,gear:1,bag:3,jewel:1,fit:[9,[8,3,10,5][i%4],4,2,2,10]}:{model:0,skin:i%3,hair:i%3,hairColor:i%5,gear:1,bag:3,fit:[6,11,1,2,2,10]}}
const spotAt=s=>{const [x,z]=world(s,-3,-s.wide/2-3);return {x,z}},beyond=s=>{const [x,z]=world(s,s.len+3.6,-s.wide/2-2.6);return {x,z}}
function wanted(){
  const l=[],b=B,now=net.now(),c=b&&firm.view&&waiting(b,now)
  const q=nearest(45);if(q?.art?.ready)l.push({k:'k'+q.s.id,...spotAt(q.s),name:customers[q.s.id].who,profile:looksOf(q.s.id),how:'customer',p:q.s.id})
  if(b){
    if(c){const at=R.chancePlace(b),o=at&&(byId[at.id]?beyond(at):c.id==='kebab'?{x:at.x+1.7,z:at.z-1.9}:{x:R.inYard(4.5,4)[0],z:R.inYard(4.5,4)[1]}),s=b.people.find(o=>o.n===c.n)
      if(o&&distance(o)<80)l.push({k:'v'+c.id+(c.n||''),...o,name:firm.chanceName(b),profile:chanceLooks[c.id]||s&&staffOf(b,s).profile,colour:!chanceLooks[c.id]&&s?b.colour:null,how:'guest',id:c.id})}
    let i=0;for(const s of b.people){const at=R.whereIs(b,s,now);if(at?.at==='yard'&&distance(yard)<80&&c?.n!==s.n){const [x,z]=R.inYard(1.6+i++*1.5,-2.6);l.push({k:'s'+s.n,x,z,name:staffOf(b,s).name,profile:staffOf(b,s).profile,colour:b.colour,how:'idle',n:s.n})}}
  }
  return l
}
function people(){
  const l=wanted(),keys=new Set(l.map(q=>q.k))
  for(const [k,o] of cast)if(!keys.has(k)){dispose(o.o);cast.delete(k)}
  for(const q of l){
    const o=cast.get(q.k);if(o){if(!isDown(o.o))o.o.position.y=floor(q.x,q.z);continue}
    const f=pedestrian(scene,cast.size%4,q.profile,true);f.position.set(q.x,floor(q.x,q.z),q.z);f.rotation.y=headingTo(q,p);folk(f,{name:q.name,model:f,talk:false,role:true});if(q.colour!=null)vest(f,q.colour)
    cast.set(q.k,{...q,o:f});break // one a time
  }
  const c=B&&firm.view&&waiting(B,net.now()),at=c&&byId[c.p]&&(c.id==='mattis'||c.id==='peenar')&&distance(byId[c.p])<120?c.id+c.p:''
  if(at!==wasBeside){wasBeside=at;trouble?.drop();trouble=null;if(at){const s=byId[c.p],[x,z]=world(s,s.len+7,-s.wide/2-1);trouble=mess(c.id,x,z,-s.a)}setExtras('plough-mess',trouble?.solids||[])}
  const here=distance(R.kebab)<150&&town.current?.(R.kebab.x,R.kebab.z)?.built;if(!!stand!==!!here){stand?.drop();stand=here?kebabStand(R.kebab):null;setExtras('plough-kebab',stand?.solids||[])}
}
const goOn=[['Selge',()=>{}]]
function talk(c){
  releaseMouse();const how={who:c.o},b=live()
  if(c.how==='guest')return guest(b,c,how)
  if(c.how==='idle'){const s=b?.people.find(o=>o.n===c.n);if(!s)return;const o=staffOf(b,s),g=o.model?'w':'m';return ui.choose(c.name,(s.off===dayOf(net.now())?said.off:said.idle)[g],staffMenu(s,send,k=>()=>ui.choose(c.name,lines[k][g],goOn,how)),how)}
  const id=c.p,q=customers[id],d=b&&dealAt(b,id),j=b&&jobAt(b,id),k=kindNow(),s=byId[id]
  if(glad?.id===id&&G.elapsed<glad.till)return ui.choose(c.name,'„'+q.thanks+'“',goOn,how)
  if(d)return ui.choose(c.name,j?'„'+q.line+'“ '+sorts[s.kind].trap:'„Praegu on puhas. Tule, kui jälle vaja on.“',goOn,how)
  if(b&&!b.rest&&b.deals.length<rates.sahk.deals&&R.offers(b,dayNumber(dayOf(net.now()))).includes(id))return ui.choose(c.name,'„'+q.line+'“ '+sorts[s.kind].trap,[['Iga kord '+euro(payOf(b,id,k,1))+' või rohkem',()=>send('sign',{p:id,terms:'kord'})],['Iga päev '+euro(dayPay(b,id,k)),()=>send('sign',{p:id,terms:'paev'})],['Mõtlen veel',()=>{}]],how)
  ui.choose(c.name,b?'„Praegu on meil lükkaja olemas. Küsi mõne päeva pärast.“':'„'+q.line+' Kui sul oleks masin ja firma, oleks töö sinu.“',b?goOn:[['Kuidas firmat teha?',()=>firm.show()],['Selge',()=>{}]],how)
}
function guest(b,c,how){
  const k=b&&waiting(b,net.now());if(!k)return toast('Juba läks')
  const s=surprises[k.id];if(!s)return firm.show('people')
  ui.choose(c.name,s.line,s.near.map(([label,does,answer],i)=>[label+(does.till?' · +'+euro(does.till*100):''),()=>send('meet',{id:k.id,way:i},()=>{if(c.o.parent)ui.choose(c.name,answer,[['Nägemist!',()=>{}]],how)})]),how)
}
const onFoot=()=>p.room==='city'&&!w.game&&!down()&&!p.ride&&!p.seat&&!p.carry&&!G.boat&&!G.heli
onPrompt(78.35,()=>{
  if(!onFoot()||!cast.size&&distance(yard)>24)return false
  for(const c of cast.values())if(!isDown(c.o)&&distance(c.o.position)<2.4)return ask('E','Räägi · '+c.name,()=>talk(c))
  if(distance(yard)>24)return false
  const b=firm.view;if(b&&!b.rest)for(let i=0;i<b.machines.length;i++){const m=b.machines[i],o=machineSpot(i);if(!R.busy(b,m)&&Math.hypot(o.x-p.x,o.z-p.z)<3)return m.down>net.now()?ask('E','Masin on remondis',()=>firm.show('yard')):ask('E','Sõida välja · '+R.machines[m.type].name,()=>takeOut(m.i))}
  const [x,z]=R.inYard(2,-3.6);if(Math.hypot(x-p.x,z-p.z)<2.4)return ask('E',b?'Firma paberid':'Asuta lumefirma',()=>firm.show())
  return false
})

// ---- The yard: its sign is the owner's (firm-street.js), the ground a place like the others with nothing on it.
let apron=null,yardKey=''
const lot={id:'oue',kind:'oue',x:yard.x,z:yard.z,a:yard.a,len:yard.len,wide:yard.wide,things:[],zones:[],nu:yard.len/C+2*EDGE,nv:yard.wide/C+2*EDGE}
export const street=firmStreet({at:{x:yard.x,z:yard.z,a:-yard.a},F:firm,fascia,back:'#24313c',trim:'#e2852a',ink:'#f4f6f8',blank:'LUMEFIRMA',order:304.57,look(S,b){
  const k=kindNow();if(S.depotKey!==k){if(S.depot)dispose(S.depot);depot(S,k);S.depotKey=k;setExtras('plough-yard',depotSolids(yard))}
},tick(S){
  if(S&&!apron){apron=ground(lot);apron.show({cells:new Uint8Array(cells(lot))},'lumi')}
  if(apron&&(apron.waiting||!apron.ready))apron.step()
},drop(){apron?.drop();apron=null;setExtras('plough-yard',[])}})

onFrame(304.62,dt=>{
  if((scan+=dt)>.5){scan=0;look()}
  if(!near.size&&distance(yard)>90){if(cast.size||stand)people();return seldom}
  let one=false;for(const q of near.values()){catchUp(q);if(q.art&&(!q.art.ready||q.art.waiting)&&(!one||q.rec)){q.art.step();one=true}} // one at a time, and the one that is worked on
  if(performance.now()>peopleAt){peopleAt=performance.now()+600;people()}
  for(const c of cast.values()){
    const {o}=c,d=distance(o.position);if(d>60||isDown(o)||!stepNpc(o,G.elapsed))continue
    o.userData.eyes?.blink(G.elapsed);swing(o,d<9?headingTo(o.position,p):c.home??=o.rotation.y,.1);const j=o.userData.joints
    if(c.id==='kebab'){const s=.12*Math.sin(G.elapsed*2.4);j.arms[1].rotation.set(1+s,0,.35);j.forearms[1].rotation.set(1.5+s,0,0)}
    else if(c.how!=='idle')for(let i=0;i<2;i++){j.arms[i].rotation.set(.3,0,i?-.36:.42);j.forearms[i].rotation.set(1.12,0,0)}
  }
})
testApi({ploughing:{near,crews,cars,cast,receive,takeOut,bringIn,lower,hand,status,nearest,get own(){return own},get state(){return state},get line(){return line},get movers(){return movers.length},prompt:()=>G.action?.label,talk:k=>talk(cast.get(k)),street,look,people,spotAt,mayFound,skillWord,guide}})
