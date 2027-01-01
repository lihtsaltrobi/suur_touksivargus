// B2108: the players' waste firms in the city: the bins at every customer's wall in the firm's colour, the staff's lorries on their rounds,
// the yard by Silde street with its heaps and lorries, and the people one meets. The server says whose is what ({jaat:{…}},
// server/msg/waste-firm.mjs); where a lorry is follows from the clock, so nothing is sent for its driving. The traffic goes round a lorry
// that stands and behind one that drives, and the lorry waits for whoever is in its way and then makes up for it. At most LORRIES of them
// are drawn and nothing runs while none of it is near. A round a player drives is waste.js.
import * as R from './waste-firm-rules.js'
import {yard,places,byId,binAt,bayAt,gate,inYard,toYard,way,tip,GAP} from './waste-firm-places.js'
import {customers,prices,rival,said,surprises,chanceLooks} from './waste-firm-lines.js'
import {at as tipAt} from './waste-rules.js'
import * as L from './waste-lorry-rules.js'
import {row,bin as binModel} from './waste-art.js'
import {lot,heaps,lorry as lorryModel,fascia,lotSolids,heapSolids,door,board,endAt,endSign,endSolids} from './waste-firm-art.js'
import {liveryKey,paintOf} from './waste-livery.js'
import {runs,mine as driving,send as job} from './waste-bins.js'
import {firmHooks} from './waste.js'
import {firm,live,send,guide,chosen,driveOut} from './waste-firm.js'
import {firmStreet} from './firm-street.js'
import {said as lines} from './business-lines.js'
import {who as staffOf,personOf} from './business-staff.js'
import {waiting} from './business-parts.js'
import {say as euro,dayOf} from './business-rules.js'
import {staffMenu,vest} from './business-people.js'
import {pedestrian,dispose} from './art.js'
import {folk,isDown} from './folk.js'
import {stepNpc} from './npc-motion.js'
import {headingTo} from './facing.js'
import {leash} from './vehicle-trip.js'
import {swing} from './venue-people.js'
import {clearings,grounds} from './clearings.js'
import {setExtras,slab,toWorld} from './props-rules.js'
import {releaseMouse} from './input.js'
import {toast,mapMarks} from './hud.js'
import * as sound from './sound.js'
import {G,w,p,ui,net,town,scene,outside,down,onSetup,onFrame,onPrompt,ask,testApi,distance,floor,seldom} from './game.js'

const {R:rates,dayNumber,dueOn,dealAt,offers,agrees,payOf,priceKeys,roundOf,whereRound}=R,LORRIES=3,SEE=95,FAR=175
for(const u of [-10,0,10])for(const v of [-12,-4,4,12]){const q=inYard(u,v);clearings.push([q.x,q.z,7.8])}
clearings.push([gate.x,gate.z,6])
grounds.push((x,z)=>{if(Math.abs(x-yard.x)>24||Math.abs(z-yard.z)>24)return false;const [u,v]=toYard(x,z);return Math.abs(u)<=yard.wide/2+1&&Math.abs(v)<=yard.len/2+1})
mapMarks.push({x:yard.x,z:yard.z,color:0x6fdc5c,icon:'P',label:yard.name+' · oma äri'})
const spot=(p,u,v)=>toWorld(p.x,p.z,p.a,u,v),day=()=>dayNumber(dayOf(net.now()))

// ---- Whose is what: the player's own firm as its page has it, before the others'.
let others=[],me=0,B=null,list=[],holder=new Map(),scan=9
function receive(m){others=Array.isArray(m.firms)?m.firms:[];me=m.me||0;scan=9}
function gather(){
  B=firm.view&&!firm.view.rest?live():null;list=others.filter(f=>f.k!==me)
  if(B)list.unshift({k:me,own:true,name:B.name,colour:B.colour,sign:B.sign,seed:B.seed,open:B.open,ids:B.deals.map(d=>d.p),full:dueOn(B,day()),bids:B.deals.filter(d=>d.bid).map(d=>d.p),
    rounds:B.rounds.filter(r=>r.who>=0).map(r=>({i:r.i,m:r.m,type:'',n:r.who,ids:r.ids,at:r.at,ts:r.ts,bay:B.lorries.findIndex(l=>l.i===r.m)}))})
  holder=new Map();for(const f of list)for(const id of f.ids)if(!holder.has(id))holder.set(id,f)
}
firmHooks.open=k=>k===me||!!others.find(f=>f.k===k)?.open

