// B896: the Toompuiestee city run. Nothing is stored on the server: a start is a
// full minute of the shared clock, so everyone who signs up before it starts together,
// and there is a new start every minute. Times are milliseconds, distances metres.

// Down the western carriageway of Toompuiestee and back along the eastern one.
// The houses stand close to the street, so the gates keep to the open middle.
export const start={x:-6.5,z:38}
export const course=[[-13,67],[-37,120],[-64.9,185],[-95,262],[-91,302],[-82,256],[-62.5,208],[-42,162],[-16,94],[start.x,start.z]]
  .map(([x,z])=>({x,z}))
export const length=Math.round(course.reduce((sum,q,i)=>{const o=i?course[i-1]:start;return sum+Math.hypot(q.x-o.x,q.z-o.z)},0))
export const reach=6,gather=12
export const modes={run:'Jooks',scooter:'Tõuks'}

// The next full minute that still leaves time to walk to the arch.
export const notice=20e3
export const nextStart=now=>Math.ceil((now+notice)/60e3)*60e3

// The class so far: running until a scooter is used, and nothing else is allowed.
export const classOf=(mode,vehicle)=>!vehicle?mode:vehicle==='Bolt'?'scooter':''
export const timeText=ms=>{const t=Math.round(ms/100);return Math.floor(t/600)+':'+String(Math.floor(t/10)%60).padStart(2,'0')+','+t%10}

// What travels between players: [start, gates passed, class, time]. Gates are -1
// for signing up and -2 for dropping out. The time comes with the last gate only.
const fastest=10e3,slowest=20*60e3
export function valid(e,now){
  if(!Array.isArray(e)||e.length!==4)return false
  const [at,gates,mode,time]=e
  if(!Number.isInteger(at)||at%60e3||at-now>2*60e3||now-at>slowest+5e3)return false
  if(!Number.isInteger(gates)||gates<-2||gates>course.length||!Object.hasOwn(modes,mode))return false
  return gates===course.length?Number.isFinite(time)&&time>=fastest&&time<=slowest:time===0
}
// One start: who takes part and how far they are.
export const record=(race,id,name,[,gates,mode,time])=>{
  const old=race.get(id)
  if(old?.time||old&&gates>=0&&gates<old.gates)return
  race.set(id,{id,name,gates,mode,time})
}
// The order in one class: finished by time, then the others by gates passed.
export const ranking=(race,mode)=>[...race.values()].filter(q=>q.mode===mode&&q.gates!==-2)
  .sort((a,b)=>(a.time||Infinity)-(b.time||Infinity)||b.gates-a.gates||a.id-b.id)
export const table=(race,mode)=>ranking(race,mode).filter(q=>q.time).map((q,i)=>(i+1)+'. '+q.name+' '+timeText(q.time)).join(' · ')
