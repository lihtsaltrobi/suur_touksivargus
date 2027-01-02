// B2457: the almanac (docs/almanahh.md, public/almanac.js) knows everything there is to do. Something new without an entry fails here and
// the message says where it goes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readdirSync,readFileSync} from 'node:fs'
import './page-stub.mjs'
const {groups,things}=await import('../public/almanac-list.js')
const {all,groups:every,keyOf,parts,said}=await import('../public/almanac.js')
const {jobs}=await import('../public/job-registry.js')
const {missions}=await import('../public/missions.js')
const {groups:phone,appsOf}=await import('../public/phone-groups-rules.js')
const {areas,work}=await import('../tools/almanac-work.mjs')
const tool=await import('../tools/almanac.mjs')
const root=new URL('../',import.meta.url),has=f=>existsSync(new URL(f,root)),read=f=>readFileSync(new URL(f,root),'utf8')
const text=tool.write(),missing=(what,list,how)=>assert.deepEqual(list,[],what+' not in the almanac: '+list.join(', ')+'. '+how)

test('docs/almanahh.md is what the tool writes, and short enough to read in one go',()=>{
  assert.ok(tool.upToDate(),'docs/almanahh.md is old: run node tools/almanac.mjs')
  assert.ok(Buffer.byteLength(text)<66e3,'docs/almanahh.md is over 66 kB: shorten it')
  for(const word of ['undefined','null','[object','NaN'])assert.ok(!text.includes(word),word+' in the almanac')
})
test('every mission, job, room, phone page and doc is in it',()=>{
  const entries=all(),ids=new Set(entries.map(e=>e.id))
  missing('Missions',Object.values(missions).filter(m=>!m.debug&&!text.includes('missions/'+m.id+'.js')).map(m=>m.id),'Run node tools/almanac.mjs.')
  missing('Jobs',jobs().filter(j=>!ids.has(j.id)).map(j=>j.id),'public/almanac.js takes them from the registry.')
  missing('Files of jobs',jobs().filter(j=>!j.plugin&&!work[j.id]).map(j=>j.id),'Name their files and docs in tools/almanac-work.mjs (work).')
  const rooms=new Set(entries.map(e=>e.plugin))
  missing('Rooms',readdirSync(new URL('public/plugins',root)).filter(id=>!rooms.has(id)&&!text.includes('plugins/'+id+'/')),'Add an entry with plugin to public/almanac-list.js.')
  const pages=new Set(phone.flatMap(appsOf)),apps=readdirSync(new URL('public',root)).filter(f=>f.endsWith('.js')).flatMap(f=>[...read('public/'+f).matchAll(/addApp\('([\w-]+)',/g)].map(m=>m[1]))
  missing('Phone pages',apps.filter(id=>!pages.has(id)),'Give them a place in public/phone-groups-rules.js.')
  missing('Docs',readdirSync(new URL('docs',root)).filter(f=>f.endsWith('.md')&&f!=='almanahh.md'&&!text.includes(f)),'Name them in an entry (docs) of public/almanac-list.js or in tools/almanac-work.mjs.')
})
test('the entries are whole: ids once, a group, a short line, steps, files and docs that exist',()=>{
  const ids=all().map(e=>e.id);assert.equal(new Set(ids).size,ids.length,'an id twice: '+ids.filter((id,i)=>ids.indexOf(id)!==i))
  const own=new Set(groups.map(g=>g[0]))
  for(const t of things){
    assert.match(t.id,/^[a-z]+$/,t.id);assert.ok(own.has(t.group),t.id+' has no group')
    assert.ok(t.title&&t.line&&t.line.length<=90,t.id+': the line is over 90 characters')
    assert.ok(t.steps.length&&t.steps.length<=4&&t.steps.every(s=>s.length<=110),t.id+': one to four short steps')
    assert.ok(t.files.length,t.id+' names no file')
    for(const f of t.files)assert.ok(has('public/'+f),t.id+': no public/'+f)
    for(const d of t.docs)assert.ok(has(d),t.id+': no '+d)
    for(const q of [].concat(t.at||[]))assert.ok(Number.isFinite(q.x)&&Number.isFinite(q.z),t.id+': a place without numbers')
    assert.ok(!t.plugin||tool.rooms[t.plugin],t.id+': no room '+t.plugin)
    assert.ok(Object.keys(t.tried||{}).length,t.id+': nothing tells that it was tried')
  }
  for(const e of all())assert.ok(every.some(g=>g[0]===e.group),e.id+' has no group')
})
test('a prompt that marks an entry is still in the code',()=>{
  const all=readdirSync(new URL('public',root)).filter(f=>f.endsWith('.js')&&f!=='almanac-list.js').map(f=>read('public/'+f))
  // whole, or put together there: 'Osta pilet · '+band, 'Istu'+(view?' · '+view:' pingile')
  const there=(s,label)=>s.includes(label)||s.includes(label.replace(/ · .*$/,' · '))||s.includes("'"+label.replace(/ · .*$/,'')+"'")
  for(const t of things)for(const label of t.tried.press||[])assert.ok(t.files.some(f=>there(read('public/'+f),label))||all.some(s=>there(s,label)),t.id+': no prompt „'+label+'“')
})
test('the files of jobs and areas exist',()=>{
  const there=f=>has('public/'+f)||has(f)
  for(const [id,[files,docs]] of Object.entries(work)){assert.ok(jobs().some(j=>j.id===id),'no job '+id);for(const f of files.split(' '))assert.ok(there(f),id+': no '+f);for(const d of docs.split(' '))assert.ok(has('docs/'+d+'.md'),id+': no '+d)}
  for(const [name,files,docs] of areas){for(const f of files.split(' '))assert.ok(there(f),name+': no '+f);for(const d of docs.split(' '))assert.ok(has('docs/'+d+'.md'),name+': no '+d)}
})
test('keys are said as the device has them',()=>{
  assert.equal(said('Istu sisse ({E}).','foot','keys'),'Istu sisse (E).')
  assert.equal(keyOf('E','foot','touch'),'kollane nupp');assert.equal(keyOf('E','foot','pad',true),'X');assert.equal(keyOf('E','foot','pad',false),'□')
  assert.deepEqual(parts('a {skate:Q} b','foot','pad',true),['a ',{key:'LB'},' b'])
  for(const t of things)for(const device of ['keys','pad','touch'])for(const s of t.steps)assert.ok(!/[{}]/.test(said(s,t.mode,device)),t.id+': '+s)
})