// ---- The bins at the walls. One that is on a round of a player stands there as that round has it (waste-bins.js).
const rows=new Map(),taken=id=>{for(const r of runs.values())if(r.v.own?.ids.includes(id))return true;return false}
let binsKey=''
function bins(on){
  let made=false;const solid=[],keys=[]
  for(const s of places){
    const f=holder.get(s.id),o=rows.get(s.id),lifted=[...trucks.values()].some(c=>c.place===s.id&&c.f.k===f?.k),t=on&&f&&distance(s)<SEE&&town.current?.(s.x,s.z),n=s.bins-(lifted?1:0)
    const want=t?.built&&!taken(s.id)?liveryKey(f)+n+(f.full.includes(s.id)?'t':''):''
    if(o&&(!want||want!==o.key&&!made||o.tile!==t)){dispose(o.g);rows.delete(s.id)}
    if(want&&!rows.has(s.id)&&!made){
      made=true;const base=floor(s.x,s.z),spots=Array.from({length:n},(_,j)=>{const b=binAt(s,j);return [-s.side*(GAP+j*GAP),+(floor(b.x,b.z)-base+.01).toFixed(2),0]}),g=row(outside,f,paintOf(f),spots,f.full.includes(s.id),s.id+n+'-')
      g.position.set(s.x,base,s.z);g.rotation.y=s.a+Math.PI;g.name='Prügifirma kastid';rows.set(s.id,{g,key:want,tile:t,n})
    }
    const q=rows.get(s.id);if(q){keys.push(s.id+q.n);for(let j=0;j<q.n;j++){const b=binAt(s,j),m=toWorld(b.x,b.z,b.a,0,.25);solid.push(slab(m.x,m.z,.6,.7,floor(b.x,b.z)+1.12,b.a))}}
  }
  const key=keys.join();if(key!==binsKey){binsKey=key;setExtras('waste-firm-bins',solid)}
}

