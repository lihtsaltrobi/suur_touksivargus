// B1624: every earning carries its reason (public/earn.js) and the server keeps it in money_log (server/money.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {earn} from '../public/earn.js'
import {makePurse,wallet} from '../public/purse.js'
import {moneyStore,start} from '../server/money.mjs'

const T='tab-aaaaaaaa'

test('earn() adds to a plain stats object and ignores nothing-earnings',()=>{
  const s={money:5}
  assert.equal(earn(s,12.4,'work'),12);assert.equal(s.money,17)
  assert.equal(earn(s,0,'work'),0);assert.equal(earn(s,-3,'work'),0);assert.equal(earn(s,NaN,'work'),0)
  assert.equal(s.money,17)
})

test('on the purse-backed stats an earning goes to the server with its reason',()=>{
  const p=makePurse({tab:T,later:f=>f()}),sent=[]
  p.bind({send:o=>sent.push(o),online:()=>true})
  p.receive({hello:true,cash:100,rev:0,ack:0})
  const stats=wallet({},p)
  earn(stats,30,'fishing')
  assert.deepEqual(sent.at(-1),{money:{seq:1,d:30,why:'fishing',clamp:undefined}})
  assert.equal(stats.money,130)
  stats.money+=5 // an untagged write still goes, as 'game'
  assert.equal(sent.at(-1).money.why,'game')
})

test('the server logs each earning and refusal with its reason; spending is not logged',()=>{
  const m=moneyStore(':memory:',{MONEY_CREDIT_MAX:'100'})
  m.open('me',T,1)
  m.change('me',T,1,40,2,{why:'race'})
  m.change('me',T,2,-10,3,{why:'shop'})
  m.change('me',T,3,500,4,{why:'poker'}) // over the single-credit cap
  m.change('me',T,4,7,5,{why:'Bad Reason!'})
  m.earn('me',9,6,'dividend')
  assert.deepEqual(m.log('me').map(r=>[r.d,r.why,r.ok,r.note]),[[9,'dividend',1,null],[7,'game',1,null],[500,'poker',0,'earn'],[40,'race',1,null]])
  assert.equal(m.state('me',7).cash,start+40-10+7+9)
  m.close()
})

test('every client earning site names its reason (no bare stats.money+=)',()=>{
  const files=[]
  const walk=d=>{for(const e of readdirSync(d,{withFileTypes:true})){const f=d+'/'+e.name;if(e.isDirectory())walk(f);else if(f.endsWith('.js'))files.push(f)}}
  walk(fileURLToPath(new URL('../public',import.meta.url)))
  const bare=files.filter(f=>!/(bank-rules|earn)\.js$/.test(f)&&/\b(?:w|world)?\.?stats\.money\+=/.test(readFileSync(f,'utf8')))
  assert.deepEqual(bare,[])
})

test('each kind of earning has its own caps on top of the overall ones',async()=>{
  const {caps}=await import('../public/earn-rules.js')
  const m=moneyStore(':memory:',{})
  m.open('me',T,1)
  let seq=0
  const pay=(d,why,now)=>m.change('me',T,++seq,d,now,{why}).result
  assert.deepEqual(pay(caps.fishing.each+1,'fishing',10),{ok:false,why:'earn'}) // over one catch's worth
  let got=0
  for(let i=0;i<500;i++)if(pay(caps.fishing.each,'fishing',20).ok)got+=caps.fishing.each
  assert.ok(got<=caps.fishing.hour&&got>caps.fishing.hour-caps.fishing.each,'an hour of fishing at most')
  assert.equal(pay(30,'race',30).ok,true,'another kind still pays')
  assert.equal(pay(300,'game',40).ok,true,'an untagged change has only the overall caps')
  assert.equal(pay(caps.fishing.each,'fishing',20+3600000).ok,true,'the bucket fills again')
  m.close()
})

test('every reason the client uses is a known kind, and the caps are sane',async()=>{
  const {caps}=await import('../public/earn-rules.js')
  const used=new Set(),walk=d=>{for(const e of readdirSync(d,{withFileTypes:true})){const f=d+'/'+e.name
    if(e.isDirectory())walk(f);else if(f.endsWith('.js'))for(const x of readFileSync(f,'utf8').matchAll(/\bearn\([^,]+,[^,]+,'([a-z-]+)'\)/g))used.add(x[1])}}
  walk(fileURLToPath(new URL('../public',import.meta.url)))
  const open=['poker','rob'] // bounded only by the overall caps
  assert.deepEqual([...used].filter(w=>!caps[w]&&!open.includes(w)),[])
  for(const [k,c] of Object.entries(caps))assert.ok(c.each>0&&c.hour>=c.each,k)
})
