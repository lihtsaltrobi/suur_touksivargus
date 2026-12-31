// B2113: the long-haul drivers (public/haul-rules.js): what each has under way, one row a driver in the graffiti database, so a closed page
// or an update in the middle loses nobody's haul: the lorry and the trailer stand where they were left. The page drives; here it is
// checked from the driver's own snapshots whether the lorry really stood under the trailer, how far it rolled, whether it jumped, and
// how the trailer came to the dock. Only this pays. The way there and back between a page and this is server/msg/haul.mjs.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as H from '../public/haul-rules.js'
import * as C from '../public/haul-career-rules.js' // B2115
import * as Life from './haul-life.mjs' // B2116
import {column} from '../public/haul-life-rules.js'
import {dayOf} from '../public/firm-rules.js'
import {places,byId,roads,spotOf,onIsland,harbour} from '../public/haul-places.js'
import {lines,landing} from '../public/ferry-rules.js'

export const rideOf=k=>'haul-'+k
export const ofRide=id=>+/^haul-(\d{1,9})$/.exec(id||'')?.[1]||0
const ids=places.map(q=>q.id),home=places[0].id,DAY=864e5
const STAY=3*60e3 // how long a lorry and trailer stand in everybody's way without their driver
const r2=n=>Math.round(n*100)/100,pose=o=>({x:r2(o.x),z:r2(o.z),a:Math.round(H.wrap(o.a)*1000)/1000})
const near=(p,x,z,r)=>p.room==='city'&&!p.ride&&!p.seat&&Math.hypot(p.x-x,p.z-z)<=r