// ---- The staff's lorries, by the clock. The way of a leg: over the streets, from where the lorry stood to where it stands next.
const legs=new Map(),trucks=new Map(),movers=[],tipSpot=tipAt(tip,4.4,3.4),tipDoor=tipAt(tip,4.4,15),LANE=1.6
const standOf=(id,bay)=>id==='yard'?bayAt(bay):id==='tip'?tipSpot:byId[id].lorry
function leg(from,to,bay){
  const key=[from,to,from==='yard'||to==='yard'?bay:''].join('>');let l=legs.get(key);if(l)return l
  const a=standOf(from,bay),b=standOf(to,bay),pts=[[a.x,a.z],...from==='yard'?[[gate.x,gate.z]]:from==='tip'?[[tipDoor.x,tipDoor.z]]:[],...way(from,to).line,...to==='yard'?[[gate.x,gate.z]]:to==='tip'?[[tipDoor.x,tipDoor.z]]:[],[b.x,b.z]].filter((q,i,l)=>!i||Math.hypot(q[0]-l[i-1][0],q[1]-l[i-1][1])>.8),at=[0]
  for(let i=1;i<pts.length;i++)at.push(at[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))
  if(legs.size>80)legs.clear();legs.set(key,l={pts,at,long:at.at(-1),a:a.a});return l
}
const headingOn=(l,i)=>Math.atan2(l.pts[i-1][0]-l.pts[i][0],l.pts[i-1][1]-l.pts[i][1])
// Gathers speed and slows over a tenth of the way. {x, z, a, right: how far to the lane, back}.
function along(l,f){
  const r=.1,s=(f<r?f*f/(2*r):f>1-r?1-r-(1-f)*(1-f)/(2*r):f-r/2)/(1-r),m=Math.max(0,Math.min(1,s))*l.long;let i=1;while(i<l.pts.length-1&&l.at[i]<m)i++
  const k=(m-l.at[i-1])/(l.at[i]-l.at[i-1]||1),[x0,z0]=l.pts[i-1],[x1,z1]=l.pts[i],h=headingOn(l,i),back=i===1&&Math.cos(h-l.a)<-.4 // out of a place backwards
  return {x:x0+(x1-x0)*k,z:z0+(z1-z0)*k,a:back?h+Math.PI:h,right:LANE*Math.min(1,m/14,(l.long-m)/14),back}
}
function whereOf(c,t){
  const o=whereRound(c.r,t);if(!o)return null
  if(o.at){const q=standOf(o.at,c.bay);return {x:q.x,z:q.z,a:q.a,right:0,still:true,place:o.at}}
  return along(leg(o.from,o.to,c.bay),o.f)
}
// Somebody in front of it: on foot, or a car that stands and goes the same way (a queue at the lights).
function blocked(c){
  const d=c.back?-1:1,fx=-Math.sin(c.a)*d,fz=-Math.cos(c.a)*d,before=(x,z,far,side)=>{const dx=x-c.x,dz=z-c.z,on=dx*fx+dz*fz;return on>0&&on<far&&Math.abs(dx*fz-dz*fx)<side}
  if(p.room==='city'&&before(p.x,p.z,p.ride?10.5:8,p.ride?2.4:1.7))return true
  for(const q of w.others)if(q.room==='city'&&before(q.x,q.z,q.ride?10.5:8,q.ride?2.4:1.7))return true
  for(const {actor,off,stolen} of town.about.cars){if(off||stolen||Math.abs(actor.position.x-c.x)>13||Math.abs(actor.position.z-c.z)>13)continue;if(Math.cos(actor.rotation.y-c.a)>.6&&before(actor.position.x,actor.position.z,9.4,1.5))return true}
  for(const o of trucks.values())if(o!==c&&o.k<c.k&&before(o.x,o.z,11,2))return true
  return false
}
function staff(on){
  const t=net.now(),near=[]
  if(on)for(const f of list)for(const r of f.rounds){
    const k=f.k+':'+r.i,c=trucks.get(k)||{k,lag:0},o=whereOf({...c,r,bay:Math.max(0,r.bay??(r.m-1)%4)},t-c.lag);if(!o)continue
    const d=distance(o);if(d<(c.g?FAR+20:FAR))near.push({c,f,r,d,o})
  }
  near.sort((a,b)=>a.d-b.d);const keep=new Set()
  for(const {c,f,r,o} of near.slice(0,LORRIES)){
    c.f=f;c.r=r;c.bay=Math.max(0,r.bay??(r.m-1)%4);keep.add(c.k);const is=liveryKey(f)
    if(c.is!==is){if(c.g)dispose(c.g);c.is=is;const m=lorryModel(outside,f);c.g=m.g;c.set=m.set;c.g.name='Prügifirma auto';c.bin=binModel(c.g,paintOf(f),f);c.bin.g.rotation.y=Math.PI;c.bin.g.visible=false;c.a=o.a;c.x=o.x;c.z=o.z}
    trucks.set(c.k,c)
  }
  for(const [k,c] of trucks)if(!keep.has(k)){if(c.g)dispose(c.g);trucks.delete(k)}
}
let solidAt=''
function drive(dt){
  movers.length=0;let first=null
  for(const c of trucks.values()){
    // Held up it falls behind the clock, for a minute at most; with the way free it catches up.
    if(!c.place){if((c.asks=(c.asks||0)-dt)<=0){c.asks=.2;c.stop=c.lag<60e3&&blocked(c)}}else c.stop=false
    if(c.stop)c.lag+=dt*1000;else c.lag=Math.max(0,c.lag-dt*250)
    const o=whereOf(c,net.now()-c.lag);if(!o)continue
    c.place=o.still?o.place:'';c.back=!!o.back;c.a+=Math.atan2(Math.sin(o.a-c.a),Math.cos(o.a-c.a))*Math.min(1,dt*2.2) // the way of its lane, for the side it keeps to
    const h=o.back?c.a+Math.PI:c.a,u=o.x+Math.cos(h)*o.right,w_=o.z-Math.sin(h)*o.right
    // B2388: it drives after that place by its wheels (vehicle-trip.js leash).
    const b=(c.on??=leash('BinLorry')).go(u,w_,o.a,!!o.back,dt),x=b[0],z=b[1];c.v=Math.abs(b[4]);c.a=b[2];c.x=x;c.z=z
    const y=floor(x,z);c.g.position.set(x,y,z);c.g.rotation.y=c.a;tilt(c,dt)
    // At a customer the lift goes up and down with a bin on it, and the press works after it.
    const work=c.place&&byId[c.place],s=(net.now()+c.r.i*3100)%15000,up=!work?0:s<2600?s/2600:s<3600?1:Math.max(0,1-(s-3600)/1900),pr=work?L.press(s-2600):0
    c.set(up,pr,(work||c.back)&&G.elapsed%.9<.62?1:0)
    const on=!!work&&s<9000;c.bin.g.visible=on;if(on){const [u,b,t]=L.carry(up);c.bin.g.position.set(0,u+.02,L.dock.back-b);c.bin.set(-t,0,up>.5?(up-.5)*3:0)}
    if(work&&pr>.9&&c.told!==Math.floor((net.now()+c.r.i*3100)/15000)){c.told=Math.floor((net.now()+c.r.i*3100)/15000);if(distance(c)<45){sound.thud(1.8);sound.clang(distance(c)+12)}}
    movers.push(c.place?{x,y,z,a:c.a,ride:true,hard:true,half:4.4}:{x,y,z,a:c.a,v:c.v,ride:true,flow:true,hard:true,half:4.4})
    if(distance(c)<16&&(!first||distance(c)<distance(first)))first=c
  }
  const key=first?first.k+Math.round(first.x*1.6)+','+Math.round(first.z*1.6):'';if(key!==solidAt){solidAt=key;setExtras('waste-firm-lorry',first?[slab(first.x,first.z,2.5,8.7,first.g.position.y+3.2,first.g.rotation.y)]:[])}
}
// The lorry lies along the street under it: the ground at its nose and its tail, looked at a few times a second.
function tilt(c,dt){
  if((c.feels=(c.feels||0)-dt)<=0){c.feels=.15;const a=toWorld(c.x,c.z,c.a,0,-3),b=toWorld(c.x,c.z,c.a,0,3);c.lean=Math.atan2(floor(a.x,a.z)-floor(b.x,b.z),6)}
  c.g.rotation.order='YXZ';c.g.rotation.x+=((c.lean||0)-c.g.rotation.x)*Math.min(1,dt*6)
}

