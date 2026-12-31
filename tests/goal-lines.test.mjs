// B2290: every line of the task is understood alone (docs/ui/hud.md, "The line of the task").
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {MOST,fault,fit,order,lines,verbs} from '../public/goal-rules.js'
import {forTouch,bare} from '../public/hud-rules.js'
import * as smuggle from '../public/smuggle-rules.js'
import {line as courier} from '../public/courier-rules.js'
import {missions} from '../public/missions.js'
import * as deals from '../public/deal-rules.js'
import {begin as island,status as islandLine,works} from '../public/island-work-rules.js'
import {hint} from '../public/plugins/blocks/rules.js'

const dir=new URL('../public/',import.meta.url),files=readdirSync(dir,{recursive:true}).map(String).filter(f=>f.endsWith('.js'))
const src=new Map(files.map(f=>[f,readFileSync(new URL(f,dir),'utf8')]))
const good=(text,id='')=>{const said=bare(forTouch(text));assert.equal(fault(said,!!lines[id]?.dial),'',id+' · '+text)}

test('a line begins with a verb, fits a phone and has no signs instead of words',()=>{
  assert.equal(fault('Vii kast kummikanu Tartusse, jaama juurde Porgandi-Paulile · 35 min'),'')
  assert.match(fault('Salavedu · 10 × Kummikanad · 35 min'),/no verb/)
  assert.match(fault('Vii kast '+'x'.repeat(MOST)),/too long/)
  assert.match(fault('Vii kast → Tartu'),/sign/)
  assert.equal(fault('POLITSEI · peatu tee ääres'),'');assert.equal(fault('⚠ Sörgi, hing on otsas'),'')
})
test('a long name gives way, the verb and the numbers stay',()=>{
  const s=fit('Vii pakk: ','Tallinna Tehnikaülikooli raamatukogu ja aula peauks',' · 1200 m · 45 s · €18')
  assert.ok([...s].length<=MOST);assert.match(s,/^Vii pakk: Tallinna .*… · 1200 m · 45 s · €18$/);assert.equal(fit('Mine: ','Tartu'),'Mine: Tartu')
})
test('every module says its line through G.goal, with an id that tells what it is',()=>{
  for(const [f,s] of src){
    if(f!=='main.js'&&f!=='game.js')assert.doesNotMatch(s,/G\.objective=(?!=|'')/,f+': say it with G.goal(id, text), docs/ui/hud.md')
    for(const [,id,rest] of s.matchAll(/G\.goal\('(\w+)',(.{0,70})/g)){
      assert.ok(lines[id],f+': '+id+' is not in `lines` of goal-rules.js')
      const first=rest.match(/^(?:fit\()?'([^']*)/)?.[1];if(first&&!lines[id].dial)assert.ok(verbs.has(first.match(/^\p{L}*/u)[0])||/^F · /.test(first),f+': no verb first: '+first)
    }
    for(const [,id] of s.matchAll(/\b(?:about|aboutLine)\('(\w+)',\{/g))assert.ok(lines[id],f+': '+id)
  }
  for(const [id,s] of Object.entries(lines)){
    assert.ok(s.title||s.job,id);if(!s.job&&id!=='jobStep')assert.ok(s.what&&(s.gets||s.lose),id+' says what it is and what one has of it')
    if(s.job)assert.match(src.get('job-list.js'),new RegExp("(id:|game\\()'"+id+"'"),id+' is in the job book')
    for(const t of [s.what,s.lose])if(t)assert.match(t,/[.?!]$/,id)
  }
})
test('the lines of the work itself',()=>{
  for(const good_ in smuggle.goods)for(const town in smuggle.towns){
    const s=smuggle.fresh(),now=1e12;assert.ok(smuggle.start(s,good_,town,now,1e6))
    good(smuggle.lineOf(s.run,now));good(smuggle.lineOf(s.run,now+1e9));assert.match(smuggle.lineOf(s.run,now+1e9),/hilinenud, saad 40%/)
  }
  const r={to:{label:'Balti jaam'},pay:20,seconds:90,state:80,fragile:true,event:'',picked:true}
  for(const at of ['','Anna pakk üle'])for(const picked of [true,false])good(courier({...r,picked},{left:8,d:1200,at,label:'Tallinna Tehnikaülikooli peahoone ja raamatukogu'}))
  for(const w of works){good(islandLine(island(w)));good(islandLine({...island(w),held:true}))}
  for(const m of Object.values(missions))for(const s of m.steps){good(fit('Aita brigaadi · ',s.text),m.id);for(const d of s.do)good(order(d.text,d.kind==='choose'),m.id)}
  for(const firm in deals.firms)for(const step of ['terms','part','haggle','load','bring','seek','why','count','claim','end'])good(deals.goal({firm,step}))
  for(const out of ['water','hit','x'])good(hint({out}))
})
test('smuggling given up: the crate is lost, nothing is paid back, and never is it better than selling',()=>{
  const s=smuggle.fresh(),now=1e12,cost=smuggle.start(s,'kanad','Tartu',now,1e6),run=s.run
  const r=smuggle.drop(s)
  assert.equal(s.run,null);assert.equal(r.paid,0);assert.equal(r.profit,-cost);assert.equal(s.earned,-cost);assert.equal(s.trips,0);assert.equal(smuggle.drop(s),null)
  for(const wanted of [0,5])for(const at of [now,now+1e9])assert.ok(smuggle.settle(run,at,wanted).profit>r.profit)
  assert.ok(smuggle.revive(JSON.parse(JSON.stringify(s))).last.dropped)
  const giveUp=src.get('smuggle.js').match(/function giveUp\(\)\{[\s\S]*?\n\}/)[0];assert.doesNotMatch(giveUp,/earn\(|money/)
})
