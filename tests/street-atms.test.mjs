// B1909: the cash machines of all Estonia: where they are, where they stand, whose they are and what another bank's costs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
process.env.OFFLINE='1'
const {banks,bankOf,guestFee,fresh,revive,deposit,withdraw,withdrawable,depositFee,withdrawFee,atmName}=await import('../public/bank-rules.js')
const {open,press,tick,rows,feeLine,feeOf,guest}=await import('../public/atm-rules.js')
const {around,broken,atWall,find,settle,houseOf,slack,size}=await import('../public/atm-place-rules.js')
const {atms,atmsAt,atmNear}=await import('../server/atms.mjs')
const {moneyStore}=await import('../server/money.mjs')
const {purse}=await import('../server/msg/money.mjs')
const {merged,shareOut}=await import('../tools/pack-atms.mjs')

const file=JSON.parse(readFileSync(new URL('../server/atms.json',import.meta.url)))
const [kalev,toomas,veski]=banks,T='tab-aaaaaaaa'
const street=b=>({...b,street:true}),see=(here,bank,balance,cash)=>({here,a:{...fresh(),bank,balance},cash,name:'Mari'})
const menu=v=>tick('1234'.split('').reduce((s,k)=>press(s,v,k),open(v)))

test('the machines of the whole country, of the three made-up banks evenly, with no real name and the map\'s credit',()=>{
  assert.ok(atms.length>380&&atms.length<600,String(atms.length))
  assert.match(file.credit,/OpenStreetMap/);assert.match(file.license,/ODbL/)
  for(const b of banks){const n=atms.filter(q=>q.bank===b.id).length;assert.ok(Math.abs(n-atms.length/3)<atms.length*.03,b.id+' '+n)}
  assert.doesNotMatch(JSON.stringify(file),/swed|seb\b|luminor|coop|lhv|citadele|nordea|danske|euronet/i)
  // One for those side by side, and none on top of a branch.
  for(const [i,q] of atms.entries()){
    for(let k=i+1;k<atms.length;k++)assert.ok(Math.hypot(atms[k].x-q.x,atms[k].z-q.z)>=2.4)
    for(const b of banks)assert.ok(Math.hypot(b.x-q.x,b.z-q.z)>5)
  }
})
test('machines side by side are one, and a refresh of the map leaves each its bank',()=>{
  const list=merged([{kind:'bank',x:5000,z:0},{kind:'atm',x:5008,z:0},{kind:'atm',x:5012,z:0},{kind:'atm',x:5040,z:0},{kind:'atm',x:banks[0].x+3,z:banks[0].z}])
  assert.deepEqual(list.map(q=>[q.kind,q.x]),[['atm',5008],['atm',5040]])
  const make=()=>Array.from({length:9},(_,k)=>({x:9000+k*50,z:0})),first=shareOut(make())
  for(const b of banks)assert.equal(first.filter(q=>q.bank===b.id).length,3)
  const again=shareOut([{x:8990,z:300},...make().map(q=>({...q,x:q.x+4}))],first)
  assert.deepEqual(again.slice(1).map(q=>q.bank),first.map(q=>q.bank))
})
// A house 20 × 10 m, a street along its south side with a pavement between, a yard behind.
const house=houseOf({line:[[-10,-10],[10,-10],[10,0],[-10,0]]}),road={line:[[-60,8],[60,8]],width:7}
const w=(more={})=>around({houses:[house],ways:[road],...more},0,0)
test('on a car park a machine only stands along a wall and in no parking place',()=>{
  const lot=houseOf({line:[[-60,-60],[60,-60],[60,60],[-60,60]]})
  const free={x:30,z:30,a:0};assert.ok(broken(around({lots:[lot]},30,30),free).includes('lot'))
  assert.ok(!broken(around({},30,30),free).length)
  const good=find(w({}),0,0);assert.ok(good&&!good.free)
  assert.ok(!broken(w({lots:[lot]}),good).includes('lot')) // its back is at the house
  assert.ok(broken(w({bays:[{x:good.x+2.5*Math.sin(good.a),z:good.z+2.5*Math.cos(good.a),a:good.a}]}),good).includes('bay'))
})
test('a point in a house goes to its wall by the street, back to it, facing out',()=>{
  const q=find({houses:[house],ways:[road]},2,-6)
  assert.equal(q.free,false);assert.ok(Math.abs(q.z-size.back)<.1&&Math.abs(q.a)<1e-6,JSON.stringify(q));assert.deepEqual(broken(w(),q),[])
})
test('every rule: carriageway, rails, water, house, room in front, doorway, another machine, a footpath, closed ground',()=>{
  const q={x:0,z:.43,a:0}
  assert.deepEqual(broken(w(),q),[])
  assert.deepEqual(broken(w({ways:[{line:[[-60,3],[60,3]],width:4}]}),q),['road'])
  assert.deepEqual(broken(w({tracks:[[[-60,4],[60,4]]]}),q),['rails'])
  assert.deepEqual(broken(w({wet:(x,z)=>z>1}),q),['water'])
  assert.deepEqual(broken(w(),{...q,z:-3}),['house','front'])
  assert.deepEqual(broken(w({houses:[house,houseOf({line:[[-3,1.4],[3,1.4],[3,3],[-3,3]]})]}),q),['front'])
  assert.deepEqual(broken(w({doors:[{x:1,z:1}]}),q),['door'])
  assert.deepEqual(broken(w({machines:[{x:2,z:.4}]}),q),['machine'])
  assert.deepEqual(broken(w({ways:[{line:[[-9,.6],[9,.6]],width:2}]}),q),['path'])
  assert.deepEqual(broken(w({closed:()=>true}),q),['ground'])
  // Beside the door, not in it.
  const beside=atWall(w({doors:[{x:0,z:.5}]}),{x:0,z:.4});assert.ok(Math.abs(beside.x)>=1.9&&Math.abs(beside.x)<3)
})
test('a tile that draws the wall elsewhere moves the machine to it, never past the server\'s slack',()=>{
  const at={x:0,z:size.back+.03,a:0,free:false},moved=houseOf({line:[[-10,-10],[10,-10],[10,1.2],[-10,1.2]]})
  const q=settle({houses:[moved],ways:[road]},at)
  assert.ok(Math.abs(q.z-1.2-size.back)<.1);assert.ok(Math.hypot(q.x-at.x,q.z-at.z)<=slack)
  assert.equal(settle({houses:[],ways:[road]},at).free,true)
  assert.equal(settle({houses:[houseOf({line:[[-50,-50],[50,-50],[50,50],[-50,50]]})]},at),null)
})
test('the packed places keep every rule on the bundled map',{timeout:60000},async()=>{
  const {world}=await import('../tools/atm-world.mjs')
  for(let i=5;i<atms.length;i+=16){
    const q=atms[i],near=around(await world(q.x,q.z,{machines:atms.filter(o=>o!==q)}),q.x,q.z,30)
    assert.deepEqual(broken(near,q),[],i+' '+q.x+' '+q.z)
  }
})
test('another bank\'s machine: its own bank\'s terms and €2 each time, shown before the money moves',()=>{
  assert.equal(guestFee,2)
  const v=see(street(toomas),'kalev',1000,500);assert.ok(guest(v))
  let s=menu(v),r=rows(s,v)
  assert.deepEqual(r.slice(0,4).map(q=>q.go),['out','in','balance','move']);assert.match(r[0].sub,/€2/)
  s=press(s,v,0);assert.equal(feeLine('out',v),'€5 + €2 (teise panga automaat)');assert.equal(feeLine('in',v),'€2 (teise panga automaat)')
  assert.equal(rows(s,v)[5].go,993,'all of it: the fees fit in')
  s=press(s,v,2);assert.deepEqual(s.op,{withdraw:100});assert.equal(s.bill.fee,7)
  // The own machine and the branches as before: no fee more, and a branch serves its own customers only.
  assert.equal(feeLine('out',see(street(kalev),'kalev',10,10)),'€5');assert.equal(feeOf('out',see(kalev,'kalev',10,10),5),5)
  const branch=see(toomas,'kalev',1000,500);assert.ok(!guest(branch));assert.deepEqual(rows(menu(branch),branch)[0].go,'move')
  // Without an account one is opened with the machine's bank, as at the branch.
  const none=see(street(veski),'',0,500);assert.ok(!guest(none));assert.equal(press(menu(none),none,0).op.choose,'veski')
})
test('no round trip at any machine makes money',()=>{
  for(const b of banks)for(const n of [1,2,3,4,5,50,999,1000])for(const away of [false,true]){
    const a={...fresh(),bank:b.id,balance:300},stats={money:1000},had=1300
    deposit(a,stats,n,false,away);assert.ok(stats.money+a.balance<=had)
    withdraw(a,stats,withdrawable(a,away),away);assert.ok(stats.money+a.balance<=had&&a.balance>=0&&stats.money>=0)
    assert.ok(depositFee(b,n,true)===depositFee(b,n)+2&&withdrawFee(b,n,true)===withdrawFee(b,n)+2)
  }
})
test('the server decides whose machine stands there and what it costs',()=>{
  const m=moneyStore(':memory:',{}),q=atms.find(o=>o.bank==='toomas'&&!atmNear('kalev',o.x,o.z,20)&&!atmNear('veski',o.x,o.z,20))
  const own=atms.find(o=>o.bank==='kalev'&&!atmNear('toomas',o.x,o.z,20)),sent=[]
  const s={money:{tab:T}},p={uid:'me',room:'city',x:0,z:0},w={money:m,peers:new Map(),send:(_,o)=>sent.push(o)};let seq=0
  m.open('me',T,1)
  const op=(at,bank)=>{Object.assign(p,{x:at.x+1,z:at.z+1});purse.money({money:{seq:++seq,bank}},{s,p,now:1,c:{credits:99},w});return sent.at(-1).money}
  const far={x:60000,z:60000}
  assert.equal(op(far,{choose:'kalev'}).result.ok,false)
  assert.equal(op(q,{choose:'kalev'}).result.ok,false,'only the bank whose machine it is')
  assert.equal(op(own,{choose:'kalev'}).result.ok,true,'an account at a street machine')
  let r=op(own,{deposit:100,via:'kalev'});assert.deepEqual([r.cash,r.bank.balance],[150,100],'the own one: no fee')
  r=op(q,{deposit:50,via:'toomas'});assert.deepEqual([r.cash,r.bank.balance],[100,148],'another one: €2')
  r=op(q,{withdraw:20,via:'toomas',fee:0,guest:false});assert.deepEqual([r.cash,r.bank.balance],[120,121],'€5 + €2, whatever the page says of the fee')
  // Claims that are not so: nothing moves.
  for(const [at,o] of [[q,{withdraw:20}],[q,{withdraw:20,via:'kalev'}],[q,{withdraw:20,via:'veski'}],[far,{withdraw:20,via:'toomas'}],[own,{withdraw:20,via:'toomas'}],
    [toomas,{withdraw:20,via:'toomas'}],[q,{withdraw:20,via:'nope'}],[q,{withdraw:20,via:{id:'toomas'}}],[q,{withdraw:20,via:null}],[q,{withdraw:-20,via:'toomas'}],[q,{withdraw:1e9,via:'toomas'}],[q,{withdraw:20.5,via:'toomas'}],[q,{deposit:1,via:'toomas'}]]){
    const u=op(at,o);assert.equal(u.result.ok,false,JSON.stringify(o));assert.deepEqual([u.cash,u.bank.balance],[120,121])
  }
  p.room='bar';purse.money({money:{seq:++seq,bank:{withdraw:20,via:'toomas'}}},{s,p,now:1,c:{credits:99},w});assert.equal(sent.at(-1).money.result.ok,false,'not from a room')
  // The branch as before, for a page from before this too.
  p.room='city';r=op(kalev,{withdraw:20});assert.deepEqual([r.result.ok,r.cash,r.bank.balance],[true,140,96])
  assert.equal(revive(r.bank).balance,96);m.close()
})
test('a tile gets its machines, the big map all, and the search the nearest of each bank',async()=>{
  const {data,country,streetSearch}=await import('../server/geo.mjs'),{search}=await import('../public/address-search.js')
  const q=atms[200],tile=await data('tile',Math.round(q.x/300),Math.round(q.z/300))
  assert.ok(tile.atms.includes(q));assert.equal(atmsAt(9999,9999).length,0)
  const map=JSON.parse(gunzipSync(country)).atms
  assert.equal(map.length,atms.length);assert.equal(banks[map[200][2]].id,q.bank)
  const list=search(streetSearch(),'sularahaautomaat',q,8)
  assert.equal(list.length,3);assert.equal(list[0].name,atmName(q.bank));assert.ok(Math.hypot(list[0].x-q.x,list[0].z-q.z)<2)
})
test('all of a tile\'s machines are one shape, from afar a plain one',async()=>{
  const {joined,body}=await import('../public/atm-art.js')
  const list=Array.from({length:4},(_,k)=>({x:100+k*9,y:5,z:50,a:k,b:banks[k%3]})),o={x:113,y:5,z:50}
  const near=joined(list,o,false),far=joined(list,o,true)
  assert.ok(near.attributes.position.count/3/4<=252);assert.ok(far.attributes.position.count/3/4<=48)
  near.computeBoundingBox();assert.ok(near.boundingBox.max.y<2.1&&near.boundingBox.min.x>-15);assert.ok(body)
})