// ---- The people: the customer beside the bins, Kolm Kotti's boss where he has bid less, whoever has come to say something, the staff.
const cast=new Map();let peopleAt=0
const looksOf=id=>{const i=places.findIndex(s=>s.id===id),c=customers[id];return c.model?{model:1,skin:i%3,hair:[2,7,3,5][i%4],hairColor:i%6,gear:i%5===4?4:0,bag:3,jewel:1,fit:[8,[7,3,6,5][i%4],3,1,3,2]}:{model:0,skin:i%3,hair:i%5,hairColor:(i+2)%6,gear:0,bag:3,fit:[[10,5,0,3][i%4],[1,3,5,7][i%4],1,1,2,2]}}
const beside=s=>spot(s,-s.side*1.9,1.3),kolkAt=s=>spot(s,s.side*(GAP*(s.bins+1)+1.1),1.5)
function wanted(){
  const l=[],b=B,t=net.now(),c=b&&waiting(b,t)
  if(b){
    let s=null,d=45;for(const q of places){const m=distance(q);if(m<d){d=m;s=q}}
    if(s&&(dealAt(b,s.id)||offers(b,day()).includes(s.id))){
      l.push({k:'k'+s.id,...beside(s),name:customers[s.id].who,profile:looksOf(s.id),how:'customer',p:s.id})
      if(dealAt(b,s.id)?.bid)l.push({k:'ülo'+s.id,...kolkAt(s),name:'Ülo Kolk',profile:chanceLooks.kolk,how:'rival',p:s.id})
    }
    if(c){const at=R.chancePlace(b),o=at&&(byId[c.p]&&at!==yard?spot(at,-at.side*3.4,2.2):inYard(3.2,9.6)),q=b.people.find(o=>o.n===c.n),known=chanceLooks[c.id];if(o&&distance(o)<80)l.push({k:'v'+c.id+(c.n||''),x:o.x,z:o.z,name:firm.chanceName(b),profile:known||q&&staffOf(b,q).profile,colour:!known&&q?b.colour:null,how:'guest',id:c.id})}
    let i=0;if(distance(yard)<80)for(const q of b.people)if(R.whereIs(b,q,t)?.at==='yard'&&c?.n!==q.n){const o=inYard(-.9+i++*1.3,-8.8),f=staffOf(b,q);l.push({k:'s'+q.n,x:o.x,z:o.z,name:f.name,profile:f.profile,colour:b.colour,how:'idle',n:q.n})}
  }
  for(const c of trucks.values())if(c.place&&byId[c.place]&&distance(c)<60){const o=toWorld(c.x,c.z,c.a,1.6,L.tail+.9),f=personOf(c.f.seed,c.r.n);l.push({k:'t'+c.k+c.place,x:o.x,z:o.z,name:f.name,profile:f.profile,colour:c.f.colour,how:'work',n:c.r.n,own:c.f.own,truck:c})}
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
}
const goOn=[['Selge',()=>{}]],later=['Mõtlen veel',()=>{}],quote=t=>'„'+t+'“'
const cups=b=>[['Meie käime õigel päeval · kohv '+euro(rates.bid.talk),q=>send('talk',{p:q})],['Teen odavamaks · '+(d=>euro(payOf(d.p,'odav')))(b),q=>send('match',{p:q})]]
function talk(c){
  releaseMouse();const how={who:c.o},b=live()
  if(c.how==='guest')return guest(b,c,how)
  if(c.how==='rival')return ui.choose(c.name,quote(rival.line),[[rival.talk,()=>{const q=cast.get('k'+c.p);if(q)talk(q)}],['Näeme veel',()=>{}]],how)
  if(c.how==='idle'||c.how==='work'){
    const s=c.own!==false&&b?.people.find(o=>o.n===c.n),g=c.profile.model?'w':'m';if(!s||c.how==='work'&&!c.own)return ui.choose(c.name,quote(said.work[g]),[['Jõudu tööle!',()=>{}]],how)
    return ui.choose(c.name,quote((s.off===dayOf(net.now())?said.off:said[c.how])[g]),staffMenu(s,send,k=>()=>ui.choose(c.name,lines[k][g],goOn,how)),how)
  }
  const id=c.p,q=customers[id],d=b&&dealAt(b,id),n=day();if(!b)return
  if(d?.bid)return ui.choose(c.name,'„Kolm Kotti küsib vähem. Mees on viisakas ja seisab juba siin. Mida mina peaksin tegema?“',[...cups(d).map(([t,fn])=>[t,()=>fn(id)]),later],how)
  const to=d&&priceKeys[priceKeys.indexOf(d.price)+1],may=to&&d.done>=rates.raise&&d.late<1&&agrees(b,id,to,n)
  if(d)return ui.choose(c.name,quote(d.due<=n?q.line:q.thanks),[...may?[['Küsin rohkem · '+euro(payOf(id,to)),()=>send('raise',{p:id})]]:[],['Käime, kui täis saab',()=>{}]],how)
  const can=priceKeys.filter(k=>agrees(b,id,k,n)).reverse()
  if(!can.length||b.deals.length>=rates.deals||!offers(b,n).includes(id))return ui.choose(c.name,'„Praegu käib siin Kolm Kotti. Nad on odavad ja haisevad ainult natuke.“',goOn,how)
  ui.choose(c.name,quote(q.line),[...can.map(k=>[prices[k].name+' hind · '+euro(payOf(id,k)),()=>send('sign',{p:id,price:k})]),later],how)
}
function guest(b,c,how){
  const k=b&&waiting(b,net.now());if(!k)return toast('Juba läks')
  const s=surprises[k.id];if(!s)return firm.show('people')
  ui.choose(c.name,quote(s.line),s.near.map(([label,does,answer],i)=>[label+(does.till?' · +'+euro(does.till*100):does.kind==='coffee'?' · '+euro(rates.coffee):''),()=>send('meet',{id:k.id,way:i},()=>{if(c.o.parent)ui.choose(c.name,quote(answer),[['Nägemist!',()=>{}]],how)})]),how)
}

