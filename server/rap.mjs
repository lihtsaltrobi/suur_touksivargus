// B1654: what the server keeps of the rap battle in front of Linnahall (public/rap-rules.js has the rest): the players'
// votes of a show, one an identity, and who is on the free stage with which answers. In memory: a restart forgets the
// show that is on. view() is what everybody gets; no identity goes out in it.
import {moment,times,lastStep,startFor,guest,guestSeconds,window,points,guestHands,guestWins,endOf,bar,leaving} from '../public/rap-rules.js'

const late=.4 // s an answer or a vote may be on its way
export function rapKeeper(epoch){
  let show=-1,votes={k:0,t:0},voted=new Set(),been=new Set(),stage=null,turns=0,end=endOf(),shift=0
  const at=now=>{
    const m=moment(now+shift,epoch,end)
    if(m&&m.id!==show){show=m.id;votes={k:0,t:0};voted=new Set();been=new Set();stage=null;turns=0;end=endOf()}
    return m
  }
  return {
    at,
    move(ms){shift=ms},
    view(now){at(now);return {show,votes:{...votes},end,stage:stage&&{id:stage.id,n:stage.n,from:stage.from,picks:[...stage.picks]},...shift&&{shift}}},
    vote(p,side,now){
      const m=at(now)
      if(side!=='k'&&side!=='t')return {error:'Vali räppar'}
      if(!m||m.t<times.vote-late||m.t>times.count+late)return {error:'Praegu ei hääletata'}
      if(voted.has(p.uid))return {error:'Sa juba hääletasid'}
      voted.add(p.uid);votes[side]++;return {ok:true}
    },
    step(p,now){
      const m=at(now)
      if(!m||m.t<times.free-late||m.t>lastStep)return {error:'Lava ei ole praegu vaba'}
      if(stage)return {error:'Lava on hõivatud, oota oma korda'}
      if(been.has(p.uid))return {error:'Sa juba käisid täna laval'}
      stage={id:p.id,uid:p.uid,p,n:turns++,from:startFor(Math.max(m.t,times.free)),picks:[null,null,null],done:false}
      been.add(p.uid);end=endOf(stage.from);return {ok:true}
    },
    pick(p,round,k,now){
      const m=at(now)
      if(!m||stage?.uid!==p.uid||![0,1,2].includes(round)||![0,1,2,3].includes(k))return {error:'Vali vastus'}
      const f=window(round),t=m.t-stage.from
      if(t<f.from-late||t>f.to+late||stage.picks[round]!==null)return {error:'See vastus jäi hiljaks'}
      stage.picks[round]=k;return {ok:true}
    },
    // The stage is free again: they walked off or left the game. The people go home, or wait for the next one.
    leave(now){const m=at(now);if(!stage)return;stage=null;end=Math.max(endOf(),(m?.t||0)+leaving)},
    // Twice a second. {gone} the stage has come free, {done:{p,score,hands,won}} the crowd has spoken.
    tick(now,here){
      const m=at(now),s=stage
      if(!s)return null
      if(!s.done&&!here(s.p)){this.leave(now);return {gone:true}}
      const t=m?m.t-s.from:Infinity
      if(!s.done&&t>=guest.won*bar){s.done=true;const score=points(show,s.n,s.picks);return {done:{p:s.p,score,hands:guestHands(score),won:guestWins(score),answered:s.picks.some(k=>k!==null)}}}
      if(t>=guestSeconds){stage=null;return {gone:true}}
      return null
    }
  }
}
