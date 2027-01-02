// B2457: what marks a thing of the almanac as tried (public/tried-rules.js), and the game really says it (public/tried.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import './page-stub.mjs'
import {MOST,revive,sentAs,marks,stands,before,next} from '../public/tried-rules.js'
import {cleanText,keyCap} from '../public/progress-rules.js'
const {things,groups}=await import('../public/almanac-list.js')
const {counted}=await import('../public/stats-rules.js')
const {ways}=await import('../public/travel-rules.js')
const {icons}=await import('../public/phone-ui.js')
const thing=id=>things.find(t=>t.id===id),read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('what is kept is clean, short and fits the progress',()=>{
  assert.deepEqual(revive(null),{open:false,done:[]})
  assert.deepEqual(revive({open:1,done:['saun','saun','<b>',5,'x'.repeat(40)]}),{open:false,done:['saun']})
  const many={open:true,done:Array.from({length:900},(_,i)=>'proov'+[...String(i)].map(c=>'abcdefghij'[c]).join(''))}
  assert.equal(revive(many).done.length,MOST);assert.ok(cleanText('proovitud',many).length<keyCap)
  assert.ok(things.length<=MOST,'raise MOST in tried-rules.js');assert.deepEqual(revive({open:true,done:things.map(t=>t.id)}).done,things.map(t=>t.id))
})
test('a message says which it is, never what a player wrote',()=>{
  assert.deepEqual(sentAs({zoo:{o:'ticket',n:2}}),['sent zoo','sent zoo.o','sent zoo.o=ticket','sent zoo.n'])
  assert.ok(!sentAs({dm:{to:4,text:'Tere, kuidas läheb?'}}).join().includes('Tere'))
  assert.deepEqual(sentAs({chat:'salajane jutt'}),['sent chat'])
})
test('a hint done, a room, a message, a place and the book of results each mark their own',()=>{
  const press=things.find(t=>t.tried.press),room=things.find(t=>t.tried.room),by=h=>things.filter(t=>marks(t,h)).map(t=>t.id)
  assert.ok(by('press '+press.tried.press[0]+' · €4').includes(press.id));assert.ok(by('room '+[].concat(room.tried.room)[0]).includes(room.id))
  assert.ok(by('sent gift').includes(things.find(t=>t.tried.sent?.includes('gift')).id));assert.deepEqual(by('sent pos'),[]);assert.deepEqual(by('press '),[])
  const near=things.find(t=>t.tried.near&&t.at),at=[].concat(near.at),state={p:{x:at[0].x+5,z:at[0].z},G:{},stats:{},copter:{}}
  assert.ok(stands(near,state,at,true));assert.ok(!stands(near,state,at,false));assert.ok(!stands(near,{...state,p:{x:9e6,z:0}},at,true))
  const gone=things.find(t=>t.tried.went),[way,m]=Object.entries(gone.tried.went)[0]
  assert.ok(before(gone,{far:{[way]:m}}));assert.ok(!before(gone,{far:{[way]:m-1}}));assert.ok(!before(gone,null))
})
test('the cues are names the game has',()=>{
  const kinds=new Set(['press','room','sent','deed','paid','app','is','near','went','did'])
  for(const t of things){
    for(const k in t.tried)assert.ok(kinds.has(k),t.id+': '+k)
    if(t.tried.is)t.tried.is({p:{},G:{},stats:{},copter:{}})
    for(const k in t.tried.went||{})assert.ok(ways.some(q=>q[0]===k),t.id+': no way '+k)
    if(t.tried.did)assert.ok(counted.includes(t.tried.did),t.id+': no count '+t.tried.did)
    assert.ok(!t.tried.near||t.at||t.plugin,t.id+': near what?')
  }
  const press=things.flatMap(t=>(t.tried.press||[]).map(l=>[t.id,l])) // a hint marks one thing: 'Istu' was every car and bench
  for(const [a,l] of press)for(const [b,m] of press)assert.ok(a===b||!m.startsWith(l),a+' is marked by the hint of '+b+': '+m)
  for(const [id,,i] of groups)assert.ok(icons[i],id+': no icon '+i)
})
test('three to try next: near ones first, one of a group, nothing tried',()=>{
  const q=(id,group,d,needs)=>({t:{id,group,needs},d}),l=[q('a','x',10),q('b','x',20),q('c','y',500,'raha'),q('d','z',900),q('e','w',Infinity),q('f','v',30)]
  assert.deepEqual(next(l,new Set(['a'])).map(r=>r.t.id),['b','f','d'])
  assert.deepEqual(next(l,new Set(['a','b','c','d','f'])),[])
})
test('the list comes only when it is needed, and both ways to do a hint are heard',()=>{
  const s=read('tried.js');assert.doesNotMatch(s,/^import .*(almanac|try-app)/m);assert.match(s,/import\('\.\/almanac-list\.js'\)/)
  assert.match(read('keys.js'),/doHint\(\)/);assert.match(read('actions.js'),/doHint\(\)/);assert.match(read('net.js'),/net\.heard\?\./)
})
