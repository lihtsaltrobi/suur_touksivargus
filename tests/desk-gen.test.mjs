// B1566: the generated desk tickets (server/desk-gen.mjs) are right and unambiguous. Every ticket is checked again from
// what the browser is shown (view) and the stored answer, by running it here on its own: the JS in a fresh vm, the
// patterns with RegExp, the SQL in a database built from the tables the ticket prints, the log's conclusions from its lines.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {DatabaseSync} from 'node:sqlite'
import {generate,judge,view,lit,logFacts} from '../server/desk-gen.mjs'
import {levels} from '../public/desk-rules.js'

const per=150 // tickets per level, 600 in all
const all=[]
for(let L=0;L<levels.length;L++)for(let i=0;i<per;i++){const seed=(i*2654435761+L*7919)>>>0;all.push({L,seed,t:generate(seed,L)})}
const of=kind=>all.filter(x=>x.t?.kind===kind)

function evaluate(code,calls){
  const ctx=vm.createContext({out:[]},{microtaskMode:'afterEvaluate'})
  vm.runInContext(code+'\n;const show='+lit+';\n'+calls.map((c,i)=>
    `try{Promise.resolve(${c}).then(v=>{out[${i}]=show(v)},e=>{out[${i}]='!'+e.name})}catch(e){out[${i}]='!'+e.name}`).join('\n'),ctx,{timeout:500})
  return calls.map((_,i)=>ctx.out[i])
}
function prints(code){
  const ctx=vm.createContext({lines:[]})
  vm.runInContext('const console={log:(...a)=>lines.push(a.map(String).join(" "))};\n'+code,ctx,{timeout:500})
  return [...ctx.lines].join('\n')
}
const helpers=data=>data?.startsWith('Abifunktsioonid:\n')?data.slice(17).split('\nTestid:\n')[0]+'\n':''
const only=(list,pred)=>list.flatMap((x,i)=>pred(x,i)?[i]:[])

test('hundreds of tickets at every level come out, the same for the same seed, and show no answer',()=>{
  assert.equal(all.filter(x=>!x.t).length,0,'every seed gives a ticket')
  for(const {L,seed,t} of all){
    const v=view(t)
    assert.deepEqual(view(generate(seed,L)),v,'same seed, same ticket')
    for(const k of ['answer','results','right','shop','on','seed'])assert.ok(!(k in v),k+' stays on the server')
    assert.match(v.id,/^(TÕUKS|VIGA|KOOD|REGEX|SQL|LOGI)-\d+$/)
    assert.equal(v.pay,levels[L].pay)
    assert.ok(v.title&&v.story&&v.legend&&JSON.stringify(v).length<4000,v.id)
    const list=v.many?v.findings:v.options
    assert.equal(new Set(list).size,list.length,'distinct options '+v.id)
    if(!v.many){
      assert.ok(Number.isInteger(t.answer)&&t.answer>=0&&t.answer<list.length)
      assert.equal(list.length,L===0||(L===1&&['bug','sql'].includes(t.kind))?3:4,t.kind+' at level '+L)
      for(let i=0;i<list.length;i++)assert.equal(judge(t,i).ok,i===t.answer,v.id)
      assert.ok(judge(t,t.answer).results.every(r=>r.ok)&&!judge(t,(t.answer+1)%list.length).results.every(r=>r.ok))
    }
  }
})

test('the harder kinds come with the levels',()=>{
  const kinds=L=>new Set(all.filter(x=>x.L===L).map(x=>x.t.kind))
  assert.deepEqual([...kinds(0)].sort(),['fix','log','output','regex'])
  for(const L of [1,2,3])for(const k of ['fix','bug','output','regex','sql','log'])assert.ok(kinds(L).has(k),k+' at level '+L)
  for(const {L,t} of of('sql'))assert.equal(/JOIN|GROUP BY/.test(t.code+t.options.join()),L>=2&&/JOIN|GROUP BY/.test(t.code+t.options.join()),'no joins or groups below senior')
  assert.ok(of('sql').some(x=>x.L===3&&/LEFT JOIN|HAVING/.test(x.t.options.join())))
  assert.ok(of('bug').some(x=>/Promise/.test(x.t.results[x.t.answer][0].text)),'a missing await')
  assert.ok(of('bug').some(x=>/null/.test(x.t.results[x.t.answer][0].text)),'a missing null check')
  for(const {L,t} of of('log'))assert.equal(t.findings.length,[4,5,5,6][L])
})

test('fix: exactly one line makes the shown tests pass, run here from the shown code',()=>{
  for(const {t} of of('fix')){
    const tests=t.data.split('Testid:\n')[1].split('\n').map(l=>l.split(' → ')),calls=tests.map(x=>x[0]),want=tests.map(x=>x[1])
    const pass=only(t.options,o=>evaluate(helpers(t.data)+t.code.replace('___',()=>o),calls).join('\u0000')===want.join('\u0000'))
    assert.deepEqual(pass,[t.answer],t.id+' '+t.code)
  }
})

