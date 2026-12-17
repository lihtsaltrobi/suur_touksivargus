import test from 'node:test'
import assert from 'node:assert/strict'
import {messageText,messageLength,preview,record,forget,threadLength,contacts,unreadTotal,backFrom,appAt,iconLabel,load,tokenKey} from '../public/phone.js'

test('B983: server history replaces the phone maps; the token is stored per name',()=>{
  const threads=new Map([['old',[{text:'x',at:1}]]]),unread=new Map([['old',1]]),names=new Map()
  load([{with:'bbbbbbbbbbbb',name:'Bea',unread:1,items:[{id:1,me:true,text:'hi',at:1},{id:2,text:'yo\u202e',at:2}]},{name:'bad'}],threads,unread,names)
  assert.deepEqual([...threads.keys()],['bbbbbbbbbbbb'])
  assert.deepEqual(threads.get('bbbbbbbbbbbb').map(m=>[m.id,m.me,m.text]),[[1,true,'hi'],[2,false,'yo']])
  assert.equal(unread.get('bbbbbbbbbbbb'),1);assert.equal(unread.has('old'),false);assert.equal(names.get('bbbbbbbbbbbb'),'Bea')
  assert.equal(tokenKey(' Kask '),tokenKey('kask'))
})

test('delete only the selected local copy, even with repeated messages',()=>{
  const threads=new Map(),a={text:'hi',at:10},b={...a}
  record(threads,2,a);record(threads,2,b);record(threads,3,b)
  forget(threads,2,a);forget(threads,2,a)
  assert.equal(threads.get(2).length,1)
  assert.equal(threads.get(2)[0],b)
  forget(threads,2,b)
  assert.deepEqual(threads.get(2),[])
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

test('contacts list online identities and past conversations, unread first, same names tagged', ()=>{
  const players=[{id:1,pid:'me',name:'Me'},{id:2,pid:'bea1',name:'Bea',room:'city'},{id:3,pid:'ats1',name:'Ats',room:'arena'},{id:4,name:'New',room:'city'},{id:5,pid:'bea2',name:'bea',room:'city'}]
  const threads=new Map([['ats1',[{text:'hey',at:5}]],['gone',[{text:'bye',at:2}]]]),unread=new Map([['bea1',2]])
  const list=contacts(players,'me',threads,unread,new Map([['gone','Gone']]))
  assert.deepEqual(list.map(c=>c.id),['bea1','ats1','bea2','gone'])
  assert.deepEqual(list.map(c=>c.name),['Bea #bea1','Ats','bea #bea2','Gone'])
  assert.equal(list[0].unread,2);assert.equal(list[1].last,'hey');assert.equal(list[3].online,false)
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
