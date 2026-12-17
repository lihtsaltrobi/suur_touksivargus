import test from 'node:test'
import assert from 'node:assert/strict'
import {messageStore,keepDays} from '../server/messages.mjs'
import {threadLength,messageLength} from '../public/phone.js'

const day=86400000
test('B983: a token opens only the identity and name it was issued for',()=>{
  const s=messageStore(),a=s.identify(null,'Kask',0)
  assert.match(a.token,/^[\w-]{32}$/);assert.match(a.id,/^[\w-]{12}$/)
  assert.deepEqual(s.identify(a.token,'kask',1),{id:a.id,name:'kask'}) // no new token, case kept
  const fake=s.identify(null,'Kask',2),wrong=s.identify('x'.repeat(32),'Kask',3),other=s.identify(a.token,'Mänd',4)
  for(const b of [fake,wrong,other]){assert.notEqual(b.id,a.id);assert.ok(b.token)}
  assert.equal(s.identify(a.token,'',5),null)
  assert.equal(s.identify({},'Kask',5).id===a.id,false)
})

test('B983: messages reach offline contacts only, nobody else sees them, deletes are per side',()=>{
  const s=messageStore(),a=s.identify(null,'A',0),b=s.identify(null,'B',0),c=s.identify(null,'C',0),fakeB=s.identify(null,'B',0)
  assert.equal(s.send(a.id,b.id,'hi',1,false),null) // offline stranger
  const r=s.send(a.id,b.id,'hi',1,true)
  assert.deepEqual(r.theirs,{id:r.theirs.id,with:a.id,name:'A',text:'hi',at:1})
  assert.ok(s.send(a.id,b.id,'are you there',2,false)) // offline, but a contact now
  assert.ok(s.send(b.id,a.id,'yes',3,false))
  assert.equal(s.send(a.id,a.id,'me',3,true),null)
  assert.equal(s.send(a.id,'nobodynobody','x',3,true),null)
  const hb=s.history(b.id,4)
  assert.deepEqual(hb.map(t=>[t.with,t.name,t.unread]),[[a.id,'A',2]])
  assert.deepEqual(hb[0].items.map(m=>[m.me,m.text]),[[false,'hi'],[false,'are you there'],[true,'yes']])
  for(const x of [c,fakeB])assert.deepEqual(s.history(x.id,4),[])
  assert.equal(s.send(c.id,b.id,'x',4,false),null)
  // b reads and deletes its copy; a's copy stays, and a cannot delete b's.
  s.read(b.id,a.id);assert.equal(s.history(b.id,5)[0].unread,0)
  assert.equal(s.remove(a.id,hb[0].items[0].id),false)
  assert.equal(s.remove(b.id,hb[0].items[0].id),true)
  assert.deepEqual(s.history(b.id,5)[0].items.map(m=>m.text),['are you there','yes'])
  assert.deepEqual(s.history(a.id,5)[0].items.map(m=>m.text),['hi','are you there','yes'])
})

test('B983: 200 characters, 50 messages per conversation, 30 days',()=>{
  const s=messageStore(),a=s.identify(null,'A',0),b=s.identify(null,'B',0)
  for(let i=0;i<threadLength+7;i++)s.send(a.id,b.id,'m'+i+'x'.repeat(300),i,true)
  const t=s.history(b.id,100)[0].items
  assert.equal(t.length,threadLength)
  assert.ok(t[0].text.startsWith('m7'));assert.equal([...t[0].text].length,messageLength)
  assert.equal(s.send(a.id,b.id,'   ',100,true),null)
  const later=keepDays*day+30
  assert.equal(s.history(a.id,later)[0].items.length,56-30) // expired ones are hidden
  s.prune(later+day)
  assert.deepEqual(s.history(a.id,later+day),[])
  assert.equal(s.send(a.id,b.id,'back?',later+day,false),null) // the contact expired too
})

test('B983: the store survives a restart on a file',async()=>{
  const {mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path')
  const dir=await mkdtemp(join(tmpdir(),'msgs-')),path=join(dir,'db')
  try{
    let s=messageStore(path);const a=s.identify(null,'A',0),b=s.identify(null,'B',0)
    s.send(a.id,b.id,'kept',1,true);s.close()
    s=messageStore(path)
    assert.equal(s.identify(b.token,'B',2).id,b.id)
    assert.equal(s.history(b.id,2)[0].items[0].text,'kept');s.close()
  }finally{await rm(dir,{recursive:true})}
})
