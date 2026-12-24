// B1941: the match of Klotsisõda, kept by the server (public/plugins/blocks/rules.js). The blocks, the falls, the points and
// the computer's player are all here; a page says only which key was pressed and where its player stands. One match for
// everybody in the room: two teams, and the computer (server/blocks-bot.mjs) plays for a team that has nobody.
import * as R from '../public/plugins/blocks/rules.js'
import {brain} from './blocks-bot.mjs'

// fast: m/s no player reaches (with a spare for the network); air: ms anybody can be over water without a floor.
const fast=12.5,spare=5,air=1500
export const BOT=-1

// A match by itself, without sockets: bodies are {id,team,x,y,z,a} read at every tick. on(event) hears what happens:
// {point:team,by}, {over:team}, {down:id,why,by}.
export function match({rnd=Math.random,on=()=>{}}={}){
  const m={blocks:R.fresh(),dry:0,phase:'idle',until:0,since:0,score:[0,0],round:0,people:new Map(),rev:0,winner:null}
  const changed=()=>{m.rev++}
  const person=b=>m.people.get(b.id)
  function start(now){
    m.blocks=R.fresh();m.dry=0;m.round++;m.phase='ready';m.until=now+R.time.ready;m.since=m.until
    for(const q of m.people.values())Object.assign(q,{out:0,why:'',carry:null,at:null,over:0,next:0,act:0,bank:spare})
    for(const q of m.people.values())if(q.home)q.home()
    changed()
  }
  function drop(q,now){
    const i=q.carry;q.carry=null
    if(i!=null)away(m.blocks[i],now)
  }
  // Off the field for a moment; it comes back on the bank with fewer blocks.
  function away(b,now){Object.assign(b,{h:-2,by:0,s:null,back:now+R.time.back})}
  function comeBack(b){
    const count=t=>m.blocks.filter(q=>q!==b&&R.lies(q)&&q.h>=0&&R.side(t)*R.cellZ(q.r)>0).length,t=count(0)<=count(1)?0:1
    const free=R.spots.slice(t*6,t*6+6).filter(([c,r])=>!R.at(m.blocks,c,r,0)&&![...m.people.values()].some(q=>q.body&&R.colOf(q.body.x)===c&&R.rowOf(q.body.z)===r))
    if(!free.length)return false
    const [c,r]=free[Math.floor(rnd()*free.length)]
    Object.assign(b,{c,r,h:0,by:0,s:null,back:0});return true
  }
  function down(q,why,now,by){
    if(q.out||m.phase!=='play')return
    q.out=now+R.time.out;q.why=why;drop(q,now);changed();on({down:q.id,why,by})
  }
  function point(team,by,now){
    m.score[team]++;m.last=team;m.phase='point';m.until=now+R.time.point
    const over=m.score[team]>=R.GOAL
    if(over){m.phase='over';m.winner=team;m.until=now+R.time.over}
    changed();on({point:team,by,took:now-m.since});if(over)on({over:team})
  }
  const free=(q,now)=>m.phase==='play'&&!q.out&&now>=q.act
  // Somebody but q stands in cell c,r (low enough to be in the way).
  const stood=(c,r,q)=>[...m.people.values()].some(o=>o!==q&&!o.out&&o.body&&o.body.y<1.2&&R.colOf(o.body.x)===c&&R.rowOf(o.body.z)===r)
  return Object.assign(m,{
    add(id,team,more={}){m.people.set(id,{id,team,out:0,why:'',carry:null,at:null,over:0,next:0,act:0,bank:spare,body:null,...more});changed()},
    remove(id,now){const q=m.people.get(id);if(!q)return;drop(q,now);m.people.delete(id);changed()},
    reset(now){m.score=[0,0];m.round=0;m.winner=null;start(now)},
    start,
    body:(id,b)=>{const q=person({id});if(q)q.body=b},
    fell:(id,now)=>{const q=person({id});if(q&&q.body&&R.wet(R.rowOf(q.body.z),m.dry))down(q,'water',now)},
    // F: take the block ahead or put the carried one down. Returns what was done.
    lift(id,now){
      const q=person({id}),p=q?.body
      if(!p||!free(q,now))return ''
      if(q.carry!=null){
        const [c,r]=R.cellAhead(p),h=R.room(m.blocks,c,r,m.dry)
        if(h===null||h===0&&stood(c,r,q))return ''
        Object.assign(m.blocks[q.carry],{c,r,h,by:0,s:null});q.carry=null;q.act=now+R.time.act;changed();return h<0?'bridge':h?'wall':'put'
      }
      const b=R.handy(m.blocks,p)
      if(!b||!R.near(p,b.c,b.r)||b.h===-1&&stood(b.c,b.r))return ''
      b.by=id;q.carry=b.i;q.act=now+R.time.act;changed();return 'took'
    },
    // E: shove the block ahead (or the carried one) along the floor, or push a block of a bridge away.
    shove(id,now){
      const q=person({id}),p=q?.body
      if(!p||!free(q,now))return ''
      const dir=R.facing(p.a),here=[R.colOf(p.x),R.rowOf(p.z)]
      let b=q.carry!=null?m.blocks[q.carry]:R.handy(m.blocks,p)
      if(!b)return ''
      if(q.carry!=null){
        const go=R.way(m.blocks,...here,dir,m.dry,b)
        if(!go.n)return ''
        q.carry=null;b.by=0;return slideOff(q,b,here,go,now)
      }
      if(!R.near(p,b.c,b.r))return ''
      if(b.h===-1){
        if(now<q.next)return ''
        q.next=now+R.time.kick;q.act=now+R.time.act;away(b,now);changed();return 'kick'
      }
      const go=R.way(m.blocks,b.c,b.r,dir,m.dry,b)
      if(b.h===1){ // the upper one slides off onto the floor
        if(!go.n)return ''
      }else if(!go.n)return ''
      return slideOff(q,b,[b.c,b.r],go,now)
    },
    tick(now){
      if(m.phase==='idle')return
      if(m.phase==='ready'&&now>=m.until){m.phase='play';m.since=now;changed()}
      if(m.phase==='point'&&now>=m.until)start(now)
      if(m.phase!=='play')return
      for(let n=m.dry;n<R.time.limit.length;n++)if(now-m.since>=R.time.limit[n]){
        // Blocks of the rows that dry are no bridge any more.
        m.dry=n+1;for(const b of m.blocks)if(b.h===-1&&!R.wet(b.r,m.dry))away(b,now)
        changed()
      }
      for(const b of m.blocks){
        if(b.h===-2&&b.back&&now>=b.back){if(comeBack(b))changed();else b.back=now+400}
        const s=b.s
        if(!s)continue
        // Who stands in the way of a shoved block goes down.
        const f=Math.min(1,(now-s.t)/s.ms),x=R.cellX(s.c)+(R.cellX(b.c)-R.cellX(s.c))*f,z=R.cellZ(s.r)+(R.cellZ(b.r)-R.cellZ(s.r))*f
        for(const q of m.people.values()){
          const p=q.body
          if(!p||q.out||q.id===s.by||p.y>1.1)continue
          const x0=s.x??x,z0=s.z??z,k=Math.max(0,Math.min(1,((p.x-x0)*(x-x0)+(p.z-z0)*(z-z0))/((x-x0)**2+(z-z0)**2||1)))
          if(Math.abs(p.x-x0-(x-x0)*k)<R.S/2+.32&&Math.abs(p.z-z0-(z-z0)*k)<R.S/2+.32&&q.team!==s.team)down(q,'hit',now,s.by)
        }
        s.x=x;s.z=z
        if(f>=1){b.s=null;changed()}
      }
      for(const q of m.people.values()){
        const p=q.body
        if(!p)continue
        if(q.out){if(now>=q.out){q.out=0;q.why='';q.at=null;q.over=0;q.bank=spare;q.grace=now+700;q.home?.();changed()}continue}
        // Just sent home: the old place may still come in for a moment.
        if(q.grace&&now<q.grace&&R.side(q.team)*p.z<6)continue
        // Nobody gets anywhere faster than legs carry.
        if(q.at){
          const d=Math.hypot(p.x-q.at.x,p.z-q.at.z)
          q.bank=Math.min(spare,q.bank+fast*(now-q.at.t)/1000)-d
          if(q.bank<0){q.bank=spare;q.at={x:p.x,z:p.z,t:now};down(q,'leap',now);continue}
        }
        q.at={x:p.x,z:p.z,t:now}
        const c=R.colOf(p.x),r=R.rowOf(p.z)
        if(R.floorAt(m.blocks,c,r,m.dry)||!R.within(c,r))q.over=0
        else q.over||=now
        if(R.sinks(m.blocks,p.x,p.y,p.z,m.dry)||q.over&&now-q.over>air){
          // Two looks in a row: a position may be older than the block that just came.
          if(q.wetAt||q.over&&now-q.over>air){q.wetAt=0;down(q,'water',now)}else q.wetAt=now
          continue
        }
        q.wetAt=0
        if(R.touches(q.team,p)){point(q.team,q.id,now);return}
      }
    }
  })
  function slideOff(q,b,[c,r],go,now){
    const ms=Math.max(60,Math.round((Math.abs(go.c-c)+Math.abs(go.r-r))*R.S/R.slide*1000))
    Object.assign(b,{c:go.c,r:go.r,h:go.h,by:0,s:{c,r,t:now,ms,by:q.id,team:q.team}})
    q.act=now+R.time.act;changed();return go.h<0?'bridge':'shove'
  }
}

