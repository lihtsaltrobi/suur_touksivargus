// B892: curling on Šnelli tiik, scaled to a 30 m sheet. Pure rules: every client works out the same
// slide from the same throw, so only throws and finished turns go over the network.
export const tee=-15,hack=13,hog=-8.6,back=tee-2.2,side=2.3,house=1.83,radius=.2
export const ends=2,perTeam=3,turns=perTeam*2,turnTime=30
export const teamNames=['Punane','Kollane']
const friction=.6,bounce=.92,step=1/120,bend=.0062,keep=4
export const frameTime=step*keep
const round=v=>Math.round(v*1000)/1000

// Power 0 to 1; about a half stops on the tee. aim is the sideways share of the way ahead.
export const speed=power=>4.6+2.4*Math.max(0,Math.min(1,power))
export const teePower=(Math.sqrt(2*friction*(hack-tee))-4.6)/2.4
export function launch(aim,power,spin){
  const v=speed(power),a=Math.max(-.12,Math.min(.12,aim)),l=Math.sqrt(1+a*a)
  return {vx:round(v*a/l),vz:round(-v/l),spin:Math.sign(spin)||0}
}
// The power bar swings up and down while the key is held.
export const swing=t=>{const u=(t/1.3)%2;return u<1?u:2-u}

// stones: [x, z, team] at rest. Returns the frames of the slide and where everything stops.
export function slide(stones,t){
  const all=stones.map(([x,z,team])=>({x,z,team,vx:0,vz:0,on:true}))
  const thrown={x:0,z:hack,team:t.team,vx:t.vx,vz:t.vz,on:true,spin:t.spin};all.push(thrown)
  const frames=[],hits=[],snap=()=>frames.push(all.map(s=>s.on?[s.x,s.z]:null));snap()
  let n=0
  for(;n<3600;n++){
    let moving=false
    for(const s of all){
      const v=Math.sqrt(s.vx*s.vx+s.vz*s.vz);if(!s.on||!v)continue
      const left=v-friction*step
      if(left<=.01){s.vx=s.vz=0;continue}
      moving=true
      const k=left/v;s.vx*=k;s.vz*=k
      // A turning stone bends to one side, more as it slows down.
      if(s.spin){const c=s.spin*bend*step*(1+2/(1+left));const vx=s.vx-s.vz*c;s.vz+=s.vx*c;s.vx=vx}
      s.x+=s.vx*step;s.z+=s.vz*step
      if(s.x>side||s.x< -side||s.z<back){s.on=false;s.vx=s.vz=0}
    }
    for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
      const a=all[i],b=all[j];if(!a.on||!b.on)continue
      const dx=b.x-a.x,dz=b.z-a.z,d=Math.sqrt(dx*dx+dz*dz);if(d>=radius*2||!d)continue
      const nx=dx/d,nz=dz/d,closing=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz,over=(radius*2-d)/2
      a.x-=nx*over;a.z-=nz*over;b.x+=nx*over;b.z+=nz*over
      if(closing<=0)continue
      const push=closing*(1+bounce)/2
      a.vx-=push*nx;a.vz-=push*nz;b.vx+=push*nx;b.vz+=push*nz;moving=true
      if(closing>.15)hits.push({t:n*step,v:closing})
    }
    if((n+1)%keep===0)snap()
    if(!moving)break
  }
  snap()
  // Stones that never reached the hog line leave the sheet.
  return {frames,hits,seconds:n*step,stones:all.filter(s=>s.on&&s.z<=hog).map(s=>[round(s.x),round(s.z),s.team])}
}
export const distance=([x,z])=>Math.sqrt(x*x+(z-tee)*(z-tee))
// An end: the team nearest the tee scores a point for each stone nearer than the best rival one.
export function count(stones){
  const inHouse=stones.filter(s=>distance(s)<=house+radius).sort((a,b)=>distance(a)-distance(b))
  if(!inHouse.length)return {team:-1,points:0}
  const team=inHouse[0][2],rival=inHouse.findIndex(s=>s[2]!==team)
  return {team,points:rival<0?inHouse.length:rival}
}

// A game: teams hold player ids, and an empty team is played by the computer.
export function start(members,now){
  const teams=[[],[]];members.forEach((id,i)=>teams[i%2].push(id))
  return {teams,end:0,turn:0,first:0,stones:[],score:[0,0],throw:null,since:now,over:0,last:null}
}
export const teamOf=(g,id)=>g?g.teams.findIndex(t=>t.includes(id)):-1
export const teamToThrow=g=>(g.first+g.turn)%2
// Whose turn it is, or 0 for the computer. Players who left are passed over.
export function thrower(g,members){
  const list=g.teams[teamToThrow(g)].filter(id=>members.includes(id))
  return list.length?list[Math.floor(g.turn/2)%list.length]:0
}
// Somebody who comes later takes over the computer's side.
export function admit(g,members){
  const free=members.filter(id=>teamOf(g,id)<0),i=g.teams.findIndex(t=>!t.some(id=>members.includes(id)))
  return free.length&&i>=0&&!g.over?{...g,teams:g.teams.map((t,k)=>k===i?free:t)}:null
}
export const thrown=(g,t,now)=>({...g,throw:{...t,team:teamToThrow(g),at:now}})
// After the stones have stopped: the next turn, the next end or the result.
export function settle(g,stones,now){
  if(g.turn+1<turns)return {...g,stones,turn:g.turn+1,throw:null,since:now}
  const c=count(stones),score=g.score.map((n,i)=>n+(i===c.team?c.points:0))
  if(g.end+1>=ends)return {...g,stones,score,throw:null,turn:turns,since:now,over:now,last:c}
  // The side that scored throws first in the next end, so the other one has the last stone.
  return {...g,stones:[],score,end:g.end+1,turn:0,first:c.team<0?g.first:c.team,throw:null,since:now,last:c}
}
// The computer aims at the tee, or at a rival stone lying there, and is never quite exact.
export function computer(g,random=Math.random){
  const me=teamToThrow(g),best=[...g.stones].sort((a,b)=>distance(a)-distance(b))[0],spin=random()<.5?-1:1
  const hit=best&&best[2]!==me&&distance(best)<1.2,x=hit?best[0]:0,off=(random()-.5)*.03
  return launch(x/(hack-tee)-spin*.028+off,hit?teePower+.3+random()*.12:teePower+(random()-.5)*.19,spin)
}
export const pay=(g,id)=>{
  const t=teamOf(g,id);if(t<0||!g.over||g.score[0]===g.score[1])return 0
  return g.score[t]>g.score[1-t]?(g.teams[1-t].length?15:6):0
}
