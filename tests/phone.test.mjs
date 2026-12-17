import test from 'node:test'
import assert from 'node:assert/strict'
import {messageText,messageLength,preview,record,forget,threadLength,contacts,unreadTotal,backFrom,appAt,iconLabel,mailbox} from '../public/phone.js'

test('tab mailbox survives refresh, honours local deletion and archives reused server IDs',()=>{
  const data=new Map(),storage=()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
  const a=mailbox('Kask',storage)
  a.connect(10)
  a.names.set(2,'Mänd')
  record(a.threads,2,{text:'tere',me:true,at:1})
  record(a.threads,2,{text:'tere ka',at:2})
  a.unread.set(2,1);a.save()
  assert.equal(mailbox('Paju',storage).threads.size,0)
  const b=mailbox('Kask',storage)
  assert.equal(b.connect(10),false)
  assert.equal(b.threads.get(2)[0].me,true)
  assert.equal(b.unread.get(2),1)
  forget(b.threads,2,b.threads.get(2)[0]);b.save()
  const c=mailbox('Kask',storage)
  c.connect(11)
  assert.equal(c.threads.has(2),false)
  assert.equal(c.names.get(-1),'Mänd')
  assert.equal(c.unread.get(-1),1)
  assert.deepEqual(c.threads.get(-1).map(m=>m.text),['tere ka'])
  assert.equal(mailbox('Kask',storage).threads.size,1)
})

test('blocked storage keeps the phone usable in memory',()=>{
  const a=mailbox('Kask',()=>{throw Error('disabled')})
  a.connect(10)
  record(a.threads,1,{text:'tere',at:0})
  a.save()
  assert.equal(a.threads.size,1)
})

test('delete only the selected local copy, even with repeated messages',()=>{
  const threads=new Map(),a={text:'hi',at:10},b={...a}
  record(threads,2,a);record(threads,2,b);record(threads,3,b)
  forget(threads,2,a);forget(threads,2,a)
  assert.equal(threads.get(2).length,1)
  assert.equal(threads.get(2)[0],b)
  forget(threads,2,b)
  assert.equal(threads.has(2),false)
  assert.deepEqual(threads.get(3),[b])
})

test('phone messages drop control and format characters and keep 200 code points', ()=>{
  assert.equal(messageText('  hi\n\tthere‮  '),'hi there')
  assert.equal(messageText('a​b'),'a b')
  assert.equal(messageText(42),'')
  assert.equal(messageText('   '),'')
  assert.equal([...messageText('😀'.repeat(300))].length,messageLength)
  assert.equal(messageText('x'.repeat(199)+' y'),'x'.repeat(199))
})

test('previews cut long text with an ellipsis', ()=>{
  assert.equal(preview('short',10),'short')
  assert.equal(preview('abcdefghijkl',6),'abcde…')
  assert.equal(preview('😀'.repeat(8),4),'😀😀😀…')
})

test('threads keep the newest messages', ()=>{
  const threads=new Map()
  for(let i=0;i<threadLength+5;i++)record(threads,7,{text:'m'+i,at:i})
  const t=threads.get(7)
  assert.equal(t.length,threadLength)
  assert.equal(t[0].text,'m5');assert.equal(t.at(-1).text,'m'+(threadLength+4))
})

test('contacts list online players and past conversations, unread first', ()=>{
  const players=[{id:1,name:'Me'},{id:2,name:'Bea',room:'city'},{id:3,name:'Ats',room:'arena'},{id:4,name:'',room:'city'}]
  const threads=new Map([[3,[{text:'hey',at:5}]],[9,[{text:'bye',at:2}]]]),unread=new Map([[2,2]])
  const list=contacts(players,1,threads,unread,new Map([[9,'Gone']]))
  assert.deepEqual(list.map(c=>c.id),[2,3,4,9])
  assert.deepEqual(list.map(c=>c.name),['Bea','Ats','P4','Gone'])
  assert.equal(list[0].unread,2);assert.equal(list[1].last,'hey');assert.equal(list[3].online,false)
  assert.ok(!list.some(c=>c.id===1))
  assert.equal(unreadTotal(new Map([[2,2],[5,1]])),3)
})

test('B938: back steps out one level, from home it closes',()=>{
  assert.equal(backFrom('messages',4),'contacts')
  assert.equal(backFrom('messages',0),'contacts')
  assert.equal(backFrom('messages',null),'home')
  assert.equal(backFrom('work',null),'home')
  assert.equal(backFrom('camera',3),'home')
  assert.equal(backFrom('home',null),'close')
})

test('B938: digits open the app in that home screen slot',()=>{
  const apps=['messages','camera','wall']
  assert.equal(appAt(apps,'Digit1'),'messages')
  assert.equal(appAt(apps,'Digit3'),'wall')
  assert.equal(appAt(apps,'Digit4'),null)
  assert.equal(appAt(apps,'Digit0'),null)
  assert.equal(appAt(apps,'KeyO'),null)
})

test('B938: a tile splits the emoji from the name',()=>{
  assert.deepEqual(iconLabel('💼 Tööd'),{icon:'💼',label:'Tööd'})
  assert.deepEqual(iconLabel(' 🗳 Valimised '),{icon:'🗳',label:'Valimised'})
  assert.deepEqual(iconLabel('✉ Post'),{icon:'✉',label:'Post'})
  assert.deepEqual(iconLabel('Pank'),{icon:'P',label:'Pank'})
})