export const GAME='blocks-streak'
// tell(p,o) sends to one player; put(p,n,now) puts a streak on the shared board and returns its view; best(p) the player's
// own best; pay(p,euros,now) returns the euros paid.
export function blocksKeeper({tell,put=()=>({}),best=()=>null,pay=()=>0,prizes={point:10,match:40},rnd=Math.random}){
  const players=new Map(),streaks=new Map(),news=[]
  let m=null,bot=null,sent=-1,mixed=false,botAt=0
  const key=p=>p.uid||p,streak=p=>streaks.get(key(p))||0
  const only=()=>players.size===1?[...players.keys()][0]:null
  const team=t=>[...players].filter(([,q])=>q.team===t).map(([p])=>p)
  const all=o=>{for(const p of players.keys())tell(p,o)}
  // The computer takes the team that has nobody, as good as the wins of the one who plays it.
  function fill(now){
    const empty=[0,1].find(t=>!team(t).length)
    if(bot&&bot.team!==empty){m.remove(BOT,now);bot=null}
    if(empty===undefined||!players.size||bot)return
    const p=only(),level=p?streak(p):2
    bot=brain(m,{id:BOT,team:empty,skill:R.skill(level),rnd});bot.level=level
    m.add(BOT,empty,{body:bot.body,home:bot.home})
  }
  function fresh(now){
    if(bot){m.remove(BOT,now);bot=null}
    fill(now);mixed=players.size>1;m.reset(now)
  }
  function heard(e,now){
    news.push(e)
    if(e.point!==undefined)for(const p of team(e.point))players.get(p).paid+=pay(p,prizes.point,now)
    if(e.over===undefined)return
    const p=only()
    for(const [q,r] of players){
      const won=r.team===e.over
      if(won)r.paid+=pay(q,prizes.match,now)
      const done={won,score:[...m.score],paid:r.paid,solo:false}
      r.paid=0
      // Only a whole match alone against the computer counts for the row of wins.
      if(q===p&&!mixed){
        const n=won?streak(q)+1:0,before=best(q);streaks.set(key(q),n)
        const v=won&&q.uid?put(q,n,now):{}
        Object.assign(done,{solo:true,streak:n,best:v.mine?.value??Math.max(before||0,n),record:!!v.record,first:!!v.first})
      }
      tell(q,{done})
    }
  }
  const pack=now=>({
    phase:m.phase,left:Math.max(0,m.until-now),age:m.phase==='play'?now-m.since:0,score:m.score,round:m.round,dry:m.dry,last:m.last??null,at:now,
    b:m.blocks.map(b=>b.s?[b.c,b.r,b.h,b.by,b.s.c,b.s.r,b.s.t,b.s.ms]:[b.c,b.r,b.h,b.by]),
    who:[...m.people.values()].map(q=>({id:q.id,team:q.team,...q.out?{out:q.out-now,why:q.why}:{}})),level:bot?bot.level:null
  })
  return {
    get match(){return m},get bot(){return bot},
    streak,
    join(p,now){
      if(p.room!=='blocks'||players.has(p))return players.has(p)&&tell(p,{state:pack(now),best:best(p),streak:streak(p)})
      if(!m){m=match({rnd,on:e=>heard(e,m.clock)});sent=-1}
      const t=team(0).length<=team(1).length?0:1
      players.set(p,{team:t,paid:0});m.clock=now;m.add(p.id,t)
      // Somebody new makes a new match: no one falls into the middle of a lost one.
      fresh(now);tell(p,{best:best(p),streak:streak(p)})
    },
    leave(p,now){
      if(!players.has(p))return
      // Going away from a match that has begun ends the row of wins.
      if(!mixed&&only()===p&&m.phase!=='over'&&m.score[0]+m.score[1]>0)streaks.set(key(p),0)
      players.delete(p);m.remove(p.id,now)
      if(!players.size){m=bot=null;return}
      m.clock=now;mixed=true;fill(now)
      all({say:(p.name||'Vastane')+' lahkus'+(bot?' · arvuti mängib edasi':'')})
    },
    act(p,o,now){
      const r=players.get(p)
      if(!r)return
      m.clock=now;m.body(p.id,p)
      if(o.key==='F'||o.key==='E'){const did=o.key==='F'?m.lift(p.id,now):m.shove(p.id,now);if(did)news.push({did,id:p.id})}
      else if(o.fell===true)m.fell(p.id,now)
      else if(o.again===true&&m.phase==='over'&&m.until-now<R.time.over-900)fresh(now)
    },
    tick(now){
      if(!m)return
      for(const p of [...players.keys()])if(p.room!=='blocks')this.leave(p,now)
      if(!m)return
      const dt=Math.min(.2,(now-(m.clock||now))/1000);m.clock=now
      for(const p of players.keys())m.body(p.id,p)
      const did=bot?.think(now,dt);if(did)news.push({did,id:BOT})
      m.tick(now)
      if(m.phase==='over'&&now>=m.until)fresh(now)
      const o={}
      if(m.rev!==sent){sent=m.rev;o.state=pack(now)}
      if(news.length)o.news=news.splice(0)
      if(bot&&now-botAt>=95){botAt=now;const b=bot.body;o.bot=[b.x,b.y,b.z,b.a].map(v=>Math.round(v*100)/100).concat(bot.moving?1:0)}
      if(Object.keys(o).length)all(o)
    }
  }
}
