// B883: the bonfire festival Kevadtuli on Stroomi rand (public/kevadtuli-rules.js). Its phases come from the clock; the
// server keeps what the players change: the wood on the shared stack, who lit it, who carries what and who is in the
// ring. It judges each wish by its own copy of the player and pays each identity once for a fire. The running fire and
// the load in a player's arms are stored, so an update in the middle loses nobody's wood or pay. Shares the graffiti
// database file, so the nightly backup takes it along.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {at,from,kinds,near,payOf,pointsOf,dayOf,pay,seats,site,mayTake,mayBuy,mayBring,mayLight,mayDance} from '../public/kevadtuli-rules.js'

const slack=near.slack
// shops: the hardware shops [{id,x,z}]. Everything takes the time in ms; shift moves the festival's clock (a test server).
export function fireKeeper(path=':memory:',{shops=[]}={}){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'kevadtuli',[`
    CREATE TABLE IF NOT EXISTS kevadtuli_fire(id INTEGER PRIMARY KEY, data TEXT NOT NULL, paid INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS kevadtuli_who(who TEXT PRIMARY KEY, load TEXT NOT NULL DEFAULT '', fire INTEGER NOT NULL DEFAULT 0,
      fires INTEGER NOT NULL DEFAULT 0, wood INTEGER NOT NULL DEFAULT 0, day INTEGER NOT NULL DEFAULT 0, today INTEGER NOT NULL DEFAULT 0)`])
  const getWho=db.prepare('SELECT load,fire,fires,wood,day,today FROM kevadtuli_who WHERE who=?')
  const putWho=db.prepare(`INSERT INTO kevadtuli_who(who,load,fire,fires,wood,day,today) VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(who) DO UPDATE SET load=excluded.load,fire=excluded.fire,fires=excluded.fires,wood=excluded.wood,day=excluded.day,today=excluded.today`)
  const putFire=db.prepare('INSERT INTO kevadtuli_fire(id,data,paid) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,paid=excluded.paid')
  const oldFires=db.prepare('DELETE FROM kevadtuli_fire WHERE paid=1 AND id<?')
  const save=f=>putFire.run(f.id,JSON.stringify({wood:f.wood,by:f.by,who:f.who}),f.paid?1:0)
  const person=uid=>({load:'',fire:0,fires:0,wood:0,day:0,today:0,...uid&&getWho.get(uid)})
  const keep=(uid,q)=>putWho.run(uid,q.load,q.fire,q.fires,q.wood,q.day,q.today)
  const read=r=>{try{const o=JSON.parse(r.data);return {id:r.id,wood:o.wood||0,by:o.by||'',who:o.who||{},paid:!!r.paid}}catch{return null}}
  const last=db.prepare('SELECT id,data,paid FROM kevadtuli_fire ORDER BY id DESC LIMIT 1').get()
  let fire=last?read(last):null,shift=0,ring=[],carry=new Map(),dirty=false,ticked=0,saved=0
  const clock=now=>at(now+shift)
  // The running fire; one before it that was never settled (the server was down at its end) is settled by tick().
  const current=c=>{if(!fire||fire.paid&&fire.id!==c.id)fire={id:c.id,wood:0,by:'',who:{},paid:false};return fire.id===c.id?fire:null}
  // An armful from the pile belongs to its own fire; pallets that were paid for wait for the next one.
  const loadOf=(q,c)=>q.load==='small'&&q.fire!==c.id?'':q.load
  const mineOf=(p,c)=>{const q=person(p.uid),m=fire?.id===c.id?fire.who[p.uid]:null;return {small:0,big:0,dance:0,...m,load:loadOf(q,c)}}
  const book=(p,c)=>{const f=current(c);return f&&(f.who[p.uid]??={small:0,big:0,dance:0})}
  const you=(p,c)=>{const q=person(p.uid),m=mineOf(p,c);return {load:m.load,small:m.small,big:m.big,dance:Math.floor(m.dance),fires:q.fires,wood:q.wood}}
  const atShop=p=>p.room?.startsWith?.('place-')?shops.some(s=>'place-'+s.id===p.room):p.room==='city'&&shops.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<30)
  function hold(p,load,c){const q=person(p.uid);q.load=load;q.fire=c.id;keep(p.uid,q);if(load)carry.set(p.id,load);else carry.delete(p.id);dirty=true}
  // An empty place in the middle stays, so nobody else is moved.
  function leave(i){if(i<0)return;ring[i]=0;while(ring.length&&!ring.at(-1))ring.pop();dirty=true}
  return {
    view(now){
      const c=clock(now),f=fire?.id===c.id?fire:null
      return {id:c.id,wood:f?.wood||0,by:f?.by||'',ring:[...ring],carry:Object.fromEntries(carry),...shift&&{shift}}
    },
    you:(p,now)=>you(p,clock(now)),
    // Seen again after a reconnect: what they carried is in their arms again.
    look(p,now){const c=clock(now),l=p.uid?mineOf(p,c).load:'';if(l&&carry.get(p.id)!==l){carry.set(p.id,l);dirty=true}return {}},
    take(p,now){
      const c=clock(now),error=mayTake(p,c,mineOf(p,c),slack)
      if(error||!current(c))return {error:error||'Oota hetk'}
      hold(p,'small',c);return {did:'take'}
    },
    // charge(euros) takes the money and says whether it did.
    buy(p,now,charge){
      const c=clock(now),error=!atShop(p)?'Mine rauapoodi':mayBuy(c,mineOf(p,c))
      if(error)return {error}
      if(!charge(kinds.big.price))return {error:'Raha ei jätku'}
      hold(p,'big',c);return {did:'buy'}
    },
    bring(p,now){
      const c=clock(now),mine=mineOf(p,c),error=mayBring(p,c,mine,slack),b=error?null:book(p,c)
      if(!b)return {error:error||'Oota hetk'}
      const kind=mine.load,n=kinds[kind].points
      b[kind]++;fire.wood+=n;save(fire);hold(p,'',c)
      return {did:'bring',n}
    },
    light(p,now){
      const c=clock(now),error=mayLight(p,c,mineOf(p,c),fire?.id===c.id?fire.by:'',slack)
      if(error||!current(c))return {error:error||'Oota hetk'}
      fire.by=p.name||'Keegi';dirty=true;save(fire);return {did:'light'}
    },
    dance(p,now,join){
      const c=clock(now),i=ring.indexOf(p.id)
      if(!join){leave(i);return {did:'leave'}}
      if(i>=0)return {did:'dance'}
      const error=mayDance(p,c,ring.filter(Boolean).length,slack)
      if(error||!book(p,c))return {error:error||'Oota hetk'}
      // A free place keeps the others where they are.
      const free=ring.indexOf(0);if(free>=0)ring[free]=p.id;else ring.push(p.id)
      dirty=true;return {did:'dance'}
    },
    // About twice a second with everybody online. Returns {view: tell everybody, paid: [{uid,pay,points,dance}]}.
    tick(now,players){
      const c=clock(now),dt=Math.min(1.5,Math.max(0,(now-ticked)/1000)),paid=[]
      ticked=now
      if(ring.length||carry.size){
        const by=new Map();for(const p of players)by.set(p.id,p)
        for(let i=0;i<ring.length;i++){
          const p=by.get(ring[i])
          if(!ring[i])continue
          if(c.phase!=='burn'||!p||p.room!=='city'||p.ride||p.dead>0||Math.hypot(p.x-site.x,p.z-site.z)>near.ring+slack){ring[i]=0;dirty=true}
          else if(p.uid){const b=book(p,c);if(b)b.dance+=dt}
        }
        while(ring.length&&!ring.at(-1))ring.pop()
        for(const [id,l] of carry){const p=by.get(id);if(!p||l==='small'&&(c.phase==='rest'||c.phase==='embers')){carry.delete(id);dirty=true}}
      }
      if(fire&&!fire.paid&&(fire.id!==c.id||c.t>=from.embers)){
        const day=dayOf(now)
        for(const [uid,m] of Object.entries(fire.who)){
          const points=pointsOf(m),danced=m.dance>=pay.danced
          if(!points&&!danced)continue
          const q=person(uid),today=q.day===day?q.today:0,euros=today<pay.aDay?payOf(m):0
          q.fires++;q.wood+=points;q.day=day;q.today=today+1;keep(uid,q)
          paid.push({uid,pay:euros,points,dance:danced})
        }
        fire.paid=true;save(fire);oldFires.run(c.id-7*86400);dirty=true
      }else if(fire&&!fire.paid&&c.phase==='burn'&&now-saved>10000){saved=now;save(fire)}
      const view=dirty?this.view(now):null
      dirty=false
      return {view,paid}
    },
    gone(id){leave(ring.indexOf(id));if(carry.delete(id))dirty=true},
    // A test server's clock: the festival as if ms had passed.
    move(ms){shift=ms;dirty=true},
    get shift(){return shift},
    close:()=>db.close()
  }
}
