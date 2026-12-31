// B2324: the smugglers' markets (public/turg-rules.js) as the server keeps them: one price for everybody, pushed by what is bought and
// sold, and what each player carries, has in a car's boot and in the hiding place. A row a player in the graffiti database. Where a player
// is, how far they have driven and whether they jumped is seen from their own snapshots. The way between a page and this: server/msg/turg.mjs.
// Money: what is paid leaves the purse for the store `goods` ('goods-put'); a sale brings that part back ('goods-back') and what is over
// it is an earning ('salakaup') under the caps of earn-rules.js. What is lost on the way stays lost.
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {migrate} from './migrate.mjs'
import * as T from '../public/turg-rules.js'
import {spots} from '../public/turg-places.js'

const {G,M}=T,clean=o=>{const b={};for(const g of G){const q=o?.[g];if(q&&Number.isInteger(q.n)&&q.n>0&&Number.isFinite(q.paid))b[g]={n:q.n,paid:Math.max(0,Math.round(q.paid))}}return b}
const pour=(from,to)=>{for(const g of G)if(from[g]){const {n,paid}=from[g];T.put(to,g,n,paid);delete from[g]}}
export const FAST=140,SLACK=350 // m/s a player can honestly move, and what a late look may add: more is a jump, and goods do not jump
export function turgKeeper(path=':memory:',{seed}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'turg',['CREATE TABLE IF NOT EXISTS turg_player(who TEXT PRIMARY KEY, data TEXT NOT NULL) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS turg_state(k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID'])
  const get=db.prepare('SELECT data FROM turg_player WHERE who=?'),put=db.prepare('INSERT INTO turg_player(who,data) VALUES (?,?) ON CONFLICT(who) DO UPDATE SET data=excluded.data')
  const kept=db.prepare('SELECT v FROM turg_state WHERE k=?'),keep=db.prepare('INSERT INTO turg_state(k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v')
  if(!kept.get('seed'))keep.run('seed',seed||randomBytes(9).toString('hex'))
  const S=kept.get('seed').v,push=new Map(Object.entries(JSON.parse(kept.get('push')?.v||'{}'))),all=new Map(),dirty=new Set();let moved=false,saved=0
  const of=who=>{let d=all.get(who);if(!d){let o={};try{o=JSON.parse(get.get(who)?.data||'{}')}catch{}
    d={room:Object.hasOwn(T.rooms,o.room)?o.room:'taskud',bag:clean(o.bag),boot:o.boot?.id?{id:String(o.boot.id),type:String(o.boot.type||''),bag:clean(o.boot.bag)}:null,hid:clean(o.hid),left:M.includes(o.left?.m)?{m:o.left.m,bag:clean(o.left.bag)}:null,from:M.includes(o.from)?o.from:'kopli',
      way:+o.way||0,due:+o.due||0,met:o.met|0,meet:T.meetings[o.meet]?o.meet:'',chase:+o.chase||0,pos:o.pos||null,seen:o.seen&&typeof o.seen==='object'?o.seen:{},runs:o.runs|0,gain:+o.gain||0,t:0};all.set(who,d)}return d}
  const mark=who=>dirty.add(who)
  const pushOf=(m,g,now)=>{const q=push.get(m+':'+g);return q?T.fade(q[0],now-q[1]):0}
  const carrying=d=>T.size(d.bag)+(d.boot?T.size(d.boot.bag):0)
  const spotAt=p=>p.room==='city'&&!p.ride&&!p.seat?M.find(m=>spots[m]&&Math.hypot(p.x-spots[m].x,p.z-spots[m].z)<=T.REACH+2)||'':''
  const prices=(m,now)=>Object.fromEntries(G.map(g=>{const mid=T.middle(S,now,m,g),v=pushOf(m,g,now);return [g,[T.one(mid,v,g,true),T.one(mid,v,g,false),Math.round(mid*1000)/1000,Math.round(v*1e4)/1e4]]}))
  const newWay=d=>{d.way=0;d.due=T.wayTo(Math.random(),carryBag(d),d.met)}
  const carryBag=d=>{if(!d.boot)return d.bag;const b=clean(d.bag);for(const g of G)if(d.boot.bag[g])T.put(b,g,d.boot.bag[g].n,d.boot.bag[g].paid);return b}
  const loseShare=(d,part)=>{for(const bag of [d.bag,d.boot?.bag])if(bag)for(const g of G)if(bag[g])T.take(bag,g,Math.ceil(bag[g].n*part))}
  const bootNear=(d,car)=>!!d.boot&&car?.id===d.boot.id
  function free(d,car){return T.rooms[d.room].room-T.size(d.bag)+(car&&(!d.boot||d.boot.id===car.id||!T.size(d.boot.bag))?T.trunk-(bootNear(d,car)?T.size(d.boot.bag):0):0)}
  let fameOf=null
  const k={
    seed:S,of,
    known(fn){fameOf=fn}, // B2119: the reputation where a player stands
    view(p,now,car){
      const d=of(p.uid),m=spotAt(p)
      if(m)d.seen[m]={t:now,p:Object.fromEntries(Object.entries(prices(m,now)).map(([g,q])=>[g,q[1]]))}
      return {room:d.room,bag:d.bag,boot:d.boot&&T.size(d.boot.bag)?{...d.boot,near:bootNear(d,car)}:null,hid:d.hid,left:d.left,meet:d.meet?{k:d.meet,cost:d.meet==='konkurent'?T.share(carryBag(d),.07):0}:null,runs:d.runs,gain:Math.round(d.gain),seen:d.seen,
        car:!!car,free:free(d,car),said:T.rumour(S,now).map(q=>({m:q.m,g:q.g,e:q.e,in:Math.max(0,q.k*T.EVENT-now)})),...m&&{at:m,market:prices(m,now)}}
    },
    // car: the one that stands by the player, {id, type}, or null (server/msg/turg.mjs looks for it).
    buy(p,g,n,now,money,car){
      const d=of(p.uid),m=spotAt(p);if(!m||!Object.hasOwn(T.goods,g))return {error:'Mine müüja juurde'}
      if(d.meet)return {error:'Enne vasta'}
      const mid=T.middle(S,now,m,g),v=pushOf(m,g,now),many=Math.min(200,Math.floor(n)||0,Math.floor(free(d,car)/T.goods[g].size));if(many<1)return {error:'Rohkem ei mahu'}
      const cost=T.sum(mid,v,g,many,true),st=money.adjust(p.uid,-cost,now,'cash','bourse','goods-put');if(!st)return {error:'Taskus ei ole nii palju'}
      const was=carrying(d),own=Math.min(many,Math.floor((T.rooms[d.room].room-T.size(d.bag))/T.goods[g].size)),per=Math.round(cost*own/many)
      if(own>0)T.put(d.bag,g,own,per)
      if(many>own){if(!d.boot||d.boot.id!==car.id)d.boot={id:car.id,type:car.type,bag:{}};T.put(d.boot.bag,g,many-own,cost-per)}
      push.set(m+':'+g,[T.pushed(v,g,many,true),now]);moved=true;d.from=m;if(!was)d.met=0;newWay(d);mark(p.uid)
      return {did:'ost',g,n:many,sum:cost,state:st}
    },
    sell(p,g,n,now,money,car,by=1){
      const d=of(p.uid),m=spotAt(p);if(!m||!Object.hasOwn(T.goods,g))return {error:'Mine müüja juurde'}
      if(d.meet)return {error:'Enne vasta'}
      const near=bootNear(d,car),have=(d.bag[g]?.n||0)+(near?d.boot.bag[g]?.n||0:0),many=Math.min(have,Math.floor(n)||0);if(many<1)return {error:d.boot?.bag[g]?'Kaup on auto pagasnikus. Too auto siia':'Sul ei ole seda'}
      const mid=T.middle(S,now,m,g),v=pushOf(m,g,now),got=Math.floor(T.sum(mid,v,g,many,false)*by),trial=clean(d.bag),b2=near?clean(d.boot.bag):{},own=Math.min(many,trial[g]?.n||0)
      const paid=T.take(trial,g,own)+(many>own?T.take(b2,g,many-own):0),gain=got-paid
      if(gain>0&&money.room(p.uid,gain,now,'salakaup')<gain)return {error:'Müüjal on raha otsas. Tule hiljem tagasi'}
      let st=null;const back=Math.min(got,paid)
      if(back>0){st=money.adjust(p.uid,back,now,'cash','bourse','goods-back');if(!st)return {error:'Praegu ei saa'}}
      if(gain>0)st=money.earn(p.uid,gain,now,'salakaup')||st
      d.bag=trial;if(near)d.boot.bag=b2;if(d.boot&&!T.size(d.boot.bag))d.boot=null
      push.set(m+':'+g,[T.pushed(v,g,many,false),now]);moved=true;d.runs++;d.gain+=gain;mark(p.uid)
      return {did:'muuk',g,n:many,sum:got,gain,state:st}
    },
    room(p,id,now,money){
      const d=of(p.uid),q=Object.hasOwn(T.rooms,id)?T.rooms[id]:null;if(!spotAt(p)||!q||q.room<=T.rooms[d.room].room)return {error:'Seda ei saa'}
      const st=money.adjust(p.uid,-q.cost,now,'cash','bourse','gear');if(!st)return {error:'Taskus ei ole nii palju'}
      d.room=id;mark(p.uid);return {did:'ruum',id,state:st}
    },
    // The hiding place at the Kopli market: n above 0 puts away, below takes back.
    hide(p,g,n){
      const d=of(p.uid);if(spotAt(p)!=='kopli'||!Object.hasOwn(T.goods,g)||!Number.isFinite(n))return {error:'Peidik on Koplis'}
      const z=T.goods[g].size,many=n>0?Math.min(Math.floor(n),d.bag[g]?.n||0,Math.floor((T.HIDE-T.size(d.hid))/z)):Math.min(Math.floor(-n),d.hid[g]?.n||0,Math.floor((T.rooms[d.room].room-T.size(d.bag))/z));if(many<1)return {error:'Ei mahu'}
      const [a,b]=n>0?[d.bag,d.hid]:[d.hid,d.bag];T.put(b,g,many,T.take(a,g,many));if(n<0&&!d.due)newWay(d);mark(p.uid);return {did:n>0?'peitsid':'votsid',g,n:many}
    },
    // What was left behind by a jump waits where it was bought.
    fetch(p){
      const d=of(p.uid),m=spotAt(p);if(!d.left||d.left.m!==m)return {error:'Siin ei oota sind midagi'}
      let n=0;for(const g of G){const q=d.left.bag[g],can=Math.min(q?.n||0,Math.floor((T.rooms[d.room].room-T.size(d.bag))/T.goods[g].size));if(can>0){T.put(d.bag,g,can,T.take(d.left.bag,g,can));n+=can}}
      if(!T.size(d.left.bag))d.left=null;if(!n)return {error:'Ei mahu'};d.from=m;d.met=0;newWay(d);mark(p.uid);return {did:'tagasi',n}
    },
    answer(p,how,now,money){
      const d=of(p.uid);if(!d.meet||!T.meetings[d.meet].includes(how))return null
      const what=d.meet,all_=carryBag(d),r=T.ending(what,how,Math.random(),all_),fine=r.fine?money.fine(p.uid,r.fine,now,'fine'):null
      if(r.lose)loseShare(d,r.lose);if(r.wanted)d.chase=now;d.meet='';d.met++;newWay(d);if(d.boot&&!T.size(d.boot.bag))d.boot=null;mark(p.uid)
      return {did:'vastus',k:what,end:r.end,...r.wanted&&{wanted:true},...fine?.took&&{fine:fine.took},state:fine?.state}
    },
    // The police have caught them, for whatever: the goods go too.
    caught(who){const d=all.get(who);if(!d||!T.size(d.bag))return false;d.bag={};d.meet='';d.chase=0;mark(who);return true},
    // Once a second for everybody in the city: how far they came, whether they jumped, whether a meeting is due. [{who, did}]
    tick(now,players,cars){
      const out=[]
      for(const p of players){
        if(!p.uid)continue;const d=all.get(p.uid)||(get.get(p.uid)?of(p.uid):null);if(!d)continue
        const has=carrying(d)>0,was=d.pos,dt=d.t?Math.min(20,(now-d.t)/1000):0;d.pos={x:Math.round(p.x),z:Math.round(p.z)};d.t=now
        if(!has||!was)continue
        const l=Math.hypot(p.x-was.x,p.z-was.z)
        if(l>FAST*dt+SLACK){
          const left=d.left?.m===d.from?d.left:{m:d.from,bag:d.left?.bag||{}};if(T.size(d.bag))pour(d.bag,left.bag);d.left=T.size(left.bag)?left:null;d.meet='';mark(p.uid)
          if(d.left)out.push({who:p.uid,did:'maha',m:d.from});continue
        }
        if(d.boot&&T.size(d.boot.bag)&&cars&&!cars.has(d.boot.id)){d.boot=null;mark(p.uid);out.push({who:p.uid,did:'auto-kadus'});continue}
        if(d.meet)continue
        if(l>.5){d.way+=l;dirty.add(p.uid)}
        if(d.due&&d.way>=d.due&&!spotAt(p)&&!(p.y>60)&&(p.speed||0)<70){d.meet=T.pickMeeting(Math.random(),carryBag(d),fameOf?.(p,now));mark(p.uid);out.push({who:p.uid,did:'kohtumine'})}
      }
      if(now-saved>10e3)k.save(now)
      return out
    },
    save(now=0){saved=now;for(const who of dirty){const {t:_,...d}=all.get(who);put.run(who,JSON.stringify(d))}dirty.clear();if(moved){keep.run('push',JSON.stringify(Object.fromEntries(push)));moved=false}},
    set(who,o){const d=of(who);for(const q of ['room','way','due','meet','met','from'])if(o[q]!==undefined)d[q]=o[q];if(o.bag)d.bag=clean(o.bag);mark(who)},
    close(){k.save();db.close()}
  }
  return k
}