test('bug: the shown code fails the named test, one line differs from the working code, and that line is the answer',()=>{
  for(const {t} of of('bug')){
    const shown=t.code.split('\n').map(l=>l.replace(/^ ?\d+ {2}/,'')),right=t.right.split('\n')
    const [,call,want,got]=t.story.match(/Test: (.+) peaks andma (.+), aga annab (.+)\.$/m)
    const pre=helpers(t.data)
    assert.equal(evaluate(pre+right.join('\n'),[call])[0],want,t.id)
    assert.equal(evaluate(pre+shown.join('\n'),[call])[0],got.replace(/^viga /,'!'),t.id)
    assert.notEqual(want,got)
    const diff=only(shown,(l,i)=>l!==right[i])
    assert.equal(diff.length,1,t.id);assert.equal(shown.length,right.length)
    const lines=t.options.map(o=>{const m=o.match(/^Rida (\d+): (.*)$/);assert.equal(m[2],shown[m[1]-1].trim());return m[1]-1})
    assert.deepEqual(only(lines,i=>i===diff[0]),[t.answer],t.id)
  }
})

test('output: what the snippet really prints is exactly one option',()=>{
  for(const {t} of of('output'))assert.deepEqual(only(t.options,o=>o===prints(t.code)),[t.answer],t.id+' '+t.code)
})

test('regex: exactly one pattern matches every "peab" sample and none of the "ei tohi" ones',()=>{
  for(const {t} of of('regex')){
    const [yes,no]=t.data.split('\nEi tohi sobida:\n').map(b=>b.replace('Peab sobima:\n','').split('\n').map(s=>s.trim()))
    assert.ok(yes.length>=2&&no.length>=3)
    const fits=o=>{const re=new RegExp(o.slice(1,-1));return yes.every(s=>re.test(s))&&!no.some(s=>re.test(s))}
    assert.deepEqual(only(t.options,fits),[t.answer],t.id)
  }
})

// A printed table back into rows of cells.
const cells=block=>block.split('\n').map(l=>l.split(' | ').map(c=>c.trim()))
test('sql: run on the printed tables, exactly one clause gives the printed result',()=>{
  for(const {t} of of('sql')){
    const [tables,expected]=t.data.split('\n\nOodatud tulemus:\n'),db=new DatabaseSync(':memory:')
    for(const block of tables.split('\n\n')){
      const [name,...rest]=block.split('\n'),[head,...rows]=cells(rest.join('\n'))
      db.exec(`CREATE TABLE ${name}(${head.join(', ')})`)
      const ins=db.prepare(`INSERT INTO ${name} VALUES (${head.map(()=>'?').join(',')})`)
      for(const r of rows)ins.run(...r.map(c=>c==='NULL'?null:/^-?\d+$/.test(c)?Number(c):c))
    }
    const key=rows=>JSON.stringify(rows.map(r=>JSON.stringify(r)).sort())
    const want=key(cells(expected).slice(1))
    const result=o=>{try{return key(db.prepare(t.code.replace('___',()=>o)).all().map(r=>Object.values(r).map(v=>v===null?'NULL':String(v))))}catch{return '!'}}
    assert.deepEqual(only(t.options,o=>result(o)===want),[t.answer],t.id+' '+t.code)
    db.close()
  }
})

// Each conclusion a log ticket may offer, and how its truth is read from the log text alone.
const reading=[
  [/^Osa kliente sai sama arve kaks korda$/,log=>(log.match(/saadetud \d+ arvet/g)||[]).length>=2],
  [/^(\d+) klienti jäi arveta/,(log,m)=>new RegExp(`\\b${m[1]} kirjet jäeti vahele`).test(log)],
  [/^Andmebaasi päring aegus$/,log=>/katkestatud \(piir 30 s\)/.test(log)],
  [/^Makseteenus oli korra maas/,log=>/503 · proovin uuesti[^\n]*\n[^\n]*vastas 200/.test(log)],
  [/^Ketas sai täis/,log=>/ENOSPC/.test(log)],
  [/^E-posti teenuse võti on aegunud$/,log=>/401 · API võti aegunud/.test(log)],
  [/^Aruande koostajal sai mälu otsa$/,log=>/\(OOM\)/.test(log)],
  [/^Üks päring oli tavalisest üle saja korra aeglasem$/,log=>{const m=log.match(/aeglane päring: (\d+) ms \(tavaliselt (\d+) ms\)/);return !!m&&m[1]/m[2]>100}],
  [/^Moodul luges eelmise päeva sõite$/,log=>{const a=+log.match(/öine töö .* 2026-12-(\d+)/)[1],b=+log.match(/kuupäevaga 2026-12-(\d+)/)[1];return a-b===1}],
  [/^(Arvetel olid valed summad|Server oli vales ajavööndis|Klientide nimed olid valesti kirjutatud|Arveid saadeti tavalisest rohkem)$/,()=>false],
]
test('log: the right set is exactly the conclusions the log lines support, and judging needs all of them',()=>{
  assert.equal(logFacts.length,reading.length-1)
  for(const {t} of of('log')){
    const truth=t.findings.map(f=>{const r=reading.find(([re])=>re.test(f));assert.ok(r,'unknown conclusion '+f);return r[1](t.data,f.match(r[0]))})
    assert.deepEqual(only(truth,x=>x),t.answer,t.id+'\n'+t.data)
    assert.ok(t.answer.length>=1&&t.answer.length<t.findings.length)
    assert.ok(judge(t,[...t.answer].reverse()).ok)
    const wrong=t.findings.findIndex((_,i)=>!t.answer.includes(i))
    assert.equal(judge(t,[...t.answer,wrong]).ok,false);assert.equal(judge(t,t.answer.slice(1)).ok,false);assert.equal(judge(t,'x').ok,false)
  }
})
