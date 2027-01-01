// B2280: the streets of the snow plough's night round (public/night-plough-rules.js), one for everybody. The page moves the snow at once and
// says how the blade went; here it is done again on the server's own copy, from the city's tractor that the server knows the player to drive,
// and only this counts for the pay. The snow comes and goes by the city's clock: nothing is sent while nobody has pushed it about but how
// many layers lie. Streets and rounds are kept in the graffiti database, so an update in the middle loses nobody's work.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {cityMinutes,cityEpoch,dayMs} from '../public/clock.js'
import * as G from '../public/plough-ground-rules.js'
import * as R from '../public/night-plough-rules.js'

// winter(now): whether snow lies in the city; falling(now): how hard it snows, 0..1; test: a page may move the clock on.
export function nightKeeper(path=':memory:',{winter=()=>true,falling=()=>0,test=false}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'nightplough',['CREATE TABLE IF NOT EXISTS night_plough(id TEXT PRIMARY KEY, data TEXT NOT NULL)'])
  const put=db.prepare('INSERT INTO night_plough(id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data'),drop=db.prepare('DELETE FROM night_plough WHERE id=?')
  const streets=new Map(),runs=new Map(),dirty=new Set();let saved=0,serial=0,forced={}
  const isWinter=now=>forced.winter??winter(now),clock=now=>now+(forced.shift||0),minutes=now=>cityMinutes(clock(now))
  const nightOf=now=>Math.floor((clock(now)-cityEpoch)/dayMs) // from noon to noon
  // q: {s, g, lay: layers that the sky has laid, blade: when a blade was last at work on it (0: as it fell), night, due}
  for(const s of R.routes)streets.set(s.id,{s,g:R.bare(s),lay:0,blade:0,night:-1,due:0})
  const count=(s,g)=>{let cars=0,posts=0;s.things.forEach((t,i)=>{if(g.hit[i])t.kind==='auto'?cars++:posts++});return {cars,posts}}
  const hitsOf=g=>g.hit.flatMap((h,i)=>h?[i]:[])
  for(const r of db.prepare('SELECT id,data FROM night_plough').all())try{
    const o=JSON.parse(r.data),kind=r.id.slice(0,2),id=r.id.slice(2)
    if(kind==='s:'&&streets.has(id)){
      const q=streets.get(id),c=G.opened(q.s,o.c);if(!c)continue
      q.g={cells:c,hit:G.whole(q.s)};for(const i of o.hit||[])if(i in q.g.hit)q.g.hit[i]=1
      q.lay=+o.lay||0;q.blade=+o.blade||0;q.night=+o.night;if(o.load)q.g.load=+o.load
    }
    if(kind==='r:'&&R.isRoute(o.site))runs.set(id,{who:id,id:0,site:o.site,ride:String(o.ride),start:+o.start||0,best:+o.best||0,cars:+o.cars||0,posts:+o.posts||0,at:+o.at||0,seen:+o.seen||0,pose:Array.isArray(o.pose)?o.pose:null,last:null,n:0})
  }catch{}
  function save(now){
    saved=now
    for(const k of dirty){
      const id=k.slice(2),q=k[0]==='s'?streets.get(id):runs.get(id)
      if(!q||k[0]==='s'&&!q.blade){drop.run(k);continue}
      put.run(k,JSON.stringify(k[0]==='s'?{c:G.packed(q.s,q.g.cells),hit:hitsOf(q.g),load:q.g.load||0,lay:q.lay,blade:q.blade,night:q.night}:{site:q.site,ride:q.ride,start:q.start,best:q.best,cars:q.cars,posts:q.posts,at:q.at,seen:q.seen,pose:q.pose}))
    }
    dirty.clear()
  }
  const on=id=>[...runs.values()].find(r=>r.site===id)
  function measure(r,now){const q=streets.get(r.site);r.looked=now;r.best=Math.max(r.best,R.done(q.s,q.g).share)}
  // A round is over: {uid, id: the connection, site, ride, pay, how}.
  function end(r,how,now,whole=false){
    measure(r,now);runs.delete(r.who);dirty.add('r:'+r.who)
    return {uid:r.who,id:r.id,site:r.site,ride:r.ride,how,pay:R.payFor(R.byId[r.site],r,whole),cars:r.cars,posts:r.posts,share:r.best}
  }
  // The sky's part on a street, from one moment to the next. Gives what those who see it must be told, or null.
  function sky(q,now,dt){
    const {s,g}=q,m=minutes(now),want=R.level(m),busy=on(s.id)
    if(q.night!==nightOf(now)||!q.blade&&Math.abs(want-q.lay)>1){
      const was=q.lay||q.blade;q.night=nightOf(now);q.g=R.laid(s,want);q.lay=want;q.blade=0;q.due=0;dirty.add('s:'+s.id);return was||want?view(s.id):null
    }
    if(want>q.lay){q.lay++;R.fall(s,g);if(q.blade)dirty.add('s:'+s.id);return q.blade?{id:s.id,fall:1,l:q.lay}:{id:s.id,l:q.lay}}
    if(want<q.lay){
      q.lay--;R.thaw(s,g);if(q.blade)dirty.add('s:'+s.id)
      if(!q.lay){q.g=R.bare(s);q.blade=0;return view(s.id)}
      return q.blade?{id:s.id,thaw:1,l:q.lay}:{id:s.id,l:q.lay}
    }
    // A street that was cleared is covered again after a while, sooner when it snows.
    if(!q.blade||busy||!R.isNight(m)||now-q.blade<R.times.clean/(falling(now)>.25?3:1))return null
    q.due+=dt;if(q.due<R.times.layer)return null
    q.due=0;dirty.add('s:'+s.id);if(R.fall(s,g))return {id:s.id,fall:1}
    q.blade=0;q.g=R.laid(s,q.lay);return view(s.id)
  }
  function view(id){const q=streets.get(id),r=on(id);return {id,l:q.lay,...q.blade?{c:G.packed(q.s,q.g.cells),hit:hitsOf(q.g),load:q.g.load||0}:{},by:r?.id||0,n:r?.n||0}}
  return {
    has:R.isRoute,view,rideOf:p=>runs.get(p.uid)?.ride||'',
    you(p){const r=p.uid&&runs.get(p.uid);return r?{id:r.site,ride:r.ride,start:r.start,best:r.best,cars:r.cars,posts:r.posts,pay:R.payFor(R.byId[r.site],r,true)}:null},
    // Seen again after a reconnect or a restart: the round goes on, with the tractor where it was: {ride, at} when the city must have it again.
    look(p,now){const r=p.uid&&runs.get(p.uid);if(!r)return null;r.id=p.id;r.seen=now;const s=R.byId[r.site];return {ride:r.ride,at:r.pose?G.placed(s,r.pose):R.tractorAt(s)}},
    take(p,id,now){
      const q=streets.get(id);if(!q||!p.uid)return {error:'Seda ei saa'}
      const b=R.bossAt(q.s);if(p.ride||p.room!=='city'||Math.hypot(p.x-b.x,p.z-b.z)>R.reach.talk+4)return {error:'Tule lähemale'}
      if(runs.has(p.uid))return {error:'Üks tänav korraga. Lõpeta enne eelmine.'}
      const why=this.why(id,now);if(why)return {error:R.refusals[why]}
      q.g.hit=G.whole(q.s);q.g.load=0;const d=R.done(q.s,q.g),r={who:p.uid,id:p.id,site:id,ride:'oosahk-'+id+'-'+(++serial)+'-'+now%1e6,start:d.share,best:d.share,cars:0,posts:0,at:now,seen:now,pose:null,last:null,n:0}
      runs.set(p.uid,r);q.blade=now;q.due=0;dirty.add('r:'+p.uid);dirty.add('s:'+id);return {did:'take',id,ride:r.ride,at:R.tractorAt(q.s)}
    },
    // Why there is no work on a street now, a word of R.refusals, or ''.
    why(id,now){
      const q=streets.get(id),m=minutes(now);if(!isWinter(now))return 'suvi'
      if(on(id))return 'kinni'
      if(!R.offers(m))return R.isNight(m)?'hiline':'paev'
      return R.done(q.s,q.g).share>.5?'puhas':''
    },
    // A way of poses, each reached from the one before; n: the page's number of it. Gives what the others must hear, or null.
    push(p,list,now,n){
      const r=p.uid&&runs.get(p.uid),q=r&&streets.get(r.site);if(!q||!isWinter(now))return null
      const s=q.s;if(Number.isSafeInteger(n))r.n=n
      if(!Array.isArray(list)||list.length<2||list.length>40||!list.every(o=>G.validPose(s,o)))return null
      const [u,v]=G.local(s,p.x,p.z),last=list.at(-1);if(Math.hypot(last[0]/100-u,last[1]/100-v)>9)return null
      let way=0;for(let i=1;i<list.length;i++)way+=Math.hypot(list[i][0]-list[i-1][0],list[i][1]-list[i-1][1])/100
      if(way>Math.min(5,(now-r.at)/1000)*9+6)return null
      for(let i=1;i<list.length;i++)G.sweep(s,q.g,list[i-1],list[i],R.WIDE)
      r.id=p.id;r.at=r.seen=now;r.pose=last;q.blade=now;q.due=0;Object.assign(r,count(s,q.g));if(now-(r.looked||0)>1000)measure(r,now)
      dirty.add('s:'+s.id);dirty.add('r:'+r.who);return {id:s.id,s:list,by:p.id}
    },
    sum(p){const r=runs.get(p.uid);return r?G.sumOf(streets.get(r.site).g):0},
    // The tractor is back with the foreman.
    back(p,now){
      const r=p.uid&&runs.get(p.uid);if(!r)return null
      const b=R.bossAt(R.byId[r.site]);if(Math.hypot(p.x-b.x,p.z-b.z)>R.reach.back+4)return {error:'Too traktor tagasi'}
      measure(r,now);return {over:end(r,r.best>=R.enough?'valmis':'pooleli',now,true)}
    },
    quit(p,now){const r=p.uid&&runs.get(p.uid);return r?{over:end(r,'pooleli',now)}:null},
    // Once a second: {over: rounds that ended by themselves, told: what each changed street's neighbours hear}.
    tick(now,players){
      const dt=forced.at?Math.min(5000,Math.max(0,now-forced.at)):0,cold=isWinter(now),m=minutes(now),over=[],told=[],here=new Map()
      if(!forced.at)for(const r of runs.values())r.seen=r.at=now // after an update of the server nobody is blamed for the time it took
      forced.at=now
      for(const p of players)if(p.uid)here.set(p.uid,p)
      for(const r of [...runs.values()]){
        const p=here.get(r.who);if(p)r.seen=now
        // A new connection stands at 0, 0 until its page has said where it is, so once far off is not gone yet.
        const off=p&&(p.room!=='city'||G.far(R.byId[r.site],p.x,p.z)>R.reach.far);r.off=off?r.off||now:0
        const how=!cold?'sulas':!R.isNight(m)?'hommik':off&&now-r.off>=R.times.off?'kaugel':now-r.seen>R.times.gone||now-r.at>R.times.idle?'seisis':''
        if(how)over.push(end(r,how,now,how==='hommik'||how==='sulas')) // a street that is clean by then is paid as a whole one
      }
      for(const q of streets.values()){
        if(cold){const t=sky(q,now,dt);if(t)told.push(t)}
        else if(q.lay||q.blade){q.g=R.bare(q.s);q.lay=q.blade=0;dirty.add('s:'+q.s.id);told.push(view(q.s.id))}
      }
      if(dirty.size&&now-saved>10000)save(now)
      return {over,told}
    },
    gone(id){for(const r of runs.values())if(r.id===id)r.id=0},
    rides:()=>new Set([...runs.values()].map(r=>r.ride)),
    // A test server only: {winter, minutes: the city's clock, clear: a street}.
    set(o,now){
      if(!test)return
      if('winter' in o)forced.winter=o.winter??undefined
      if(Number.isFinite(o.minutes)){forced.shift=0;forced.shift=((o.minutes-minutes(now)+1440)%1440)/1440*dayMs}
      if(R.isRoute(o.clear)){const q=streets.get(o.clear);q.blade=0;q.g=R.laid(q.s,q.lay)}
    },
    save,close(){save(Date.now());db.close()}
  }
}
