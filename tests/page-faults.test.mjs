// B1985: faults in the players' browsers in the server's log.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {book,minds,most,ours,partOf,place,sends} from '../public/fault-report-rules.js'
import {again,clean,mask,pageFaults,vocabulary} from '../server/page-faults.mjs'

const O='https://game.example',A='a'.repeat(40),B='b'.repeat(40)
test('the place is the first file of the game in a stack of any browser, without the version folder',()=>{
  assert.deepEqual(place('ReferenceError: policy is not defined\n    at offend ('+O+'/build/'+A+'/police-play.js:359:7)\n    at '+O+'/game.js:1:2',O),{file:'police-play.js',line:359,col:7})
  assert.deepEqual(place('offend@'+O+'/plugins/bar/index.js?v=2:3:4\n@'+O+'/x.js:1:1',O),{file:'plugins/bar/index.js',line:3,col:4})
  assert.equal(place('at x (chrome-extension://abc/content.js:1:2)\nat https://else.where/a.js:1:1',O),null)
  assert.equal(ours(O+'/?test',O),null);assert.equal(ours(O+'/build/'+A+'/main.js',O),'main.js')
  assert.equal(partOf('tile part "jõuluturg" left out at 1,2:'),'jõuluturg');assert.equal(partOf('hook 3'),undefined)
})
test('the network and what the browser refuses are no faults of the code',()=>{
  assert.ok(minds('TypeError','x is not a function')&&minds(undefined,'script did not load')&&minds('TypeError','Failed to fetch dynamically imported module: https://x/a.js'))
  for(const [n,m] of [['AbortError','aborted'],['NotAllowedError','play() failed'],['TypeError','Failed to fetch'],['Error','http 404'],['','Script error.'],['','']])assert.ok(!minds(n,m),n+m)
})
test('a visit tells of five faults in three sendings at most, each with the count since the last',()=>{
  const b=book(),f=i=>({message:'m'+i,file:'a.js',line:i})
  assert.ok(b.add(f(1)));assert.ok(!b.add(f(1)));assert.equal(b.take()[0].count,2);assert.deepEqual(b.take(),[])
  for(let i=0;i<90;i++)b.add(f(i%9))
  const l=b.take();assert.equal(l.length,most);assert.equal(l[0].count,10);assert.ok(!('told' in l[0]))
  b.add(f(1));assert.equal(b.take().length,1);b.add(f(1));assert.deepEqual(b.take(),[]);assert.equal(sends,3)
})

