// B1881: the register of jobs and missions behind the phone's Tööotsad (docs/jobs.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as R from '../public/job-registry.js'
import '../public/job-list.js'
import {caps} from '../public/earn-rules.js'

const root=fileURLToPath(new URL('..',import.meta.url))
const walk=(d,end)=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?e.name==='vendor'?[]:walk(d+'/'+e.name,end):e.name.endsWith(end)?[d+'/'+e.name]:[])
const known=new Set([...R.jobs().flatMap(j=>j.earns),...Object.keys(R.exempt)])

test('every kind of pay is a job in the book or listed as left out: a new paid job must be registered',()=>{
  const used=new Map(),blind=[]
  for(const f of [...walk(root+'public','.js'),...walk(root+'server','.mjs')]){
    if(/public\/(earn|purse)\.js$|server\/money\.mjs$/.test(f))continue
    readFileSync(f,'utf8').split('\n').forEach((s,i)=>{
      if(/^\s*(\/\/|\*)/.test(s)||/^\s*import /.test(s))return
      for(const m of s.matchAll(/(?<![\w-])earn\??\.?\(([^;]*)/g)){
        // The reason, last or before the place it is paid to (B2027: money.earn(who, euros, now, 'dividend', to)).
        const why=[...m[1].matchAll(/,\s*'([a-z]+)'(?:,\s*\w+)?\)/g)][0]?.[1]
        if(why)used.set(why,f.slice(root.length)+':'+(i+1));else blind.push(f.slice(root.length))
      }
    })
  }
  for(const [why,at] of used)assert.ok(known.has(why),'pay for "'+why+'" ('+at+') is not in public/job-list.js (earns) nor in exempt of job-registry.js; see docs/jobs.md')
  for(const why of Object.keys(caps))assert.ok(known.has(why),'earn-rules.js "'+why+'" is not in the book nor in exempt')
  // Pay without a reason at the call: these files are covered (desk, the friends' app, the games' own names, the casino's two, a story's old pay).
  assert.deepEqual([...new Set(blind)].sort(),['public/tales.js','server/casino-chips.mjs','server/desk.mjs','server/friends.mjs','server/minigames.mjs'])
  assert.ok(used.size>30)
})
test('no reason is both a job and left out, and none is stale',()=>{
  const src=[...walk(root+'public','.js'),...walk(root+'server','.mjs')].filter(f=>!/job-(list|registry)\.js$/.test(f)).map(f=>readFileSync(f,'utf8')).join('\n')
  const earns=R.jobs().flatMap(j=>j.earns)
  for(const why of earns)assert.ok(!(why in R.exempt),why)
  for(const why of [...earns,...Object.keys(R.exempt)])assert.ok(src.includes("'"+why+"'")||why in caps,why+' pays nowhere')
})
test('every entry is complete: a place, short Estonian steps, pay from the rules',()=>{
  for(const j of R.jobs()){
    if(j.kind!=='main')assert.match(R.payOf(j),/€\d|oleneb/,j.id+' pay')
    if(j.plugin)assert.ok(existsSync(root+'public/plugins/'+j.plugin+'/index.js'),j.id)
    else if(typeof j.at!=='function'&&j.at)for(const q of [j.at].flat())assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.z)&&q.label,j.id)
    for(const s of [j.title,j.line,...j.steps]){assert.ok([...s].length<=70,j.id+': '+s);assert.doesNotMatch(s,/undefined|NaN|\s$/)}
  }
  assert.throws(()=>R.register({id:'courier',kind:'job',title:'x',line:'x',steps:['x'],at:{x:0,z:0}}),/double/)
  assert.throws(()=>R.register({id:'uus',kind:'job',title:'x'}),/complete/)
})
const jaam={x:270,z:-171}
test('the list is by distance only and never names a side mission that was not found',()=>{
  const list=R.rows(jaam,{which:['job','game','side'],place:()=>({x:900,z:0,label:'m'})})
  assert.ok(list.length>=6)
  assert.deepEqual(list.map(r=>r.d),list.map(r=>r.d).sort((a,b)=>a-b))
  assert.ok(list.every(r=>r.def.kind!=='side'))
  assert.deepEqual(R.rows(jaam,{which:['side'],found:['thief']}).map(r=>r.def.id),['thief'])
  assert.equal(list.some(r=>r.def.id==='taxi'),false,'no taxi about, no taxi job')
})
test('the rumour gives away neither the name nor anything already found',()=>{
  const seen=[]
  for(let h;h=R.rumour(jaam,seen);){
    const j=R.jobs().find(j=>j.hint===h);assert.equal(j.kind,'side')
    assert.ok(!h.includes(j.title));seen.push(j.id)
  }
  assert.ok(seen.length>=3)
})
test('a side mission is found by going there; one upstairs only upstairs',()=>{
  const v=R.job('varbola').at,c=R.job('cider').at
  assert.deepEqual(R.discovered({x:v.x+3,z:v.z,y:0}),['varbola'])
  assert.deepEqual(R.discovered({x:v.x+3,z:v.z,y:0},['varbola']),[])
  assert.equal(R.discovered({x:c.x,z:c.z,y:0}).includes('cider'),false)
  assert.equal(R.discovered({x:c.x,z:c.z,y:12}).includes('cider'),true)
})
test('the first offer is simple work near by, or none',()=>{
  assert.equal(R.first(jaam).def.simple,true)
  assert.equal(R.first({x:90000,z:90000}),null)
})
test('work without a tracker: the way there, then the last step, and back when one walks off',()=>{
  const def=R.job('farm'),at=def.at
  assert.deepEqual(R.plain(def,{x:at.x+500,z:at.z},at),{i:0,at})
  assert.deepEqual(R.plain(def,at,at),{i:1,at:null})
  assert.equal(R.plain(def,{x:at.x+60,z:at.z},at,1).i,1);assert.equal(R.plain(def,{x:at.x+100,z:at.z},at,1).i,0)
})
test('the way gives in to a destination the player sets or removes',()=>{
  const at={x:0,z:0},mine={x:0,z:0},own={x:9,z:9}
  assert.equal(R.lead({at,d:200}),'set')
  assert.equal(R.lead({at,d:200,goal:own}),'none','the player has one')
  assert.equal(R.lead({at,d:200,mine,goal:mine}),'keep')
  assert.equal(R.lead({at:{x:80,z:0},d:200,mine,goal:mine}),'set','the step moved on')
  assert.equal(R.lead({at:null,mine,goal:mine}),'clear')
  assert.equal(R.lead({at,d:200,mine,goal:own}),'yield')
  assert.equal(R.lead({at,d:200,mine,goal:null}),'mute');assert.equal(R.lead({at,d:200,muted:true}),'none')
  assert.equal(R.lead({at,d:9,mine,goal:null}),'arrived');assert.equal(R.lead({at,d:9}),'none')
})
test('what is kept is cleaned',()=>{
  assert.deepEqual(R.revive(null),R.fresh())
  assert.deepEqual(R.revive({found:['thief','thief',3,'<b>'],offered:1}),{found:['thief'],offered:false})
})
