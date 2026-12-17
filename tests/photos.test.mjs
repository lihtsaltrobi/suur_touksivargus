import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {photoWall,decode} from '../server/photos.mjs'
import {photo,prefix,caption,photoOfDay,dayOf,parties} from '../public/photo-rules.js'

const jpeg=(n=64)=>{const b=Buffer.alloc(n,7);b[0]=0xff;b[1]=0xd8;b[2]=0xff;b[n-2]=0xff;b[n-1]=0xd9;return prefix+b.toString('base64')}
const a={id:1,uid:'anu_________',name:'Anu'},b={id:2,uid:'bert________',name:'Bert'},c={id:3,uid:'cid_________',name:'Cid'}
const noon=Date.UTC(2026,11,17,10)

test('captions drop control and format characters and keep 60 code points',()=>{
  assert.equal(caption(' Tere\u0000‮   Tallinn! '),'Tere Tallinn!')
  assert.equal([...caption('ä'.repeat(99))].length,60)
  assert.equal(caption(5),'')
})
test('only a small real JPEG data URL is accepted',()=>{
  assert.ok(decode(jpeg()))
  assert.equal(decode(jpeg().replace('jpeg','png')),null)
  assert.equal(decode('data:image/jpeg;base64,'+Buffer.from('<svg>').toString('base64')),null)
  assert.equal(decode(jpeg(photo.bytes+3)),null)
  assert.equal(decode(jpeg()+'!'),null)
  assert.equal(decode(42),null)
  assert.ok(decode(jpeg(photo.bytes)))
})
test('uploads need a name, a known party and a pause; the oldest photos go first',()=>{
  const wall=photoWall()
  assert.equal(typeof wall.share({id:9,name:''},{image:jpeg()},noon),'string')
  assert.equal(typeof wall.share(a,{image:jpeg(photo.bytes+3)},noon),'string')
  assert.equal(typeof wall.share(a,{image:jpeg(),party:'Reformierakond'},noon),'string')
  const id=wall.share(a,{image:jpeg(),caption:' Selfie\n! ',party:parties[1].id},noon)
  assert.equal(typeof id,'number')
  assert.equal(typeof wall.share(a,{image:jpeg()},noon+1000),'string','rate limited by player')
  assert.equal(typeof wall.share({...a,id:7},{image:jpeg()},noon+1000),'string','a reconnect keeps the wait')
  assert.equal(typeof wall.share(a,{image:jpeg()},noon+photo.gap),'number')
  const v=wall.view(noon,a)
  assert.deepEqual(v.list.at(-1),{id,author:'Anu',caption:'Selfie !',party:'seapraad',at:noon,likes:0})
  assert.ok(Buffer.from(wall.image(id)).equals(decode(jpeg())))
  for(let i=0;i<photo.keep+3;i++)wall.share({id:100+i,name:'P'+i},{image:jpeg()},noon)
  const all=wall.view(noon).list
  assert.equal(all.length,photo.show)
  assert.equal(wall.image(id),undefined)
  wall.close()
})
test('one like per player per photo, never your own, and the most liked of today is the photo of the day',()=>{
  const wall=photoWall(),one=wall.share(a,{image:jpeg()},noon),two=wall.share(b,{image:jpeg()},noon)
  assert.equal(wall.view(noon).day,null)
  assert.equal(wall.like(b,one),null)
  assert.equal(wall.like({...b,id:8,name:'Bertie'},one),'Already liked') // one identity, any name
  assert.equal(wall.like({id:8,name:'Dan'},one),'Not signed in')
  assert.equal(wall.like(a,one),'Your own photo')
  assert.equal(wall.like(a,999),'Photo gone')
  assert.equal(wall.like(c,two),null)
  assert.equal(wall.view(noon).day,one,'a tie goes to the earlier photo')
  assert.equal(wall.like(a,two),null)
  const v=wall.view(noon,a)
  assert.equal(v.day,two)
  assert.deepEqual(v.mine,[two])
  assert.equal(v.list.find(q=>q.id===two).likes,2)
  assert.equal(wall.view(noon+86400000).day,null,'tomorrow starts afresh')
  wall.close()
})
test('photo of the day follows the Tallinn calendar',()=>{
  assert.equal(dayOf(Date.UTC(2026,11,17,22,30)),'2026-12-18')
  assert.equal(photoOfDay([{id:1,day:'d',likes:0,at:0}],'d'),null)
  assert.equal(photoOfDay([{id:1,day:'d',likes:1,at:5},{id:2,day:'d',likes:1,at:3},{id:3,day:'e',likes:9,at:1}],'d'),2)
})
test('photos and likes survive reopening the database',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'touks-test-')),path=join(tmp,'marks.sqlite')
  let wall=photoWall(path)
  try{
    const id=wall.share(a,{image:jpeg()},noon);wall.like(b,id);wall.close()
    wall=photoWall(path)
    assert.equal(wall.view(noon).list[0].likes,1)
  }finally{wall.close();unlinkSync(path);rmdirSync(tmp)}
})
