// B2107: the rounds of the firm Kolm Kotti (public/waste-rules.js), kept for everybody: who is on the crew, where each bin is and what
// is in it, the lift, the load, the weighbridge and the pay. The page rolls the bins and moves the lift at once and says what it did;
// it is done again here from where the server knows the player and the lorry to be, and only this counts. A round belongs to its
// people (uid) and is kept in the graffiti database, so neither a lost connection nor an update in the middle loses it. What a player
// did with the odd things of the rubbish is kept for good (waste_finds): a later row's story starts from there.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as R from '../public/waste-rules.js'
import * as B from '../public/waste-bin-rules.js'
import * as L from '../public/waste-lorry-rules.js'
import {dealt} from '../public/waste-firm-places.js'

const far=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
export const bags=3,idle=10*60000,afterwards=90000 // a bin that went over spills three bags; ms without its people; ms the lorry waits empty
export const rideOf=id=>'prygi-'+id
export function wasteKeeper(path=':memory:',{cold=()=>false,random=Math.random,test=false}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'waste',['CREATE TABLE IF NOT EXISTS waste_rounds(id INTEGER PRIMARY KEY, data TEXT NOT NULL)','CREATE TABLE IF NOT EXISTS waste_finds(uid TEXT NOT NULL, round INTEGER NOT NULL, kind TEXT NOT NULL, choice TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(uid,round,kind))','CREATE TABLE IF NOT EXISTS waste_done(uid TEXT PRIMARY KEY, n INTEGER NOT NULL)'])
  const put=db.prepare('INSERT INTO waste_rounds(id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data'),drop=db.prepare('DELETE FROM waste_rounds WHERE id=?')
  const keep=db.prepare('INSERT OR IGNORE INTO waste_finds(uid,round,kind,choice,at) VALUES (?,?,?,?,?)'),kept=db.prepare('SELECT kind,choice,at FROM waste_finds WHERE uid=? ORDER BY at')
  const count=db.prepare('INSERT INTO waste_done(uid,n) VALUES (?,1) ON CONFLICT(uid) DO UPDATE SET n=n+1'),counted=db.prepare('SELECT n FROM waste_done WHERE uid=?') // B2108: rounds driven to the end
  const runs=new Map(),dirty=new Set(),here=new Map() // here: uid -> connection id of now
  const old=[] // lorries whose round is over: {id, at}
  let saved=0,next=Date.now()%1e9
  const fresh=q=>({...q,st:'home',by:'',hits:0,bags:0,each:0,out:0,oiled:0,tidy:0})
  for(const row of db.prepare('SELECT id,data FROM waste_rounds').all())try{const r=JSON.parse(row.data);for(const b of r.bins)if(b.st==='held'){b.st='free';b.by=''}r.lift=null;runs.set(row.id,r)}catch{}
  const touch=(r,now)=>{r.at=now;r.rev++;dirty.add(r.id);return r.id}
  const mine=uid=>{if(uid)for(const r of runs.values())if(r.crew.includes(uid))return r;return null}
  const say=error=>({error})
  const did=(r,p,n=1)=>{r.did[p.uid]=(r.did[p.uid]||0)+n}
  const solve=(r,k,p)=>{if(r.odd[k]===2||!r.stops[k].trouble)return false;r.odd[k]=2;r.fixed.push(r.stops[k].trouble);if(p)did(r,p);return true}
  // The player's round and their bin of that number, if they stand by it on their feet.
  function at(p,i,reach=R.reach.serverBin){
    const r=mine(p.uid);if(!r||p.ride||p.seat||p.dead>0||p.room!=='city'||!Number.isInteger(i)||!r.bins[i])return null
    const b=r.bins[i];return far(p,b)<=reach?{r,b,i}:null
  }
  const taken=(r,uid)=>r.bins.findIndex(b=>b.st==='held'&&b.by===uid)
  const spill=(b,n,part)=>{b.bags=n;b.each=Math.round(R.rubbish(b.kg)*part/n*10)/10;b.bx=b.x;b.bz=b.z}
  function view(r){
    return {id:r.id,ride:r.ride,seed:r.seed,...r.own&&{own:{k:r.own.k,ids:r.own.ids,bins:r.own.bins,name:r.own.name,colour:r.own.colour,sign:r.own.sign}},cold:r.cold,crew:r.crew.map(u=>[here.get(u)||0,r.names[u]||'']),start:r.start,end:r.end,load:Math.round(r.load),kg:r.kg,worth:r.worth,out:r.out,odd:r.odd,when:r.when,
      bins:r.bins.map(b=>[b.st,here.get(b.by)||0,b.x,b.z,b.a,Math.round(b.kg),b.bags,b.hits,b.out,b.squeak?1:0,b.tidy,b.bx||0,b.bz||0]),
      lift:r.lift&&{b:r.lift.b,y:r.lift.s.y,v:r.lift.s.v,on:r.lift.s.on,at:r.lift.at,by:here.get(r.lift.by)||0,spill:r.lift.s.spill,fell:r.lift.fell||0}}
  }
  // The lift goes on from when it was last looked at. {spill, find, kg} when the rubbish fell.
  // over: how fast it went over the edge in the page of who works it. Its presses come here late or early, so what the page saw counts once
  // that much time has gone as the quickest lift takes.
  function lifting(r,now,over=null){
    const l=r.lift;if(!l||l.fell)return null
    L.raise(l.s,l.s.on,Math.max(0,now-l.at)/1000);l.at=now
    if(!l.s.out&&over!==null&&now-l.from>1200){l.s.v=Math.max(0,Math.min(L.lift.top,over));l.s.out=1;l.s.spill=l.s.v>L.lift.calm?Math.min(.3,.06+(l.s.v-L.lift.calm)*.7):0}
    if(!l.s.out)return null
    const b=r.bins[l.b],all=R.rubbish(b.kg),lost=all*l.s.spill,out={id:r.id,bin:l.b,spill:l.s.spill,by:l.by}
    l.fell=now;b.st='lift';b.out=1;b.by='';r.load+=all-lost
    if(lost>1){b.kg=B.own+lost;spill(b,2,1)}b.kg=B.own
    if(R.goodOf[b.find]){r.worth+=R.goodOf[b.find][2];r.got.push(b.find);out.good=b.find}
    else if(R.oddOf[b.find]){r.ask={kind:b.find,uid:l.by};out.odd=b.find}
    if(r.stops[b.stop].trouble==='jooksja'&&!r.odd[b.stop]&&r.bins.every(q=>q.stop!==b.stop||q.out)){r.odd[b.stop]=1;r.when[b.stop]=now+1500}
    touch(r,now);return out
  }
  return {
    all:()=>[...runs.values()],get:id=>runs.get(id),view,mine,
    you(p){const r=mine(p.uid);if(r)here.set(p.uid,p.id);return r?{id:r.id,ask:r.ask?.uid===p.uid?r.ask.kind:''}:null},
    finds:uid=>kept.all(uid),skill:uid=>({rounds:uid&&counted.get(uid)?.n||0}),
    // A round from the boss; radio: over the lorry's radio at the tip, with the lorry one has. own: one of a player's firm (B2108), whose
    // customers and yard msg/waste.mjs has looked at.
    take(p,now,{ride='',v=null,own=null}={}){
      if(!p.uid)return say('Seda ei saa')
      if(mine(p.uid))return say('Sul on ring pooleli')
      const radio=ride&&v&&far(v,R.tip)<80&&far(p,R.tip)<80
      if(!own&&!radio&&(p.ride||far(p,R.bossAt)>R.reach.server))return say('Tule lähemale')
      const id=++next,seed=1+Math.floor(random()*2147483000),q=dealt({seed,cold:cold(now),own})
      const r={id,seed,...own&&{own},cold:q.cold,ride:radio?ride:rideOf(id),crew:[p.uid],names:{[p.uid]:String(p.name||'').slice(0,24)},did:{},start:now,end:now+R.allowed(q)+(radio?120000:0),load:0,kg:0,out:0,worth:0,got:[],fixed:[],ask:null,
        odd:q.stops.map(()=>0),when:q.stops.map(()=>0),stops:q.stops.map(o=>({trouble:o.trouble,x:o.x,z:o.z,lorry:o.lorry})),bins:q.bins.map(fresh),lift:null,at:now,rev:0}
      runs.set(id,r);here.set(p.uid,p.id);const k=old.findIndex(o=>o.id===r.ride);if(k>=0)old.splice(k,1)
      touch(r,now);return {did:'take',id,ride:r.ride,made:!radio}
    },
    join(p,id,now,v){
      const r=runs.get(id);if(!p.uid||!r)return say('Seda ringi enam ei ole')
      if(mine(p.uid))return say('Sul on ring pooleli')
      if(r.crew.length>=R.crewMost)return say('Autos on juba kaks meest')
      if((r.own||far(p,R.bossAt)>R.reach.server)&&!(v&&far(p,v)<9))return say('Tule lähemale')
      r.crew.push(p.uid);r.names[p.uid]=String(p.name||'').slice(0,24);here.set(p.uid,p.id);touch(r,now);return {did:'join',id}
    },
    grab(p,i,now){
      const g=at(p,i);if(!g)return null
      const {r,b}=g
      if(b.st!=='home'&&b.st!=='free'||taken(r,p.uid)>=0)return null
      const t=r.stops[b.stop].trouble;if(b.trouble&&b.st==='home'&&r.odd[b.stop]!==2)return null
      if(t==='naaber'&&!r.odd[b.stop]){r.odd[b.stop]=1;r.when[b.stop]=now}
      b.st='held';b.by=p.uid;b.tidy=0;did(r,p);return touch(r,now)
    },
    // Let go at (x,z): no further from the player than an arm and the bin, and never further than one could have come.
    drop(p,o,now){
      const r=mine(p.uid),i=r?taken(r,p.uid):-1;if(i<0||![o.x,o.z,o.a].every(Number.isFinite))return null
      const b=r.bins[i],d=Math.hypot(o.x-p.x,o.z-p.z),k=d>3.2?3.2/d:1
      b.x=Math.round((p.x+(o.x-p.x)*k)*100)/100;b.z=Math.round((p.z+(o.z-p.z)*k)*100)/100;b.a=Math.round(Math.atan2(Math.sin(o.a),Math.cos(o.a))*100)/100;b.by=''
      if(o.fell&&!b.out&&R.rubbish(b.kg)>6){b.st='tipped';const all=R.rubbish(b.kg);spill(b,bags,.8);b.kg=B.own+all*.2}
      else if(o.fell)b.st='tipped'
      else{b.st='free';const s=r.stops[b.stop];b.tidy=b.out&&far(b,s)<R.reach.home?1:0}
      return touch(r,now)
    },
    // A bag back: into the bin it fell out of, or straight into the hopper when that bin is empty already.
    bag(p,i,now){
      const r=mine(p.uid),b=r?.bins[i];if(!b||!b.bags||p.ride||Math.hypot(p.x-b.bx,p.z-b.bz)>R.reach.serverBin+1)return null
      b.bags--;if(b.out)r.load+=b.each;else b.kg+=b.each
      did(r,p);return touch(r,now)
    },
    up(p,i,now){const g=at(p,i);if(!g||g.b.st!=='tipped')return null;g.b.st='free';return touch(g.r,now)},
    // Kicks at a bin that is stuck; the lid of the one with the cat; oil for the wheels that squeak.
    kick(p,i,now){
      const g=at(p,i);if(!g||g.b.trouble!=='kinni'||g.b.st!=='home'||g.r.odd[g.b.stop]===2||now-(g.b.last||0)<250)return null
      g.b.last=now;if(++g.b.hits>=R.needs.kinni)solve(g.r,g.b.stop,p);return touch(g.r,now)
    },
    lid(p,i,now){const g=at(p,i);if(!g||g.b.trouble!=='kass'||!solve(g.r,g.b.stop,p))return null;g.r.when[g.b.stop]=now;return touch(g.r,now)},
    oil(p,i,now){
      const g=at(p,i);if(!g||!g.b.squeak)return null
      g.b.squeak=false;const k=g.b.stop;if(g.r.stops[k].trouble==='naaber'){solve(g.r,k,p);g.r.when[k]=now}
      return touch(g.r,now)
    },
    knock(p,k,now){
      const r=mine(p.uid),s=r?.stops[k];if(!s||s.trouble!=='auto'||r.odd[k]===2||p.ride||Math.hypot(p.x-s.lorry[0],p.z-s.lorry[1])>7||now-(r.knocked||0)<250)return null
      r.knocked=now;r.hits??={};r.hits[k]=(r.hits[k]||0)+1;if(r.hits[k]>=R.needs.auto){solve(r,k,p);r.when[k]=now}else r.odd[k]=1
      return touch(r,now)
    },
    // Who ran after the lorry with a bag got there: the lorry stood and waited.
    caught(p,k,v,now){
      const r=mine(p.uid),s=r?.stops[k];if(!s||s.trouble!=='jooksja'||r.odd[k]!==1||now<r.when[k]+3000||!v||Math.abs(v.speed||0)>1||far(v,s)>80)return null
      solve(r,k,p);r.when[k]=now;r.load+=12;return touch(r,now)
    },
    // The bin stands at the lift, near enough and straight enough; then the button goes down and up.
    dock(p,o,v,now){
      const r=mine(p.uid),i=r?taken(r,p.uid):-1;if(i<0||!v||r.lift&&!r.lift.fell||[o.x,o.z,o.a].some(n=>!Number.isFinite(n))||Math.hypot(o.x-p.x,o.z-p.z)>3.2)return null
      const b=r.bins[i],q=L.lined(v,o);if(b.out||Math.abs(v.speed||0)>L.still||Math.abs(q.side)>L.dock.side+.4||Math.abs(q.deep)>L.dock.deep+.5||Math.abs(q.turn)>L.dock.turn+.25)return null
      Object.assign(b,{st:'lift',by:''},L.dockAt(v));r.lift={b:i,s:L.fresh(),at:now,from:now,by:p.uid,fell:0};did(r,p);return touch(r,now)
    },
    lift(p,on,v,now,speed=0){
      const r=mine(p.uid),l=r?.lift;if(!l||l.fell||p.ride||!v||far(p,L.dockAt(v))>5)return null
      const out=lifting(r,now,on===2?Number.isFinite(speed)?speed:L.lift.top:null);if(out)return out
      l.s.on=on===1;l.by=p.uid;touch(r,now);return {id:r.id}
    },
    // What to do with the odd thing. Kept for good, once.
    choose(p,how,now){
      const r=mine(p.uid);if(!r?.ask||r.ask.uid!==p.uid||!Object.hasOwn(R.choices,how))return null
      keep.run(p.uid,r.id,r.ask.kind,how,now);const kind=r.ask.kind;r.ask=null;touch(r,now);return {id:r.id,kind,how}
    },
    weigh(p,v,now){
      const r=mine(p.uid);if(!r||!v||r.kg||r.load<1||Math.abs(v.speed||0)>.6||!R.onScale(v,1)||far(p,v)>14)return null
      r.kg=Math.round(r.load);did(r,p);return touch(r,now)
    },
    empty(p,v,now){
      const r=mine(p.uid);if(!r||!v||!r.kg||r.out||Math.abs(v.speed||0)>.6||!R.atPit(v,1)||far(p,v)>14)return null
      r.out=now;did(r,p);return touch(r,now)
    },
    quit(p,now){
      const r=mine(p.uid);if(!r||r.out)return null
      const i=taken(r,p.uid);if(i>=0){r.bins[i].st='free';r.bins[i].by=''}
      r.crew=r.crew.filter(u=>u!==p.uid);const last=!r.crew.length
      if(last){runs.delete(r.id);dirty.add(r.id);old.push({id:r.ride,at:now})}else touch(r,now)
      return {over:{id:r.id,uid:p.uid,how:'quit',pay:0,...r.own&&{own:r.own}},ended:last}
    },
    // Once a second: lifts that go on by themselves, bins that are down again, the emptied lorries and their pay.
    // lorry(r): where a round's lorry is. {changed: ids, fell: [...], over: [...], ended: ids}
    tick(now,players){
      const seen=new Map(),fell=[],over=[],ended=[],changed=new Set()
      for(const p of players)if(p.uid)seen.set(p.uid,p)
      for(const r of [...runs.values()]){
        const rev=r.rev,f=lifting(r,now);if(f)fell.push(f)
        if(r.lift?.fell&&now-r.lift.fell>L.cycle){const b=r.bins[r.lift.b];b.st='free';r.lift=null;touch(r,now)}
        for(const u of r.crew){const p=seen.get(u);if(p){if(here.get(u)!==p.id){here.set(u,p.id);r.rev++}r.at=Math.max(r.at,now-1000)}else if(here.delete(u)){const i=taken(r,u);if(i>=0){r.bins[i].st='free';r.bins[i].by=''}touch(r,now)}}
        if(r.out&&now-r.out>L.empties){
          // Only once: the round is gone before anybody is paid.
          runs.delete(r.id);dirty.add(r.id);ended.push(r.id);old.push({id:r.ride,at:now})
          const crew=r.crew.filter(u=>r.did[u]>=2),q={kg:r.kg,tidy:r.bins.filter(b=>b.tidy).length,fixed:r.fixed,worth:r.worth,late:r.out-r.end,crew:crew.length}
          for(const u of r.crew)over.push({id:r.id,uid:u,how:'done',...r.own?{own:r.own,worked:crew.includes(u),worth:r.worth}:{rounds:crew.includes(u)?(count.run(u),counted.get(u).n):0},pay:crew.includes(u)&&!r.own?R.payFor(q):0,kg:r.kg,late:Math.max(0,r.out-r.end),left:r.bins.filter(b=>!b.out).length,good:r.got})
          continue
        }
        if(now-r.at>idle){runs.delete(r.id);dirty.add(r.id);ended.push(r.id);old.push({id:r.ride,at:0});for(const u of r.crew)over.push({id:r.id,uid:u,how:'left',pay:0,...r.own&&{own:r.own}});continue}
        if(r.rev!==rev)changed.add(r.id)
      }
      if(dirty.size&&now-saved>8000)this.save(now)
      return {changed:[...changed],fell,over,ended}
    },
    // The lorries whose rounds are over and that nobody needs: free(id) says whether somebody is still in it.
    leave(now,free){const out=[];for(let i=old.length;i--;)if(!free(old[i].id))old[i].at=now;else if(now-old[i].at>afterwards)out.push(old.splice(i,1)[0].id);return out},
    rides:()=>[...runs.values()].map(r=>r.ride).concat(old.map(o=>o.id)),
    set(o,now){ // a test server only
      if(!test)return
      if(o.rounds&&o.uid){for(let i=0;i<Math.min(9,o.rounds);i++)count.run(o.uid);return}
      const r=runs.get(o.id)||[...runs.values()].at(-1)
      if(o.seed&&r){const q=R.round(o.seed,{cold:!!o.cold});Object.assign(r,{seed:o.seed,cold:q.cold,end:now+R.allowed(q),odd:q.stops.map(()=>0),when:q.stops.map(()=>0),stops:q.stops.map(s=>({trouble:s.trouble,x:s.x,z:s.z,lorry:s.lorry})),bins:q.bins.map(fresh)})}
      if(o.skip&&r)r.end-=o.skip
      if(r)touch(r,now)
    },
    save(now=Date.now()){saved=now;for(const id of dirty){const r=runs.get(id);if(r)put.run(id,JSON.stringify(r));else drop.run(id)}dirty.clear()},
    close(){this.save();db.close()}
  }
}
