// B2099: the snow of the shoveller's paths (public/lumi-rules.js), one for everybody. The page moves the snow at once and
// says what it did; here it is done again on the server's own copy, from where the server knows the player to stand, and
// only this counts for the pay. A path that was cleaned stays so for a while, then new snow covers it. The paths and the
// running works are kept in the graffiti database, so an update in the middle loses nobody's work.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as L from '../public/lumi-rules.js'

const near=(p,q,r)=>p.room==='city'&&Math.hypot(p.x-q.x,p.z-q.z)<=r
// winter(now): whether snow lies in the city; falling(now): how hard it snows, 0..1; test: a page may move the clock on.
export function lumiKeeper(path=':memory:',{winter=()=>true,falling=()=>0,random=Math.random,test=false}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'lumi',['CREATE TABLE IF NOT EXISTS lumi(id TEXT PRIMARY KEY, data TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS lumi_skill(who TEXT NOT NULL, site TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(who,site)) WITHOUT ROWID']) // B2106: whole paths a shoveller has cleared, by customer
  const put=db.prepare('INSERT INTO lumi(id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data'),drop=db.prepare('DELETE FROM lumi WHERE id=?')
  const learn=db.prepare('INSERT INTO lumi_skill(who,site,n) VALUES (?,?,1) ON CONFLICT(who,site) DO UPDATE SET n=n+1'),known=db.prepare('SELECT site,n FROM lumi_skill WHERE who=? AND n>0'),told=db.prepare("SELECT 1 n FROM lumi_skill WHERE who=? AND site='!'")
  const paths=new Map(),runs=new Map(),dirty=new Set()
  let ticked=0,saved=0,forced={}
  const isWinter=now=>forced.winter??winter(now),snowing=now=>forced.snow??falling(now)
  const seed=()=>Math.floor(random()*1e6)
  for(const s of L.all)paths.set(s.id,{s,st:L.fresh(s,seed()),last:0,due:0})
  const rows=db.prepare('SELECT id,data FROM lumi').all()
  for(const r of rows)try{
    const o=JSON.parse(r.data),[kind,id]=[r.id.slice(0,2),r.id.slice(2)]
    if(kind==='p:'&&paths.has(id)){const q=paths.get(id),st=L.empty(q.s);if(L.read(q.s,st,o)){q.st=st;q.last=+o.last||0}}
    if(kind==='r:'&&L.byId[o.site])runs.set(id,{...L.run(L.byId[o.site],id,+o.at||0),...Object.fromEntries(['load','snow','good','thrown','ice','sand'].map(k=>[k,+o[k]||0]))})
  }catch{}
  function save(now){
    saved=now
    for(const k of dirty){
      const id=k.slice(2),q=k[0]==='p'?paths.get(id):runs.get(id)
      if(!q)drop.run(k)
      else put.run(k,JSON.stringify(k[0]==='p'?{...L.full(q.st),last:q.last}:{site:q.site.id,load:q.load,snow:q.snow,good:q.good,thrown:q.thrown,ice:q.ice,sand:q.sand,at:q.at}))
    }
    dirty.clear()
  }
  const touch=(q,r,now)=>{q.last=now;r.at=now;dirty.add('p:'+q.s.id);dirty.add('r:'+r.who)}
  const workers=id=>[...runs.values()].filter(r=>r.site.id===id&&r.id).map(r=>r.id)
  const you=r=>r&&{id:r.site.id,load:r.load,snow:r.snow,good:r.good,thrown:r.thrown,ice:r.ice,sand:r.sand}
  // The work of who asks, if it may go on here: {r, q} or null.
  function at(p,now){
    const r=p.uid&&runs.get(p.uid)
    if(!r||p.ride||p.dead>0||!isWinter(now)||!near(p,r.site,L.reach.leave))return null
    r.id=p.id;return {r,q:paths.get(r.site.id)}
  }
  function end(r,pay,how){runs.delete(r.who);dirty.add('r:'+r.who);return {uid:r.who,id:r.id,site:r.site.id,pay,how}}
  return {
    has:id=>paths.has(id),site:id=>L.byId[id],
    view:id=>{const q=paths.get(id);return {id,...L.full(q.st),p:workers(id)}},
    you:p=>you(p.uid&&runs.get(p.uid))||null,
    // B2106: what somebody has learned with the shovel: whole paths, and customers who have had them twice.
    skill(who){const l=who?known.all(who):[];return {paths:l.reduce((s,q)=>s+q.n,0),regulars:l.filter(q=>q.n>=2).length}},
    // Told once that a firm may be founded: true from then on. (A site of its own in the same table.)
    told(who){if(told.get(who))return true;db.prepare("INSERT INTO lumi_skill(who,site,n) VALUES (?,'!',0)").run(who);return false},
    // Seen again after a reconnect: the shovel is in their hands again.
    look(p){const r=p.uid&&runs.get(p.uid);if(r&&r.id!==p.id){r.id=p.id;return r.site.id}return ''},
    take(p,id,now){
      const q=paths.get(id)
      if(!q||!p.uid)return {error:'Seda ei saa'}
      if(!isWinter(now))return {error:'Lund ei ole'}
      if(p.ride||!near(p,L.askAt(q.s),L.reach.serverTalk))return {error:'Tule lähemale'}
      if(runs.has(p.uid))return {error:'Labidas on juba käes'}
      if(!L.offered(q.st)&&!workers(id).length)return {error:'Siin on puhas. Oota uut lund.'}
      const r=L.run(q.s,p.uid,now);r.id=p.id;runs.set(p.uid,r);touch(q,r,now);return {did:'take',id}
    },
    // Cells the shovel went over. Each must be where it can reach from the player's place.
    push(p,list,now){
      const g=at(p,now);if(!g||!Array.isArray(list)||!list.length||list.length>60)return null
      const {r,q}=g,[u,v]=L.local(q.s,p.x,p.z),far=L.blade.at+L.blade.half+L.slack,c=[]
      for(const k of list){
        if(!Number.isInteger(k)||k<0||k>=q.st.cells.length)continue
        // What is not taken is told too: the page has moved it already and puts it back.
        const [a,b]=L.middleOf(q.s,k);if(Math.hypot(a-u,b-v)<=far)r.load+=L.scoop(q.st,[k],r.load)
        c.push(k,q.st.cells[k])
      }
      if(!c.length)return null
      touch(q,r,now);return {id:r.site.id,c}
    },
    toss(p,side,now){
      const g=at(p,now);if(!g||side!==0&&side!==1||!g.r.load||now<(g.r.next||0))return null
      const {r,q}=g,[u,v]=L.local(q.s,p.x,p.z)
      if(u<-2.5||u>q.s.len+2.5||Math.abs(v)>q.s.wide/2+2.5)return null
      // Counted when it lies in a bank, so a full shovel carried about is no work yet.
      const n=r.load;r.next=now+250;r.load=0;r.snow+=n;r.thrown+=n;if(side!==q.s.house)r.good+=n
      L.heap(q.st,side,L.rowOf(q.s,p.x,p.z,p.a),n);touch(q,r,now)
      return {id:r.site.id,b:[side,L.pack(q.st.bank[side])],act:[p.id,'toss',side]}
    },
    chop(p,k,now){
      const g=at(p,now);if(!g||!Number.isInteger(k)||!g.q.st.ice[k]||now<(g.r.next||0))return null
      const {r,q}=g,[u,v]=L.local(q.s,p.x,p.z),[a,b]=L.middleOf(q.s,k)
      if(Math.hypot(a-u,b-v)>L.chop.reach+L.slack)return null
      const hit=L.strike(q.s,q.st,k);r.next=now+L.chop.every*.7;r.ice+=hit.off;touch(q,r,now)
      return {id:r.site.id,i:hit.changed.flatMap(k=>[k,q.st.ice[k]]),act:[p.id,'chop',k]}
    },
    strew(p,now){
      const g=at(p,now);if(!g||now<(g.r.next||0)||L.phase(g.q.st)!=='liiv')return null
      const {r,q}=g,list=L.strew(q.s,q.st,p.x,p.z,p.a);r.next=now+L.sand.every*.7
      if(!list.length)return null
      for(const k of list)q.st.sand[k]=1
      r.sand+=list.length;touch(q,r,now);return {id:r.site.id,s:list,act:[p.id,'sand',0]}
    },
    // The shovel back into the hands it came from, with the whole path done or not; dropped anywhere else (quit) it pays
    // for the work without what is given for a finished path.
    back(p,now){
      const r=p.uid&&runs.get(p.uid);if(!r)return null
      if(p.ride||!near(p,L.askAt(r.site),L.reach.serverTalk))return {error:'Vii labidas tagasi'}
      const st=paths.get(r.site.id).st,done=L.phase(st)==='valmis'
      if(done&&!r.site.car)learn.run(r.who,r.site.id) // B2280: a car dug out is no customer of a firm
      r.id=0;return {over:end(r,L.payFor(r,done,st.wish),done?'done':'part'),happy:done&&st.wish&&L.wished(r)}
    },
    quit(p){const r=p.uid&&runs.get(p.uid);if(!r)return null;r.id=0;return {over:end(r,L.payFor(r),'quit')}},
    // Once a second: snow comes down, works that nobody is at end. {over: [...], shown: ids of paths that changed}.
    tick(now,players){
      const dt=ticked?Math.min(5,Math.max(0,(now-ticked)/1000)):0,cold=isWinter(now),fall=snowing(now)>.25,over=[],shown=new Set()
      ticked=now
      const here=new Map();for(const p of players)if(p.uid)here.set(p.uid,p)
      for(const r of [...runs.values()]){
        const p=here.get(r.who)
        if(!cold)over.push(end(r,L.payFor(r),'melted'))
        else if(p&&!p.ride&&near(p,r.site,L.reach.leave))r.at=Math.max(r.at,now-1000)
        else if(p&&near(p,r.site,L.reach.leave)===false)over.push(end(r,L.payFor(r),'left'))
        else if(now-r.at>L.times.idle)over.push(end(r,L.payFor(r),'left'))
        else continue
        if(over.at(-1)?.uid===r.who)shown.add(r.site.id)
      }
      for(const q of paths.values()){
        const {s,st}=q
        // Summer: the snow of the next winter lies untouched, whatever was done to the last one's.
        if(!cold){if(q.last){q.st=L.fresh(s,seed());q.last=0;q.due=0;dirty.add('p:'+s.id);shown.add(s.id)}continue}
        if(!q.last)continue // as it fell
        const busy=workers(s.id).length>0,clean=now-q.last<L.times.keep
        const every=busy?fall?L.times.work:0:clean?fall?L.times.kept:0:fall?L.times.fall:L.times.grow
        if(!every)continue
        q.due+=dt*(forced.fast||1)/every
        for(let n=Math.min(8,Math.floor(q.due));n>0;n--){
          q.due--;const whole=L.snowOn(st);if(!busy)L.sink(st)
          shown.add(s.id);dirty.add('p:'+s.id)
          if(whole&&!busy){L.deal(s,st,seed());q.last=0;q.due=0;break}
        }
      }
      if(dirty.size&&now-saved>10000)save(now)
      return {over,shown:[...shown]}
    },
    gone(id){for(const r of runs.values())if(r.id===id){r.id=0;return r.site.id}return ''},
    // A test server only: {winter, snow, fast, seed: {site, n}, skip: ms, skill: [sites]}.
    set(o,now,who=''){
      if(!test)return
      if(who&&Array.isArray(o.skill))for(const id of o.skill)if(paths.has(id))learn.run(who,id) // B2106
      for(const k of ['winter','snow','fast'])if(k in o)forced[k]=o[k]??undefined
      if(o.seed&&paths.has(o.seed.site)){const q=paths.get(o.seed.site);q.st=L.fresh(q.s,o.seed.n|0);q.last=0;q.due=0}
      if(o.skip)for(const q of paths.values())if(q.last)q.last-=o.skip
    },
    save,close(){save(Date.now());db.close()}
  }
}
