// B2106: the ground the clearing firms work on (public/plough-ground-rules.js), one for everybody. The page moves the snow at once and says
// how the blade went; here it is done again on the server's own copy, from a machine that the server knows to be there, and only this counts
// when the place is handed over. What a clean place brings is the firm's business (server/business.mjs, plough-rules.js handOver). The places
// somebody has worked on are kept in the graffiti database, so an update in the middle loses nobody's work.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import * as G from '../public/plough-ground-rules.js'
import {R,MINE,rates,begins,handOver,leaves,doneOf,jobAt} from '../public/plough-rules.js'

export const idle=4*60e3,clean=10*60e3 // a place nobody works on any more is free for the next; a clean one stays so before another firm's job may cover it
export const rideOf=(k,m)=>'sahk-'+k+'-'+m
export const ofRide=id=>{const q=/^sahk-(\d{1,9})-(\d{1,6})$/.exec(id||'');return q&&{k:+q[1],m:+q[2]}}
export const wideOf=(b,m)=>R.machines[m.type].wide+(b.kit.includes('lai')?rates.lai.wide:0)

export function ploughKeeper(path=':memory:',firm){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'plough',['CREATE TABLE IF NOT EXISTS plough_place(id TEXT PRIMARY KEY, data TEXT NOT NULL)'])
  const put=db.prepare('INSERT INTO plough_place(id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data'),drop=db.prepare('DELETE FROM plough_place WHERE id=?')
  const now_=new Map(),dirty=new Set();let saved=0 // id -> {who, pid, wide, k, a, g, last: the pose, at, done}
  for(const r of db.prepare('SELECT id,data FROM plough_place').all())try{
    const o=JSON.parse(r.data),s=G.byId[r.id],cells=s&&G.unpack(o.c,G.cells(s))
    if(cells&&typeof o.who==='string')now_.set(r.id,{who:o.who,pid:0,wide:+o.wide||1.35,k:String(o.k),a:+o.a||1,g:{cells,hit:o.hit|0},last:null,at:+o.at||0,done:+o.done||0})
  }catch{}
  function save(now){
    saved=now
    for(const id of dirty){const q=now_.get(id);if(!q)drop.run(id);else put.run(id,JSON.stringify({who:q.who,wide:q.wide,k:q.k,a:q.a,c:G.pack(q.g.cells),hit:q.g.hit,at:q.at,done:q.done}))}
    dirty.clear()
  }
  const free=(q,uid,now)=>!q||q.who===uid||(q.done?now-q.done>clean:now-q.at>idle)
  return {
    view(id){const q=now_.get(id);return q?{id,k:q.k,a:q.a,c:G.pack(q.g.cells),hit:q.g.hit,by:q.pid,n:q.n||0,done:!!q.done}:{id}},
    // The blade goes down on a place: whose job is it, and what lies there now. mine: {k, m} of the machine the player drives. Gives {error} or the place.
    open(p,id,mine,now){
      const q=now_.get(id)
      if(q&&q.who===p.uid&&!q.done){q.pid=p.id;return {q}}
      if(!free(q,p.uid,now))return {error:q.done?'Siin on äsja puhtaks lükatud':'Siin lükkab praegu keegi teine'}
      let j=null,wide=0
      const r=firm.does(p.uid,b=>{const m=b.machines.find(m=>m.i===mine.m);if(!m||b.mine?.m!==m.i)return null;wide=wideOf(b,m);j=begins(b,id,now);return j},now)
      if(!r||!j)return {error:'Siin sind keegi ei oota'}
      const g=G.partly(G.byId[id],j.a,doneOf(j)),o={who:p.uid,pid:p.id,wide,k:j.k,a:j.a,g:{cells:g.cells,hit:0},last:null,at:now,done:0,n:0}
      now_.set(id,o);dirty.add(id);return {q:o,fresh:true}
    },
    // A way of poses, each reached from the one before; n: the page's number of it, told back with the ground. Gives what the others must hear, or null.
    push(p,id,list,now,n){
      const s=G.byId[id],q=now_.get(id);if(!q||q.who!==p.uid||q.done)return null
      if(Number.isSafeInteger(n))q.n=n
      if(!Array.isArray(list)||list.length<2||list.length>40||!list.every(o=>G.validPose(s,o)))return null
      const [u,v]=G.local(s,p.x,p.z),end=list.at(-1);if(Math.hypot(end[0]/100-u,end[1]/100-v)>9)return null
      let way=0;for(let i=1;i<list.length;i++)way+=Math.hypot(list[i][0]-list[i-1][0],list[i][1]-list[i-1][1])/100
      if(way>Math.min(5,(now-q.at)/1000)*13+5)return null
      for(let i=1;i<list.length;i++)G.sweep(s,q.g,list[i-1],list[i],q.wide)
      q.at=now;q.pid=p.id;dirty.add(id);return {id,s:list,w:q.wide,by:p.id}
    },
    sum:id=>{const q=now_.get(id);return q?G.sumOf(q.g):0},
    // Handed over: what counts is the ground here.
    hand(p,id,now){
      const s=G.byId[id],q=now_.get(id);if(!q||q.who!==p.uid||q.done)return {error:'Lükka enne'}
      const how=G.result(s,q.g),r=firm.does(p.uid,(b,note)=>handOver(b,id,how,now,note),now)
      if(!r)return {error:'Sul ei ole äri'}
      if(r.error)return r
      q.done=now;q.pid=0;dirty.add(id);return {...r,id,share:how.share,blocked:how.blocked,hits:how.hits}
    },
    // Once in a while: a place left half done goes back to the staff, a clean one that is covered anew is as it falls.
    tick(now){
      const gone=[]
      for(const [id,q] of now_){
        if(!q.done&&now-q.at>idle){const b=firm.has(q.who)&&firm.view(q.who,now);if(b&&jobAt(b,id)?.who===MINE)firm.does(q.who,b=>{leaves(b,id);return {ok:true}},now)}
        if(now-(q.done||q.at)>(q.done?6*36e5:36e5)){now_.delete(id);dirty.add(id);gone.push(id)}
      }
      if(dirty.size&&now-saved>10000)save(now)
      return gone
    },
    gone(pid){for(const q of now_.values())if(q.pid===pid)q.pid=0},
    clear(id){if(now_.delete(id))dirty.add(id)},
    save,close(){save(Date.now());db.close()}
  }
}
