// Local phase receipts. Only task IDs, stage names and ISO times are stored.
import {mkdirSync,appendFileSync,readFileSync,existsSync} from 'node:fs'

const [task,phase,stamp]=process.argv.slice(2)
const stages=['requested','taken','code','test','sync','push','deploy','verified','done']
if(!/^B\d+$/.test(task)||phase&&!stages.includes(phase)){
  console.error('node tools/timing.mjs B123 ['+stages.join('|')+'] [ISO time]')
  process.exit(1)
}
const dir=new URL('../.test/',import.meta.url),file=new URL(task+'.jsonl',dir)
const events=existsSync(file)?readFileSync(file,'utf8').trim().split('\n').map(s=>JSON.parse(s)):[]
if(phase){
  const at=new Date(stamp??Date.now()).toISOString()
  if(at<events.at(-1)?.at)throw Error('Earlier than last event')
  mkdirSync(dir,{recursive:true})
  const entry={phase,at}
  appendFileSync(file,JSON.stringify(entry)+'\n')
  events.push(entry)
}
const totals=new Map()
for(const [i,e] of events.entries()){
  const end=events[i+1]
  if(end)totals.set(e.phase,(totals.get(e.phase)||0)+Date.parse(end.at)-Date.parse(e.at))
  console.log(e.at,e.phase)
}
for(const [key,ms] of totals)console.log(key,ms/1000,'seconds')