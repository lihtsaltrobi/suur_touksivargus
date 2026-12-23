// B1435: one pair per gallery. Positions and turns are shared by the signs and server.
export const roles=['Valgustaja','Koguja'],prize=45
// B968: the server deals the stones in another order each run; only the light holder is told it, the collector goes by
// the light. A wrong stone costs `fine` of the run's time. BOT: the computer that joins whoever has waited `wait` alone;
// it takes `pace` over each of its turns, pays less and gives its place to a player who comes.
export const BOT=-1,botPrize=5,runTime=60000,waitTime=120000,wait=10000,fine=10000,pace=2400
export const gates=[{x:-3,z:5},{x:3,z:5}]
export const stones=[
  {name:'Rubiin',color:0xff4468,z:1.6},
  {name:'Safiir',color:0x419aff,z:-1.6},
  {name:'Teemant',color:0x73ffe1,z:-4.8}
]
export const finish=stones.length*2
export const near=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)<=1.4
export const live=(state,now)=>state.until>now?state:{}
export const role=(state,id)=>state.crew?.indexOf(id)??-1
export const stoneAt=(state,step=state.step)=>(state.order||[0,1,2])[Math.floor(step/2)]
export const target=(step,order)=>({x:step%2?3:-3,z:stones[stoneAt({order},step)].z})
export const waited=(state,now)=>now-(state.until-waitTime)
export const withBot=state=>!!state.crew?.includes(BOT)
export function deal(random=Math.random){
  const a=[0,1,2]
  for(let i=2;i>0;i--){const k=Math.floor(random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}
  return a
}
// Where the computer stands now: on its way from its last place to the next one, at the ring while it waits.
export function botAt(state,now){
  const i=state.crew.indexOf(BOT),home=gates[i],at=s=>s<0?home:s>=finish?home:target(s,state.order)
  const mine=state.step%2===i||state.step===finish,to=at(mine?state.step:state.step-1),from=at(mine?state.step-2:state.step-1)
  const u=mine?Math.min(1,(now-state.at)/(pace-300)):1
  return {x:from.x+(to.x-from.x)*u,z:from.z+(to.z-from.z)*u,moving:u<1&&(from.x!==to.x||from.z!==to.z),fx:from.x,fz:from.z,tx:to.x,tz:to.z}
}

// An action only names the station. No client can replace a player, set a score or grant a win.
export function advance(state,p,action,now,players=[],random=Math.random){
  const g=live(state,now),crew=g.crew||[0,0],mine=role(g,p.id)
  if(g.won)return null
  const start=crew=>({crew,step:0,order:deal(random),at:now,until:now+runTime})
  if(mine<0){
    const i=gates.findIndex((q,i)=>action==='join'+i&&(!crew[i]||crew[i]===BOT)&&near(p,q))
    if(i<0)return null
    const next=crew.slice();next[i]=p.id
    if(crew[i]===BOT)return {...g,crew:next}
    return next.every(Boolean)?start(next):{crew:next,step:0,until:now+waitTime}
  }
  if(!crew.every(Boolean)){
    // Alone long enough: the computer takes the other ring.
    if(action!=='bot'||waited(g,now)<wait||[...players].some(q=>q.id!==p.id&&q.room==='diamond'))return null
    return start(crew.map(id=>id||BOT))
  }
  const bot=crew[1-mine]===BOT,ready=now-g.at>=pace
  if(g.step===finish){
    if(action!=='exit')return null
    const partner=[...players].find(q=>q.id===crew[1-mine]&&q.room==='diamond')
    return (bot?ready:partner&&near(partner,gates[1-mine]))&&near(p,gates[mine])?
      {...g,won:true,until:now+6000}:null
  }
  const next={...g,step:g.step+1,at:now}
  // The computer's own turn, called by its partner's page once it has had time to walk there.
  if(action==='bot')return bot&&ready&&g.step%2!==mine?next:null
  const k=stones.findIndex((q,i)=>action==='stone'+i&&near(p,{x:gates[mine].x,z:q.z}))
  if(k<0||g.step%2!==mine)return null
  return k===stoneAt(g)?next:{...g,until:g.until-fine,wrong:(g.wrong||0)+1}
}
