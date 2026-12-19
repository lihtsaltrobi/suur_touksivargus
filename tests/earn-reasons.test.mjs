// B1624: every earning carries its reason (public/earn.js) and the server keeps it in money_log (server/money.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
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
  m.change('me',T,1,40,2,{why:'fishing'})
  m.change('me',T,2,-10,3,{why:'shop'})
  m.change('me',T,3,500,4,{why:'race'}) // over the single-credit cap
  m.change('me',T,4,7,5,{why:'Bad Reason!'})
  m.earn('me',9,6,'dividend')
  assert.deepEqual(m.log('me').map(r=>[r.d,r.why,r.ok,r.note]),[[9,'dividend',1,null],[7,'game',1,null],[500,'race',0,'earn'],[40,'fishing',1,null]])
  assert.equal(m.state('me',7).cash,start+40-10+7+9)
  m.close()
})

test('every client earning site names its reason (no bare stats.money+=)',()=>{
  const files=[]
  const walk=d=>{for(const e of readdirSync(d,{withFileTypes:true})){const f=d+'/'+e.name;if(e.isDirectory())walk(f);else if(f.endsWith('.js'))files.push(f)}}
  walk(new URL('../public',import.meta.url).pathname)
  const bare=files.filter(f=>!/(bank-rules|earn)\.js$/.test(f)&&/\b(?:w|world)?\.?stats\.money\+=/.test(readFileSync(f,'utf8')))
  assert.deepEqual(bare,[])
})