// The ferry's own skip (public/ferry.js K) puts lorry and trailer down on the quay of the other side, from anywhere on the way there.
const quays=[0,1].map(end=>landing(lines[0],end)),wide=Math.hypot(quays[0].x-quays[1].x,quays[0].z-quays[1].z)+1500
const off=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),ferried=(was,p)=>quays.some(q=>off(p,q)<150)&&off(was,quays[0])+off(was,quays[1])<wide
export function haulKeeper(path=':memory:',{test=false,dice=Math.random}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'haul',['CREATE TABLE IF NOT EXISTS haul_driver(k INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL UNIQUE, data TEXT NOT NULL)'])
  const put=db.prepare('UPDATE haul_driver SET data=? WHERE k=?'),add=db.prepare('INSERT INTO haul_driver(who,data) VALUES (?,?)')
  const all=new Map(),byK=new Map(),dirty=new Set(),cols=Life.columns(all);let saved=0
  const word=v=>typeof v==='string'?v:'',whole=v=>Number.isFinite(v)?Math.max(0,v):0
  // B2115: what a driver has of the career; the hauls from before it count.
  const career=o=>({...C.fresh(),exp:Number.isFinite(o.exp)?o.exp:C.before(o.n,o.km),days:whole(o.days),day:word(o.day),towns:Array.isArray(o.towns)?o.towns.filter(id=>byId[id]):[],whole:whole(o.whole),row:whole(o.row),best:whole(o.best),
    own:o.own&&Object.hasOwn(C.trucks,o.own.type)?o.own:null,use:o.use==='own'?'own':'firm',lost:Number.isFinite(o.lost)?o.lost:null,...Life.kept(o)})
  const keep=(k,who,o)=>{const d={k,who,...career(o),n:o.n|0,clean:o.clean|0,km:+o.km||0,at:byId[o.at]?o.at:home,job:o.job||null,lorry:o.lorry||null,last:o.last||null,pid:0,live:null};all.set(who,d);byK.set(k,d);return d}
  for(const r of db.prepare('SELECT k,who,data FROM haul_driver').all())try{const o=JSON.parse(r.data);if(o.job&&(!byId[o.job.from]||!byId[o.job.to]||!H.loads[o.job.load]))o.job=null;keep(r.k,r.who,o)}catch{}
  function save(now){saved=now;for(const d of dirty)put.run(JSON.stringify({n:d.n,clean:d.clean,km:Math.round(d.km*10)/10,at:d.at,job:d.job,lorry:d.lorry,last:d.last,exp:d.exp,days:d.days,day:d.day,towns:d.towns,whole:d.whole,row:d.row,best:d.best,own:d.own,use:d.use,lost:d.lost,...Life.saved(d)}),d.k);dirty.clear()}
  const of=who=>{let d=all.get(who);if(!d){const o={};d=keep(Number(add.run(who,'{}').lastInsertRowid),who,o)}return d}
  const list=(d,now)=>H.offers(d.at,ids,roads,d.n,Math.floor(now/DAY),load=>C.isOpen(load,d.exp)).map(o=>{const {m,ferry}=roads(d.at,o.to);return {...o,m,ferry:!!ferry,pay:Math.round(H.base(o.load,m)*C.earns(d)),min:H.minutesFor(o.load,ferry)}})
  const state=j=>Math.max(0,Math.round(100-j.harm))
  const limit=j=>H.minutesFor(j.load,j.ferry,j.rolled)*60
  // The trailer as it is now: behind its driver's lorry by the snapshot, else where it stands.
  const trailerOf=(j,p)=>j.on&&p?{...H.straight(p),a:H.wrap(p.a+(p.rig?.[0]||0))}:j.tr
  const end=(d,how,pay=0,more={})=>{
    const j=d.job;d.job=null;Life.over(d,j);cols.tidy()
    // B2115: a lorry of one's own has drunk and worn on the way: by the whole way when it came there, else by what was driven.
    if(j.own&&d.own)C.drove(d.own,how==='done'?Math.max(j.m,Math.min(j.rolled,j.m*1.25)):j.rolled,{fell:j.fell,harm:j.harm})
    dirty.add(d);return {over:{how,pay,load:j.load,from:j.from,to:j.to,state:state(j),...more}}}
  // B2116: a bay of this yard nobody's trailer waits at; one whose trailer is delivered is cleared first of all. -1: all are taken.
  function freeBay(from,order,d){
    const held=new Set();for(const q of all.values())if(q!==d&&q.job&&q.job.from===from&&!q.job.on&&(q.live||q.seen))held.add(q.job.out)
    const l=order.filter(b=>!held.has(b)),busy=b=>[...all.values()].some(q=>q!==d&&!q.job&&q.seen&&q.last?.at===from&&q.last.bay===b)
    const b=l.find(b=>!busy(b))??l[0]??-1;clearBay(from,b,d);return b
  }
  function clearBay(at,b,d){for(const q of all.values())if(q!==d&&!q.job&&q.last?.at===at&&q.last.bay===b){q.last=null;dirty.add(q)}}
  const me={
    has:who=>all.has(who),
    row:who=>all.get(who)?.k||0,ownerOf:k=>byK.get(k)?.who||'',of,
    skill:who=>({exp:all.get(who)?.exp||0}), // B2115: what comes before a haulage firm of one's own
    view(who,now){
      const d=of(who),j=d.job
      return {k:d.k,n:d.n,clean:d.clean,km:Math.round(d.km),at:d.at,exp:d.exp,towns:d.towns,whole:d.whole,row:d.row,best:d.best,own:d.own,use:d.use,lost:d.lost,here:this.home(d),...Life.seen(d,j),...j?{job:{own:!!j.own,col:j.col||0,fast:Math.round(j.fast||0),tunnel:!!j.tunnel,load:j.load,from:j.from,to:j.to,out:j.out,bay:j.bay,step:j.step,first:!!j.first,m:j.m,ferry:!!j.ferry,state:state(j),used:Math.round(j.used),limit:limit(j),rolled:Math.round(j.rolled),since:Math.round(j.since),crossed:!!j.crossed,skipped:!!j.skipped,fell:!!j.fell,tr:j.tr,on:!!j.on}}:{offers:list(d,now)},lorry:d.lorry}
    },
    // Where the firm's lorry of this driver stands: in a yard, where the pump and the pit are ('' on the road).
    home:d=>d.lorry&&places.find(q=>H.inYard(q,d.lorry.x,d.lorry.z,8))?.id||'',
    // B2227: what the shop would pay for a lorry of one's own, less what is owed on it. Nobody gets a row by being asked about.
    worth:who=>{const o=all.get(who)?.own;return o?Math.max(0,C.worthOf(o)-o.owed):0},
    past:who=>{const d=all.get(who);return d?{n:d.n,km:Math.round(d.km)}:null},
    // B2115: how a lorry looks in the street: its paint (0: the firm's), and what stands on it for others to see.
    paint:k=>{const d=byK.get(k);return d&&C.isOwn(d)?d.own.color:0},
    looks(){const out=[];for(const d of all.values())if(d.lorry&&(d.live||d.seen)&&C.isOwn(d)&&d.own.kit.includes('tuled'))out.push({k:d.k,x:d.lorry.x,z:d.lorry.z});return out},
    // Buying, selling, fuel, service and the rest (haul-career-rules.js deals): {error} or {cost, why, done()}. The caller moves the money.
    deal(p,what,o,now){
      const d=of(p.uid);if(!Object.hasOwn(C.deals,what))return {error:'?'}
      if(d.job&&['buy','sell','use','service','paint'].includes(what))return {error:'Vii enne vedu lõpuni'}
      if(p.ride&&['buy','sell','use','paint'].includes(what))return {error:'Tule enne rekkast välja'}
      if(C.inYardOnly.has(what)&&C.isOwn(d)&&!this.home(d))return {error:'Pump ja töökoda on laohoovis'}
      const r=C.deals[what](d,o&&typeof o==='object'?o:{});if(r.error)return r
      return {cost:r.cost,why:r.why,done(){r.do();d.lorry??=pose(H.before(H.atBay(byId[d.at],3),9));dirty.add(d);save(now);return d}} // bought before the first haul: it waits in the yard
    },
    // The first look of a day: what falls due (haul-career-rules.js newDay). pay(euros): could it be paid?
    day(who,now,pay){const d=all.get(who);if(!d||d.day===dayOf(now))return '';const how=C.newDay(d,dayOf(now),pay);dirty.add(d);if(how)save(now);return how},
    // The trailers that stand or roll about, for everybody near: {k, load, x, z, a, by: the driver who has it on (their page tells the rest)}.
    trailers(){
      const out=[]
      for(const d of all.values()){
        const j=d.job;if(j&&(d.live||d.seen))out.push({k:d.k,load:j.load,...j.tr,step:j.step,lie:j.lie||0,...j.on&&d.live?.ride&&{by:d.live.id}})
        else if(!j&&d.last&&d.seen)out.push({k:d.k,load:d.last.load,...d.last.tr,step:'dock',lie:0})
      }
      return out
    },
    take(p,i,now){
      const d=of(p.uid);if(d.job)return {error:'Üks vedu on juba pooleli'}
      const o=list(d,now)[i];if(!o)return {error:'Seda otsa enam ei ole'}
      const own=C.isOwn(d),why=own&&C.ready(d.own,o.m);if(why)return {error:why}
      return this.set_off(d,o,own,now)
    },
    // B2116: the same order as another driver's, in one column with them.
    join(p,k,now){
      const d=of(p.uid),h=byK.get(k),why=cols.why(d,h);if(why)return {error:why}
      const {load,to,m,ferry}=h.job;if(!C.isOpen(load,d.exp))return {error:H.loads[load].name+': selleks on vaja rohkem kogemust'}
      const own=C.isOwn(d),not=own&&C.ready(d.own,m);if(not)return {error:not}
      const col=h.job.col||h.k,r=this.set_off(d,{load,to,m,ferry},own,now,col,cols.of(col).length||1);if(!r.error){h.job.col=col;dirty.add(h)}
      return r.error?r:{...r,joined:h.who}
    },
    leave(p){const j=all.get(p.uid)?.job;if(!j?.col)return null;j.col=0;dirty.add(all.get(p.uid));return {did:'leave'}},
    // The orders one can drive along with from the yard where p's driver is: [{k, who, load, to, n}].
    along(p){const d=of(p.uid);return d.job?[]:[...all.values()].filter(h=>h.job&&!cols.why(d,h)).slice(0,6).map(h=>({k:h.k,who:h.who,load:h.job.load,to:h.job.to,n:Math.max(1,cols.of(h.job.col).length)}))},
    mates:who=>{const c=all.get(who)?.job?.col;return c?cols.of(c):[]},
    set_off(d,o,own,now,col=0,nth=d.n){
      const from=byId[d.at],to=byId[o.to],was=d.last?.at===from.id?d.last.bay:-1
      const order=[3,0,2,1].filter(b=>b!==was),out=freeBay(from.id,d.n%2?[order[1],order[0],...order.slice(2)]:order,d);if(out<0)return {error:'Kõik sillad on hetkel kinni · oota natuke'}
      const bay=[1,2,0,3].filter(b=>b!==(from.id===to.id?out:-1))[nth%(col?4:3)]
      d.job={...col&&{col},...own&&{own:true},fast:0,load:o.load,from:from.id,to:to.id,out,bay,step:'hook',first:!!o.first,m:o.m,ferry:o.ferry,harm:0,used:0,rolled:0,since:0,on:false,tr:pose(H.atBay(from,out)),lie:0,t:now}
      // The lorry waits where it was left in this yard; else, and the first time, straight before the trailer.
      if(!d.n||!d.lorry||!H.inYard(from,d.lorry.x,d.lorry.z,6)||H.coupling(d.lorry,d.job.tr).how==='hit')d.lorry=pose(H.before(d.job.tr,d.n?9:6))
      d.last=null;d.seen=now;dirty.add(d);return {did:'take',fresh:true}
    },
    // The plate clicked round the pin: p is where the server knows the lorry to be.
    click(p,o,now){
      const d=all.get(p.uid),j=d?.job;if(!j||j.step!=='hook'||p.ride!=='Rig')return null
      const m=H.mouth(p,j.tr);if(Math.abs(m.back)>1.6||Math.abs(m.side)>1||Math.abs(m.turn)>.6)return {error:'Sadul ei ole haagise all'}
      const v=Math.min(6,Math.abs(+o.v)||0);if(v>H.click.hard)j.harm+=H.bumpHarm(j.load,v)
      j.step='hoses';j.stepAt=now;j.on=true;j.tr=pose({...H.straight(p),a:j.tr.a});d.lorry=pose(p);dirty.add(d);return {did:'click',hard:v>H.click.hard}
    },
    // The work round it on foot: hoses between the lorry and the trailer, the legs, the lamps at the tail.
    hand(p,what,now){
      const d=all.get(p.uid),j=d?.job;if(!j||j.step!==what)return null
      const [x,z]=what==='hoses'?H.along(j.tr,-.6):what==='legs'?H.along(j.tr,1.6):H.tailOf(j.tr)
      if(!near(p,x,z,5.5))return {error:'Tule lähemale'}
      if(now-(j.stepAt||0)<700)return null
      j.step=what==='hoses'?'legs':what==='legs'?'lamps':'road';j.stepAt=now;j.since=0;if(j.step==='road')Life.begin(d,j,dice)
      dirty.add(d);return {did:what}
    },
    // What a knock, a bend or the brakes did to the load, told by the page; never more than a wild ride can do in the time since.
    harm(p,o,now){
      const d=all.get(p.uid),j=d?.job;if(!j||!Number.isFinite(o.n)||o.n<=0||!['road','over'].includes(j.step))return null
      const most=8+(now-(j.harmAt||0))/1000*9;j.harmAt=now;j.harm=Math.min(100,j.harm+Math.min(o.n,most,45));if(j.step==='over')j.harm=Math.min(100-H.SPOILT-2,j.harm);dirty.add(d)
      return state(j)<H.SPOILT?end(d,'spoilt'):{did:'harm',k:typeof o.k==='string'?o.k.slice(0,8):''}
    },
    over(p,side,now){
      const d=all.get(p.uid),j=d?.job;if(!j||j.step!=='road'||p.ride!=='Rig')return null
      j.step='over';j.fell=true;j.lie=side<0?-1:1;j.stepAt=now;j.harm=Math.min(100-H.SPOILT-2,j.harm+H.FELL);j.tr=pose(trailerOf(j,p));d.lorry=pose(p);dirty.add(d);return {did:'over'}
    },
    // B2115: through a tunnel with what may not go there: the page says so (it can only cost).
    tunnel(p){const d=all.get(p.uid),j=d?.job;if(!j||j.step!=='road'||j.tunnel||!H.loads[j.load].shy)return null;j.tunnel=true;dirty.add(d);return {did:'tunnel'}},
    crane(p,now){
      const d=all.get(p.uid),j=d?.job;if(!j||j.step!=='over')return null
      if(now-(j.stepAt||0)<4000)return null
      j.step='road';j.lie=0;j.stepAt=now;dirty.add(d);return {did:'crane'}
    },
    // The rest of the open road at once: where to, or why not.
    skip(p,now){
      const d=all.get(p.uid),j=d?.job;if(!j||j.step!=='road'||p.ride!=='Rig'||!j.on)return null
      const at=spotOf(j.from,j.to,!!j.crossed);if(!at)return {error:'Siin ei ole midagi vahele jätta'}
      if(!H.maySkip({rolledSince:j.since,left:Math.hypot(at.x-p.x,at.z-p.z)+2000}))return {error:j.since<H.skip.after?'Sõida enne maanteele':'Oled juba lähedal'}
      if(j.ev?.some(e=>e.st===1))return {error:'Enne vaata, mis tee peal juhtus'} // B2116
      for(const q of all.values())if(q!==d&&(q.live||q.seen)&&q.lorry&&Math.hypot(q.lorry.x-at.x,q.lorry.z-at.z)<column.room)return {error:'Teine rekka on kohe ees · oota hetk ja proovi uuesti'}
      Life.skipped(d,j)
      j.since=0;j.skipped=true;d.live&&(d.live.hop={x:at.x,z:at.z,until:now+15000});dirty.add(d)
      return {did:'skip',hop:at,used:0}
    },
    // The trailer stands at the dock. o: {v: how fast it touched}; the page's own measure is only told on, the server's counts.
    dock(p,o,now){
      const d=all.get(p.uid),j=d?.job;if(!j||j.step!=='road'||p.ride!=='Rig'||!j.on)return null
      if(Math.abs(p.speed||0)>.8)return {error:'Peatu enne'}
      const to=byId[j.to],s=trailerOf(j,p),q=H.docking(to,j.bay,s),slack={gap:q.gap-.25,side:Math.sign(q.side)*Math.max(0,Math.abs(q.side)-.15),turn:Math.sign(q.turn)*Math.max(0,Math.abs(q.turn)-.03)}
      if(!H.docked(slack))return {error:'Haagis ei ole veel silla ees'}
      const v=Math.max(0,Math.min(9,Number(o.v)||0)),neat=H.isClean(slack,v),hitch=Life.arrive(d,j),more=cols.extra(d,j) // B2116
      const pay=(1+more)*H.payFor({load:j.load,metres:j.m,rolled:j.rolled,state:state(j),used:j.used,limit:limit(j),clean:neat,over:j.fell,fast:j.fast,tunnel:j.tunnel,earns:j.own&&d.own?C.trucks[d.own.type].earns:1})
      const cm=Math.max(0,Math.round(q.gap*100)),late=j.used>limit(j),rolled=j.rolled
      d.n++;if(neat)d.clean++;d.km+=rolled/1000;d.at=j.to;const got=C.arrived(d,{to:j.to,metres:j.m,state:state(j),late,clean:neat});d.lorry=pose(p);clearBay(j.to,j.bay,d);d.last={at:j.to,bay:j.bay,load:j.load,tr:pose({...H.atBay(to,j.bay,Math.max(.02,q.gap)),a:s.a})}
      return end(d,'done',Math.round(pay),{...hitch&&{hitch},...more&&{column:Math.round(more*100)},clean:neat,cm,late,v:Math.round(v*100)/100,n:d.n,...got,fast:Math.round(j.fast||0),tunnel:!!j.tunnel})
    },
    // B2116: what the driver does about what happened, and rest: {error} | {cost, must, done()} | null.
    life(p,o,now){const d=all.get(p.uid),j=d?.job;if(!j||j.step!=='road')return null;const r=Life.answer(d,j,p,o,now);if(r?.done)dirty.add(d);return r},
    rest(p,o,now){const d=of(p.uid),r=Life.rest(d,d.job,p,o,now);if(r?.done)dirty.add(d);return r},
    spoilt(who){const d=all.get(who);return d?.job&&state(d.job)<H.SPOILT?end(d,'spoilt'):null},
    quit(p){const d=all.get(p.uid);return d?.job?end(d,'quit'):null},
    // On foot and wants to go to the lorry: where one gets out of the firm's car, beside its door.
    fetch(p,now){
      const d=all.get(p.uid);if(!d?.lorry||p.ride||p.seat||p.room!=='city'||p.dead)return null
      if(Math.hypot(p.x-d.lorry.x,p.z-d.lorry.z)<60)return {error:'Rekka on siinsamas'}
      const a=d.lorry.a,at={x:r2(d.lorry.x-Math.cos(a)*2.2),z:r2(d.lorry.z+Math.sin(a)*2.2),a}
      return {did:'fetch',hop:at}
    },
    look(p,now){const d=of(p.uid);d.pid=p.id;d.seen=now;return d},
    // Once a second. players: of the city; driving(p, k): whether p sits at the wheel of the lorry k. Gives {over: [...], back: rows
    // whose lorry has lost its driver, away: rows whose driver has been gone so long that lorry and trailer leave the yard's way}.
    tick(now,players,driving){
      const over=[],back=[],away=[],news=[],here=new Map();for(const p of players)if(p.uid&&all.has(p.uid))here.set(p.uid,p)
      for(const d of all.values()){
        const p=here.get(d.who),j=d.job,was=d.live
        if(!p){if(was){d.live=null;back.push(d.k);dirty.add(d)}if(d.seen&&now-d.seen>STAY){d.seen=0;away.push(d.k)}continue}
        d.seen=now;d.pid=p.id
        const ride=driving(p,d.k);Life.rested(d,now,ride);const dt=was?Math.min(3,(now-was.t)/1000):0,at={t:now,id:p.id,x:p.x,z:p.z,ride,hop:was?.hop}
        if(j&&ride&&was?.ride){
          const m=Math.hypot(p.x-was.x,p.z-was.z),fast=42*Math.max(1,(now-was.t)/1000)+25
          if(m>fast&&j.step!=='hook'){
            const h=was.hop
            if(h&&now<h.until&&Math.hypot(p.x-h.x,p.z-h.z)<120)at.hop=null
            else if(j.ferry&&ferried(was,p))j.since=H.skip.after
            else{d.lorry=pose(p);d.live={...at,ride:false};over.push({who:d.who,...end(d,'hop')});continue}
          }else if(j.on&&j.step==='road'){
            if(m>.3&&Math.abs(p.speed||0)>.3){j.rolled+=m;j.since+=m;if(H.tooFast(j.load,p.speed))j.fast=(j.fast||0)+dt // the way the ferry takes it is not driven
              cols.drives(d,j)
            }
            // B2116: tired by the metre, and what the way brings.
            const a=byId[j.from],b=byId[j.to],quay=j.ferry&&!j.crossed&&Math.hypot(p.x-harbour[onIsland(p)?'island':'main'].x,p.z-harbour[onIsland(p)?'island':'main'].z)<260
            if(Life.onRoad(d,j,Math.abs(p.speed||0)>.3?m:0,{left:Math.hypot(p.x-b.x,p.z-b.z),from:Math.hypot(p.x-a.x,p.z-a.z),quay},now))news.push(d.who)
          }
          if(j.ferry)j.crossed=onIsland(p)===!!byId[j.to].island
        }
        // The clock runs while the driver is at it: at the wheel, or at work round the trailer.
        if(j&&j.step!=='hook'&&!p.away&&(ride||Math.hypot(p.x-j.tr.x,p.z-j.tr.z)<40))j.used+=dt
        if(ride){d.lorry=pose(p);if(j?.on&&j.step!=='over')j.tr=pose(trailerOf(j,p));dirty.add(d)}
        d.live=at
      }
      if(dirty.size&&now-saved>10000)save(now)
      return {over,back,away,news}
    },
    // The driver's connection is gone: the lorry and its trailer stand where they were.
    gone(p){const d=p.uid&&all.get(p.uid);if(!d||d.pid!==p.id)return 0;const was=d.live?.ride;if(was&&p.ride==='Rig'){d.lorry=pose(p);if(d.job?.on&&d.job.step!=='over')d.job.tr=pose(trailerOf(d.job,p));dirty.add(d)}d.live=null;d.pid=0;return was?d.k:0},
    lorry:k=>byK.get(k)?.lorry||null,
    byRow:k=>byK.get(k)||null,
    // A test server only: {n, at, harm, rolled, since, used, step, on, crossed, tr, lorry, hop: where the lorry is about to be put}.
    set(who,o){if(!test)return;const d=of(who);if(Number.isInteger(o.n))d.n=o.n;if(byId[o.at])d.at=o.at;for(const k of ['exp','own','use','days','day','lost','row','tired','had','heard'])if(k in o)d[k]=o[k];if(o.lorry)d.lorry=pose(o.lorry);if(d.job)for(const k of ['harm','rolled','since','used','step','crossed','on','ev','skipped','fast'])if(k in o)d.job[k]=o[k];if(d.job&&o.tr)d.job.tr=pose(o.tr);if(o.hop&&d.live)d.live.hop={x:+o.hop.x,z:+o.hop.z,until:Date.now()+20000};dirty.add(d)},
    save,close(){save(Date.now());db.close()}
  }
  return me
}
