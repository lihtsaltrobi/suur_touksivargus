// B2011: the parties' and missions' server without a server, for tests/mission*.test.mjs and dev/mission-load.mjs.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {missionBook} from '../server/mission-book.mjs'
import {partyDesk} from '../server/party.mjs'
import {missionEngine} from '../server/mission.mjs'
import {missionField,missionHello,missionTick,missionGone,missionFell} from '../server/msg/mission.mjs'
import {moneyStore} from '../server/money.mjs'
import {healthKeeper} from '../server/health.mjs'
import {next,hear} from '../dev/mission-bot.mjs'
import {missionOf} from '../public/missions.js'

export const T0=Date.UTC(2026,11,24,10)
export function world({path,now=T0,missionOf:of=missionOf,testState=true,ground}={}){
  const dir=path?null:mkdtempSync(join(tmpdir(),'touks-mission-')),file=path||join(dir,'g.sqlite')
  const money=moneyStore(file,{}),book=missionBook(file),leaps=new Map()
  const engine=missionEngine({missionOf:of,answers:(...a)=>g.w.wasteStory?.answers?.(...a),keep:(who,id,o,now)=>book.keep(who,id,o,now),batch:book.batch,...ground&&{ground}})
  const g={pace:+process.env.PACE||7.6,file,money,book,engine,now,players:[]}
  g.w={peers:new Map(),send:(s,m)=>s.got.push(m),money,missionLog:book,missions:engine,quietPerks:new Map(),testState,connOf:p=>{if(!leaps.has(p))leaps.set(p,{});return leaps.get(p)},
    parties:partyDesk({book,pack:o=>engine.pack(o),unpack:(r,o,now)=>engine.unpack(r,o,now)}),health:healthKeeper({mode:'shadow'})}
  let ids=0
  g.join=(name,at={x:0,z:0},dev='')=>{
    const s={id:++ids,got:[]},p={id:s.id,uid:'u-'+name,name,room:'city',x:at.x,y:0,z:at.z,a:0,health:100,active:g.now,dev}
    money.open(p.uid,'tab-aaaaaaaa',g.now);g.w.peers.set(s,p)
    const c={credits:100},me={name,s,p,view:null,party:null,ends:[],errors:[],ups:[],shots:0,hurt:true,bot:true,hp:100,cast:new Map(),said:[]}
    me.ask=(o,gap=0)=>{g.now+=gap;for(const f of ['party','mission','perk'])if(o[f])missionField[f](o,{s,p,now:g.now,c,w:g.w});g.read()}
    me.cash=()=>money.state(p.uid,g.now).cash
    me.quit=()=>{g.w.peers.delete(s);g.players.splice(g.players.indexOf(me),1);missionGone(g.w,p,g.now);g.read()}
    me.die=()=>{if(p.dead)return;p.dead=g.now;me.hp=0;me.saved=missionFell(g.w,p,g.now);g.read()}
    g.players.push(me);missionHello(g.w,s,p,g.now);g.read();return me
  }
  // What a page would do with what it hears.
  g.read=()=>{for(const q of g.players)for(const m of q.s.got.splice(0)){
    if(m.party){if('view' in m.party){q.party=m.party.view;q.asks=m.party.asks}if(m.party.error)q.errors.push(m.party.why)}
    if(m.perk?.book)q.book=m.perk.book
    const o=m.mission
    if(!o)continue
    if('view' in o)q.view=o.view
    if(o.error)q.errors.push(o.why)
    if(o.end)q.ends.push(o.end)
    if(o.cast)hear(q.cast,o.cast)
    if(o.say)q.said.push(o.say)
    if(o.up){q.ups.push(o.up);if(o.up.hp){q.p.dead=0;q.hp=o.up.hp}if(o.up.x!==undefined)Object.assign(q.p,{x:o.up.x,z:o.up.z})}
    if(o.shot?.to===q.p.id&&q.hurt&&!q.p.dead){q.shots++;q.hp-=o.shot.dmg}
  }}
  // ms on, a quarter of a second at a time; who has bot plays.
  g.run=(ms,each,route)=>{for(const end=g.now+ms;g.now<end;){
    g.now+=250
    const mates=new Map(g.players.filter(q=>q.party).map(q=>[q.party.m,q.p]))
    for(const q of [...g.players]){
      if(q.hp<=0&&!q.p.dead)q.die()
      if(!q.bot||!q.view||q.p.dead)continue
      // B2014: aboard the mission's own tram.
      if(q.view.tram&&!q.view.result){q.p.bus=q.view.tram;q.p.stand??={x:0,z:16.6-q.party.m*.85,a:0}}else if(q.p.bus){q.p.bus=q.p.stand=undefined}
      const n=next(q.view,q.party.m,q.p,mates,g.now,q.cast,route,of);q.p.y=n.y??0;q.p.boat=n.boat;q.p.ride=n.ride===true?'Car':n.ride?n.ride:q.p.ride&&n.to?'':q.p.ride
      if(n.to){const d=Math.hypot(n.to.x-q.p.x,n.to.z-q.p.z),k=Math.min(1,(n.ride||n.boat?(n.speed??16)/4:g.pace*(n.slow||1)/4)/d);q.p.speed=n.ride?n.speed??16:0;if(n.face!==undefined)q.p.a=n.face;if(d>(n.near||.5)){q.p.x+=(n.to.x-q.p.x)*k;q.p.z+=(n.to.z-q.p.z)*k;q.p.active=g.now}}
      if(n.cabin!==undefined&&q.p.stand)q.p.stand.z+=Math.max(-.4,Math.min(.4,n.cabin-q.p.stand.z))
      if(n.act)q.ask({mission:{act:n.act}})
    }
    for(const q of g.players)engine.stepped(q.p)
    missionTick(g.w,g.now);g.read()
    if(each?.()===true)return true
  }return false}
  g.close=()=>{money.close();book.close()}
  g.done=()=>{g.close();if(dir)rmSync(dir,{recursive:true,force:true})}
  return g
}
// n players in one party at the start of a mission, which is begun.
export function party(g,n,id='proov',at=missionOf(id).start){
  const all=Array.from({length:n},(_,i)=>g.join('M'+(i+1),{x:at.x+i,z:at.z}))
  for(const q of all.slice(1)){all[0].ask({party:{invite:q.p.id}},1600);q.ask({party:{yes:q.asks[0].id}},300)}
  if(id)all[0].ask({mission:{start:id}},400)
  return all
}
