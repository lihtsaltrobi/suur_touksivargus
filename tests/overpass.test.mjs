import test from 'node:test'
import assert from 'node:assert/strict'
import {overpass,overpassHosts} from '../server/geo.mjs'

// B1399: live houses outside the bundled map come from whichever Overpass mirror answers.
delete process.env.OFFLINE
const realFetch=globalThis.fetch
const hosts=overpassHosts.map(u=>new URL(u).host)
// up: hosts that answer; calls: every host asked, in order.
function stub(up){
  const calls=[]
  globalThis.fetch=async url=>{
    const host=new URL(url).host
    calls.push(host)
    if(!up.includes(host))throw Object.assign(TypeError('fetch failed'),{cause:{code:'ECONNREFUSED'}})
    return new Response(JSON.stringify({elements:[{type:'way'}]}))
  }
  return calls
}
function logged(fn){
  const lines=[],write=process.stderr.write
  process.stderr.write=s=>{lines.push(JSON.parse(s));return true}
  return fn().finally(()=>{process.stderr.write=write}).then(r=>[r,lines])
}
test.after(()=>{globalThis.fetch=realFetch})

test('every mirror down gives null and one warn line naming each reason',async()=>{
  const calls=stub([])
  const [json,lines]=await logged(()=>overpass('q','-17,49'))
  assert.equal(json,null)
  assert.deepEqual(calls,hosts)
  assert.equal(lines.length,1)
  assert.equal(lines[0].level,'warn')
  assert.equal(lines[0].event,'overpass-failed')
  assert.equal(lines[0].tile,'-17,49')
  assert.deepEqual(lines[0].failed.map(f=>[f.endpoint,f.reason]),hosts.map(h=>[h,'ECONNREFUSED']))
  // A second miss inside the minute stays quiet.
  const [,again]=await logged(()=>overpass('q','-17,49'))
  assert.equal(again.length,0)
})

test('a refused first mirror falls through to the second',async()=>{
  const calls=stub([hosts[1]])
  const [json]=await logged(()=>overpass('q','0,0'))
  assert.deepEqual(json.elements,[{type:'way'}])
  assert.deepEqual(calls,hosts.slice(0,2))
})

test('the mirror that answered last is asked first next time',async()=>{
  const calls=stub(hosts)
  await overpass('q','0,0')
  assert.deepEqual(calls,[hosts[1]])
})

test('a 200 with only a remark counts as a miss',async()=>{
  globalThis.fetch=async url=>new Response(JSON.stringify(new URL(url).host===hosts[1]?{elements:[],remark:'runtime error: timeout'}:{elements:[]}))
  const [json]=await logged(()=>overpass('q','0,0'))
  assert.deepEqual(json,{elements:[]})
})

test('OFFLINE asks nobody',async()=>{
  const calls=stub(hosts)
  process.env.OFFLINE='1'
  try{await assert.rejects(overpass('q','0,0'),/offline/)}finally{delete process.env.OFFLINE}
  assert.deepEqual(calls,[])
})

test('a broken mirror\'s XML error page is read as a miss and its reason kept',async()=>{
  globalThis.fetch=async url=>new URL(url).host===hosts[2]?new Response('{"elements":[]}'):new Response('<p><strong style="color:#FF0000">Error</strong>: runtime error: open64: 2 No such file</p>')
  const [json,lines]=await logged(()=>overpass('q','1,1'))
  assert.deepEqual(json,{elements:[]})
  assert.ok(lines[0].failed.every(f=>f.reason==='runtime error: open64: 2 No such file'))
})