// ---- What E does in the yard.
const onFoot=()=>p.room==='city'&&!w.game&&!down()&&!p.ride&&!p.seat&&!p.carry&&!G.boat&&!G.heli
const helps=()=>others.filter(f=>f.k!==me&&f.open&&f.full.length)
function papers(){
  releaseMouse();const l=helps().slice(0,3);if(!l.length)return ui.choose('Ring sõbrale',me&&B?'Praegu ei otsi keegi sõitjat. Oma ringi saad jagada äpis Äri, lehel Ring.':'Praegu ei otsi keegi sõitjat. Tule hiljem uuesti.',goOn,{here:true})
  ui.choose('Ring sõbrale','Sõidad teise firma ringi nende autoga. Osa saad siis, kui koorem on jaamas maas.',[...l.map(f=>[f.name+' · '+(f.full.length===1?'1 klient':f.full.length+' klienti'),()=>job({own:f.k})]),['Mitte täna',()=>{}]],{here:true})
}
// A customer is spoken to when their bins are back at the wall, not in the middle of them.
const midway=c=>{const r=driving(),k=r?r.q.stops.findIndex(s=>s.id===c.p):-1;return k>=0&&r.v.bins.some((b,i)=>r.q.bins[i].stop===k&&!(b[8]&&b[10]))}
onPrompt(78.36,()=>{
  if(G.pushing||!onFoot()||!cast.size&&distance(yard)>26)return false
  for(const c of cast.values())if(!isDown(c.o)&&distance(c.o.position)<2.4&&!midway(c))return ask('E','Räägi · '+c.name,()=>talk(c))
  if(distance(yard)>26)return false
  const [u,v]=toYard(p.x,p.z)
  if(Math.hypot(u-door.u,v-door.v)<2.4)return ask('E',firm.view?'Firma paberid':'Asuta prügifirma',()=>firm.show())
  if(Math.hypot(u-board.u,v-board.v)<2.3)return ask('E','Vaata, kes otsib sõitjat',papers)
  if(!B||driving())return false
  for(const o of stood)if(o.own&&Math.abs(u-o.u)<2.7&&Math.abs(v-o.v)<5.6){
    const l=R.lorryAt(B,o.i);if(!l)continue
    if(l.down>net.now())return ask('E','Auto on remondis',()=>firm.show('yard'))
    const q=chosen(B,l);return q.ids.length?ask('E','Mine ringile · '+(q.ids.length===1?'1 klient':q.ids.length+' klienti'),()=>driveOut(o.i)):ask('E',B.deals.length?'Kõik kastid on tühjad':'Vali esimene klient',()=>firm.show(B.deals.length?'round':'deals'))
  }
  return false
})