const real=await vocabulary(new URL('../public/',import.meta.url).pathname)
test('what the browsers say stays readable',()=>{
  const m=s=>mask(s,real.words)
  for(const s of ['policy is not defined',"Can't find variable: policy","Cannot read properties of undefined (reading 'position')",'Cannot access state before initialization','town.current is not a function','Assignment to constant variable.','Maximum call stack size exceeded'])assert.equal(m(s),s)
  assert.equal(m("The requested module './policy.js' does not provide an export named 'policy'"),"The requested module '…' does not provide an export named 'policy'")
  assert.equal(m('ootas üle 20 s'),'ootas üle # s') // the game's own Error
})
test('what a graphics driver says of our renderer stays readable',()=>{
  const m=s=>mask('graphics: '+s,real.words)
  assert.equal(m('nvidia turing: device lost, unknown, programs 89 failed 2'),'graphics: nvidia …: device lost, unknown, programs # failed #')
  assert.equal(m('our renderer did not start'),'graphics: our renderer did not start')
  assert.match(m('Binding size (128) of [Buffer "Priidik"] is smaller than the minimum binding size (256).'),/^graphics: Binding size \(#\) of \[Buffer '…'\] is .*binding size \(#\)/)
})
test('names, chat, numbers and addresses never get through',()=>{
  const m=s=>mask(s,real.words)
  assert.equal(m('Unexpected token \'h\', "hello all, meet me at Viru 4" is not valid JSON'),"Unexpected token '…', '…' is not valid JSON")
  assert.equal(m('Unexpected token \'k\', "kill all player'),"Unexpected token '…', '…'")
  assert.equal(m("Cannot read properties of undefined (reading 'Tõnu-Mari')"),"Cannot read properties of undefined (reading '…')")
  assert.equal(m('no colour Priidik Kõrvits at -1234.5, 77'),'no colour … at -# #')
  assert.equal(m('Failed to fetch dynamically imported module: https://10.0.0.7:8080/build/x/a.js?name=Priidik'),'Failed to fetch dynamically imported module: …')
  for(const s of ['Priidik','10.0.0.7','kiri@näide.ee','Raekoja plats 7'])assert.ok(!/Priidik|10\.|kiri|näide|Raekoja|7/.test(m('undefined is not '+s)),m(s))
  assert.ok(m('x'.repeat(9000)+' of '.repeat(999)).length<=160)
})
test('only files of the game, known parts, stages and versions are written',()=>{
  const f={message:'policy is not defined',file:'police-play.js',line:359,col:7,stage:'play',count:3}
  assert.deepEqual(clean(f,A,real),{message:f.message,at:'police-play.js:359',file:f.file,stage:'play',version:'aaaaaaa',count:3})
  assert.equal(clean({...f,file:'../server.mjs'},A,real),null);assert.equal(clean({...f,file:'Priidik.js'},A,real),null)
  assert.equal(clean({...f,message:7},A,real),null);assert.equal(clean(null,A,real),null)
  const odd=clean({...f,line:'1; x',stage:'Priidik',part:'Priidik',count:1e9},'Priidik',real)
  assert.deepEqual([odd.at,odd.stage,odd.part,odd.version,odd.count],['police-play.js:0:7','?','…','?',1])
  assert.equal(clean({...f,part:'jõuluturg'},A,real).part,'jõuluturg')
})

test('the log says at once what is new, then counts, and knows an old fault again in the next version',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'faults-'));t.after(()=>rmSync(dir,{recursive:true}))
  const said=[],make=()=>pageFaults({path:join(dir,'f.db'),read:async()=>real,log:(...a)=>said.push(a)})
  const old={message:'policy is not defined',file:'police-play.js',line:359,stage:'play',count:2},o=(build,...faults)=>({build,faults})
  let p=make()
  await p.take(o(A,old),1e12);assert.deepEqual(said.pop(),['error','page-fault',{message:old.message,at:'police-play.js:359',part:undefined,stage:'play',version:'aaaaaaa',new:true,count:2}])
  await p.take(o(A,old),1e12+1000);await p.take(o(A,{...old,count:5}),1e12+2000);assert.equal(said.length,0)
  p.sweep(1e12+again);assert.equal(said.pop()[2].count,7);p.sweep(1e12+2*again);assert.equal(said.length,0)
  await p.take(o(A,old),1e12+3*again);assert.equal(said.pop()[2].count,2)
  await p.take(o(A,old),1e12+3*again+1);p.close();assert.equal(said.pop()[2].count,2,'nothing counted is lost at a restart')
  p=make()
  await p.take(o(B,{...old,line:400},{...old,message:'town is not defined'}),1e12+4*again)
  assert.deepEqual(said.map(([l,,f])=>[l,f.new,f.since,f.at]),[['warn',undefined,'aaaaaaa','police-play.js:400'],['error',true,undefined,'police-play.js:359']])
  p.close()
})
test('an address sends ten times, then once a minute; a flood of made-up faults stops at sixty lines',async()=>{
  const said=[],p=pageFaults({read:async()=>real,log:(...a)=>said.push(a),ipOf:r=>r.ip}),q={ip:'1.2.3.4'}
  for(let i=0;i<10;i++)assert.equal(p.admit(q,1e12),null)
  assert.equal(p.admit(q,1e12),60);assert.equal(p.admit({ip:'1.2.3.5'},1e12),null);assert.equal(p.admit(q,1e12+60001),null)
  const files=[...real.files].slice(0,300)
  for(const file of files)await p.take({build:A,faults:[{message:'town is not defined',file,line:3,stage:'play',count:1}]},1e12)
  assert.equal(said.length,60)
  assert.equal(await p.take({build:A,faults:Array(50).fill({message:'x',file:'main.js'})},1e12),most)
  for(const bad of [null,7,{},{faults:'x'},{faults:[null,[],7]}])assert.equal(await p.take(bad,1e12),0)
  p.close()
})
