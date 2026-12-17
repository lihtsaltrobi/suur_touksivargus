// B1435: one pair per gallery. Positions and turns are shared by the signs and server.
export const roles=['Valgustaja','Koguja'],prize=45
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
export const target=step=>({x:step%2?3:-3,z:stones[Math.floor(step/2)].z})

// An action only names the station. No client can replace a player, set a score or grant a win.
export function advance(state,p,action,now,players){
  const g=live(state,now),crew=g.crew||[0,0],mine=role(g,p.id)
  if(g.won)return null
  if(mine<0){
    const i=gates.findIndex((q,i)=>action==='join'+i&&!crew[i]&&near(p,q))
    if(i<0)return null
    const next=crew.slice();next[i]=p.id
    return {crew:next,step:0,until:now+(next.every(Boolean)?75000:120000)}
  }
  if(!crew.every(Boolean))return null
  if(g.step===finish){
    if(action!=='exit')return null
    const partner=[...players].find(q=>q.id===crew[1-mine]&&q.room==='diamond')
    return partner&&near(partner,gates[1-mine])&&near(p,gates[mine])?
      {...g,won:true,until:now+6000}:null
  }
  if(action!=='pad'+g.step||g.step%2!==mine||!near(p,target(g.step)))return null
  return {...g,step:g.step+1}
}