// ---- The yard. Whose lorries stand there: those of the firm whose name is over the door.
const stood=[],parked=new Map();let lotKey='',heapKey=''
const low=(S)=>(u,v)=>{const q=inYard(u,v);return town.height(q.x,q.z)-S.y}
function standing(S,b){
  const l=b&&!b.rest?b.lorries:[],own=!!firm.view,rides=net.rooms.city?.values||{};stood.length=0;const used=new Set()
  for(let i=0;i<l.length;i++){
    const q=l[i],at=bayAt(i);if(own?roundOf(b,q.i):q.out)continue
    if(Object.entries(rides).some(([k,v])=>k.startsWith('ride:')&&v&&Math.hypot(v.x-at.x,v.z-at.z)<3.4))continue
    const key=i+liveryKey(b);used.add(key);if(!parked.has(key)){const m=lorryModel(outside,b);m.g.position.set(at.x,floor(at.x,at.z),at.z);m.g.rotation.y=at.a;m.g.name='Prügifirma auto';parked.set(key,m)}
    const [u,v]=toYard(at.x,at.z);stood.push({i:q.i,own,u,v,at})
  }
  for(const [k,m] of parked)if(!used.has(k)){dispose(m.g);parked.delete(k)}
}
// The lamp in the crown shines with the street's at night (night.js), as those of waste-story-street.js do.
let lamp=null
function lampAt(S,q){
  if(lamp){const i=lamp.tile.lamps?.indexOf(lamp.at)??-1;if(i>=0)lamp.tile.lamps.splice(i,1);lamp=null}
  const o=q?.lamp&&inYard(q.u,q.v),tile=o&&town.current?.(o.x,o.z);if(!tile)return
  lamp={tile,at:[o.x,town.height(o.x,o.z)+q.lamp,o.z]};(tile.lamps??=[]).push(lamp.at)
}
export const street=firmStreet({at:{x:yard.x,z:yard.z,a:yard.a},F:firm,fascia,back:'#24313c',trim:'#6fdc5c',ink:'#f4f6f8',blank:'VABA ÕU',order:304.58,look(S,b){
  const kit=b?.kit||[],y=low(S),k=kit.join()+S.y,levels=!b?[0,0,0]:Array.isArray(b.store)?b.store:R.stuffKeys.map(q=>Math.ceil(b.store[q]/R.heapOf(b)*4-.02)),h=levels.join()+S.y
  if(lotKey!==k||!S.lot){lotKey=k;if(S.lot)dispose(S.lot);S.lot=lot(S.g,kit,y)}
  if(heapKey!==h||!S.heaps){heapKey=h;if(S.heaps)dispose(S.heaps);S.heaps=heaps(S.g,levels,y)}
  const e=b?.lopp||'' // B2111: what the end of its story left there
  if(S.end!==e+S.y){S.end=e+S.y;if(S.sign)dispose(S.sign);S.sign=e?endSign(S.g,e,y):null;lampAt(S,endAt[e])}
  standing(S,b);const s=e+k+h+stood.map(o=>o.u.toFixed(0)).join()
  if(s!==S.solid){S.solid=s;setExtras('waste-firm-yard',[...lotSolids(kit,(x,z)=>town.height(x,z)),...heapSolids(levels,(x,z)=>town.height(x,z)),...endSolids(e,(x,z)=>town.height(x,z)),...stood.map(o=>slab(o.at.x,o.at.z,2.5,8.7,floor(o.at.x,o.at.z)+3.2,o.at.a))])}
},tick(){},drop(S){lampAt(S,null);stood.length=0;for(const m of parked.values())dispose(m.g);parked.clear();setExtras('waste-firm-yard',[])}})

