import {done,claim as plot,stages} from '../../public/build-rules.js'
import {cost} from '../../public/election-rules.js'
import {tell} from './money.mjs'
import {news} from '../../public/news-rules.js'
import {whoOf} from '../identity.mjs'
// B989: boards and contests: wealth, the fallen, the math contest, events, the sea boss,
// the election, self-built houses and photo likes. Each keeps its own pace limit in c.
export const contests={
  // B902: a wealth report (cash and account) for the leaderboard; the answer is the top ten.
  // B1496: a tab with a server purse is ranked by what the server holds, not by what it reports.
  wealth(m,{s,p,now,c,w}){
    if(m.wealth&&typeof m.wealth==='object'&&p.name&&now>=c.nextWealth){
      c.nextWealth=now+1000
      // B1622: one row per identity under its last name (server/state.mjs), so same-named players stay apart.
      const key=whoOf(p)
      if(!key)return
      const was=w.wealth.leader(now),held=s.money&&w.money.wealth(p.uid,now)
      w.wealth.report(key,p.name,held||m.wealth,now)
      const board=w.wealth.top(now,new Set([...w.peers.values()].map(whoOf)),10,key)
      w.send(s,{board})
      // B1520: news only when the server's own purse puts this player first.
      const first=board[0]
      if(held&&first?.me&&was!==key&&!first.cheat&&first.cash+first.bank>=news.rich)w.news?.('rich',{key:p.uid,by:p.name})
    }
  },
  // B882: a knocked-out city player is written in the book of the fallen; a candle needs the memorial.
  fallen(m,{p,now,c,w}){
    if(m.fallen===true&&p.room==='city'&&p.name&&now>=c.nextFallen){
      c.nextFallen=now+5000;w.memorial.fall(p.name,now);w.all({memorial:w.memorial.view(now)})
    }
  },
  candle(m,{s,p,now,c,w}){
    if(m.candle&&typeof m.candle==='object'&&p.room==='city'&&now>=c.nextCandle){
      c.nextCandle=now+1500
      const error=w.memorial.candle(p,m.candle,now)
      if(error)w.send(s,{memorial:{...w.memorial.view(now),error}})
      else w.all({memorial:w.memorial.view(now)})
    }
  },
  // B924: deal a seed, score the answers here, and tell everyone when the board changes.
  // A submit is never dropped by the pace limit: the round is used up once, so a retry costs nothing (B982).
  math(m,{s,p,now,c,w}){
    const {contest}=w
    if(m.math&&typeof m.math==='object'&&(now>=c.nextMath||m.math.submit)){
      c.nextMath=now+300
      if(m.math.start===true)w.send(s,{math:{round:contest.start(p,now),...contest.view(now)}})
      else if(m.math.submit&&typeof m.math.submit==='object'){
        const top=contest.view(now).board[0]?.score||0,result=contest.submit(p,m.math.submit.answers,now)
        w.send(s,{math:{result,...contest.view(now)}})
        if(!result.error)w.all({math:contest.view(now)})
        // B1520: a score the server counted that tops the week's board is news.
        if(!result.error&&result.score>top)w.news?.('math',{key:p.uid,by:p.name,score:result.score})
      }else if(w.testClock&&Number.isFinite(m.math.shift)){contest.shift(m.math.shift);w.all({math:contest.view(now)})}
    }
  },
  // B897: create, RSVP or cancel an event; errors go back to the sender only.
  gather(m,{s,p,now,raw,c,w}){
    const g=m.gather,{board}=w
    if(g&&typeof g==='object'&&raw.length<2048&&now>=c.nextPlan){
      c.nextPlan=now+300
      let r
      if(g.create)r=board.create(p,g.create,now)
      else if('rsvp' in g)r=board.rsvp(p,g.rsvp,now)
      else if('cancel' in g)r=board.cancel(p,g.cancel,now)
      if(typeof r==='string')w.send(s,{events:{...board.view(now),error:r}})
      else if(r!==undefined||'cancel' in g){
        const v=board.view(now)
        if(g.create)for(const [c,q] of w.peers)w.send(c,{events:{...v,invite:q===p?undefined:r,made:q===p?r:undefined}})
        else w.all({events:v})
      }
    }
  },
  // B890: a gun or ram hit on the sea boss, judged from this player's snapshot; tests may force the run.
  seaboss(m,{s,p,now,w}){
    const sb=m.seaboss,{sea,testClock}=w
    if(sb&&typeof sb==='object'&&p.room==='city'){
      if(sb.hit==='gun'||sb.hit==='ram'){const r=sea.hit(p,sb.hit,now);if(typeof r==='string'&&r!=='Too soon')w.send(s,{seaboss:{error:r}})}
      else if(testClock&&sb.test==='start')w.all({seaboss:sea.start(now)})
      else if(testClock&&sb.test==='timeout')sea.timeout(now)
      else if(testClock&&sb.test==='shoot'&&sea.state)for(const shot of sea.fire([...w.peers.values()],now,true))w.all({seaboss:{shot}})
      else if(testClock&&Number.isFinite(sb.test?.hit))sea.damage(p,Math.min(5000,sb.test.hit),now)
    }
  },
  election(m,{s,p,now,c,w}){
    const el=m.election,{elect,testClock}=w
    if(el&&typeof el==='object'){
      const t=w.electNow(),acting=typeof el.join==='string'||typeof el.vote==='string'||el.act===true
      let error=null,changed=true
      const had=acting&&w.ties?elect.partyOf(p):''
      // A plain refresh is never throttled, so it cannot swallow an action.
      if(acting&&now<c.nextVote)error='Too fast'
      else if(typeof el.join==='string')error=elect.join(p,el.join,t)
      else if(typeof el.vote==='string')error=elect.vote(p,el.vote,t)
      else if(el.act===true)error=elect.campaign(p,t,now)
      else if(testClock&&Number.isFinite(el.test?.at)){w.setShift(el.test.at-now);elect.tick(w.electNow())}
      else if(testClock&&el.test==='tally')elect.force(t)
      else changed=false
      if(acting)c.nextVote=now+200
      // B2121: the parties remember it.
      if(acting&&!error&&w.ties&&p.uid){
        if(typeof el.join==='string'){if(had)w.ties.act(p.uid,had,'left',now);w.ties.act(p.uid,el.join,'join',now)}
        else w.ties.act(p.uid,typeof el.vote==='string'?el.vote:had,typeof el.vote==='string'?'vote':'leaflet',now)
      }
      if(error||!changed)w.send(s,{election:{...elect.view(p,t),error:error||undefined}})
      else w.showElection({fresh:el.test==='tally'||undefined})
    }
  },
  build(m,{s,p,now,c,w}){
    const b=m.build,{builds}=w
    if(b&&typeof b==='object'&&now>=c.nextBuild){
      c.nextBuild=now+200
      const claiming=typeof b.claim==='string',stepping=!claiming&&b.step&&typeof b.step.plot==='string'&&Number.isInteger(b.step.stage)
      // B1624: a synced purse pays the plot (at the city policy's price) or the stage here, before the board moves,
      // and gets it back if the board refuses. The client then takes nothing itself (paid).
      const euros=!s.money||!p.uid?0:claiming?cost(w.elect?.view({},now).policy??null,'plot',plot.price):stepping?stages[b.step.stage-1]?.money||0:0
      const paid=euros?w.money.adjust(p.uid,-euros,now,'cash','bourse','plot'):null
      const error=euros&&!paid?'Raha ei jätku':claiming?builds.claim(p,b.claim,now):stepping?builds.step(p,b.step.plot,b.step.stage,now):'Bad request'
      if(error){
        if(paid)tell(w,p.uid,w.money.adjust(p.uid,euros,now,'cash','bourse','plot'))
        w.send(s,{builds:{...builds.view(),error}})
      }else{
        if(paid){tell(w,p.uid,paid);w.send(s,{builds:{...builds.view(),paid:euros}})}
        w.all({builds:builds.view()})
        if(b.step?.stage===done)w.news?.('build',{key:p.uid,by:p.name}) // B1520: a finished house
      }
    }
  },
  // B923: one like per player per photo; the server counts them.
  like(m,{s,p,now,c,w}){
    if(Number.isSafeInteger(m.like)&&now>=c.nextLike){
      c.nextLike=now+250
      const error=w.wall.like(p,m.like)
      if(error)w.send(s,{photos:{...w.wall.view(now,p),error}})
      else w.showWall()
    }
  },
}