onSetup(()=>{net.onWasteFirms=receive;town.movers.push(()=>movers)}) // the traffic waits for them or goes round
onFrame(304.63,dt=>{
  const on=p.room==='city'&&!w.game
  if((scan+=dt)>.5){scan=0;gather();staff(on);bins(on)}
  if(trucks.size)drive(dt);else if(movers.length||solidAt){movers.length=0;solidAt='';setExtras('waste-firm-lorry',[])}
  if(performance.now()>peopleAt){peopleAt=performance.now()+600;if(on||cast.size)people()}
  if(!trucks.size&&!cast.size)return seldom
  for(const c of cast.values()){
    const {o}=c,d=distance(o.position);if(d>60||isDown(o)||!stepNpc(o,G.elapsed))continue
    const j=o.userData.joints,t=c.truck,s=t?(net.now()+t.r.i*3100)%15000:0,busy_=t&&s>9000
    o.userData.eyes?.blink(G.elapsed);swing(o,d<6||!t?d<9?headingTo(o.position,p):c.home??=o.rotation.y:headingTo(o.position,busy_?toWorld(t.x,t.z,t.a,0,L.tail+3):toWorld(t.x,t.z,t.a,0,L.tail)),.1)
    for(let i=0;i<2;i++)if(c.how==='work'){j.arms[i].rotation.set(i?1.25:.25,0,i?-.1:.12);j.forearms[i].rotation.set(i?.35:.4,0,0)}
    else if(c.how!=='idle'){j.arms[i].rotation.set(.3,0,i?-.36:.42);j.forearms[i].rotation.set(1.12,0,0)}
  }
})
testApi({wasteStreet:{rows,trucks,cast,stood,parked,receive,gather,talk:k=>talk(cast.get(k)),papers,street,leg,along,whereOf,beside,kolkAt,get list(){return list},get me(){return me},get movers(){return movers.map(q=>({...q}))},prompt:()=>G.action?.label,guide}})
