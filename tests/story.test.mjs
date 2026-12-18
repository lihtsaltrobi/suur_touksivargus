// B1585: the story „Kuldne Tõuks“: its scenes are valid and voiced, its camera stays inside the small rooms, the state
// machine moves only on the current chapter's job, and the server keeps it per identity and moves it from the jobs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {characters,anchors,cutscenes,sceneIds,problems,voiced,chapters,chapter,claims,claimOk,fresh,tidy,started,finished,current,
  advance,see,due,anchorOf,summary} from '../public/story-rules.js'
import {length,sample,toWorld,toLocal} from '../public/cutscene-rules.js'
import {spot as jasperSpot,local as jasperLocal,shop} from '../public/jasper-rules.js'
import {spot as kapajevSpot,local as kapajevLocal,box,middle as kapajevMiddle} from '../public/kapajev-rules.js'
import {storyStore} from '../server/story.mjs'
import {story as handler,storyDid} from '../server/msg/story.mjs'
import {collect} from '../tools/voice-lines.mjs'
import {voiceId} from '../public/voice-rules.js'

test('B1585 every scene is a valid script; every speaker has a name and a voice, the ones standing there a figure',()=>{
  assert.deepEqual(problems(),[])
  for(const [k,c] of Object.entries(characters)){assert.ok(c.name,k);assert.ok(['m','w','m2','w2'].includes(c.voice),k)}
  for(const id of sceneIds){
    const s=cutscenes[id]
    assert.equal(s.id,id)
    assert.ok(s.anchor==='player'||Object.hasOwn(anchors,s.anchor),id)
    assert.ok(length(s)>8&&length(s)<45,id+' '+length(s))
  }
  // Each chapter has a start and an end scene, and the intro starts it all.
  assert.ok(cutscenes.intro)
  for(const c of chapters){assert.ok(cutscenes[c.start]&&cutscenes[c.end],c.id);assert.ok(c.title&&c.goal&&c.near>0)}
  // Only the scenes inside Jasper's workshop and Kapajev's box keep their authored shots; the rest are kept out of houses.
  assert.deepEqual(sceneIds.filter(id=>cutscenes[id].fixed),['jasper-start','jasper-end','kapajev-start','kapajev-end'])
  assert.equal(chapter('daam').title,'Valge daami saladus');assert.equal(chapter('nope'),null)
})
test('B1585 the lines are listed for the voice tool, each in its speaker\'s voice',()=>{
  assert.equal(voiced.length,sceneIds.reduce((n,id)=>n+cutscenes[id].lines.length,0))
  const rows=new Map(collect().map(r=>[r.id,r]))
  for(const l of voiced){
    const r=rows.get(voiceId(l.text))
    assert.ok(r,l.text);assert.equal(r.voice,characters[l.who].voice,l.text);assert.match(r.speaker,/^story:/)
  }
})
test('B1585 the scenes stand where their contacts are, and the camera stays inside Jasper\'s workshop and Kapajev\'s box',()=>{
  assert.ok(Math.hypot(anchors.jasper.x-jasperSpot.x,anchors.jasper.z-jasperSpot.z)<.01)
  assert.ok(Math.hypot(anchors.kapajev.x-kapajevSpot.x,anchors.kapajev.z-kapajevSpot.z)<2.5)
  for(const id of ['jasper-start','jasper-end']){
    const s=cutscenes[id],T=length(s)
    for(let t=0;t<=T;t+=.25){
      const q=toWorld({...anchors.jasper,y:0},sample(s,t,T).pos),l=jasperLocal(q.x,q.z)
      assert.ok(l.u>shop.u0+.3&&l.u<shop.u1-.3&&l.v>shop.v0+.3&&l.v<shop.v1-.3&&q.y<shop.h-.3,id+' at '+t)
    }
  }
  for(const id of ['kapajev-start','kapajev-end']){
    const s=cutscenes[id],T=length(s)
    for(let t=0;t<=T;t+=.25){
      const q=toWorld({...anchors.kapajev,y:0},sample(s,t,T).pos),l=kapajevLocal(q.x,q.z),inBox=l.u>box.u0+.2&&l.u<box.u1
      // Inside the box, or out in front of its open door.
      assert.ok(Math.abs(l.v-box.v)<box.w/2-.2&&(inBox||l.u<box.u1+5)&&q.y<(inBox?box.h-.2:3),id+' at '+t)
    }
    // Kapajev himself in the middle of the frame: what the shots look at is where he stands.
    const look=toWorld({...anchors.kapajev,y:0},sample(s,1,length(s)).look)
    assert.ok(Math.hypot(look.x-kapajevSpot.x,look.z-kapajevSpot.z)<.1,id)
  }
  // A scene where the player stands takes the player's place and heading; the others the ground at their anchor.
  assert.deepEqual(anchorOf('intro',{x:1,y:2,z:3,a:.5}),{x:1,y:2,z:3,a:.5})
  assert.equal(anchorOf('jasper-start',{x:0,y:0,z:0,a:0},()=>7).y,7)
  assert.equal(anchorOf('nope',{}),null)
  // Raivo stands in front of the player in the intro, facing them.
  const a={x:0,y:0,z:0,a:1.2},r=toWorld(a,[...[cutscenes.intro.actors[0].at[0]],0,cutscenes.intro.actors[0].at[1]])
  assert.ok(toLocal(a,r)[2]>1.5)
})
test('B1585 the story: the intro first, then each chapter in order, only on its own job; each scene once',()=>{
  let s=fresh()
  assert.ok(!started(s)&&!finished(s)&&current(s)===null)
  assert.equal(due(s),'intro');assert.equal(due(s,()=>true),'intro')
  // A job before the intro does not count.
  assert.equal(advance(s,'jasper').advanced,false)
  s=see(s,'intro')
  assert.ok(started(s));assert.equal(current(s).id,'jasper')
  assert.equal(due(s),'');assert.equal(due(s,(c,k)=>c.id==='jasper'&&k==='start'),'jasper-start')
  assert.equal(advance(s,'kapajev').advanced,false)
  let r=advance(s,'jasper');assert.ok(r.advanced);s=r.state
  assert.equal(current(s).id,'kapajev')
  // The end of the chapter just done comes before the next start, near its place.
  assert.equal(due(s,()=>true),'jasper-end')
  // Away from Jasper the end waits for his place; the next start does not wait for it.
  assert.equal(due(s,(c,k)=>k==='start'),'kapajev-start');assert.equal(due(s),'')
  s=see(s,'jasper-end');assert.equal(due(s,()=>true),'kapajev-start')
  for(const id of ['kapajev','daam'])s=advance(s,id).state
  // daam-end stands where the player is: due anywhere.
  assert.equal(due(s),'daam-end')
  s=advance(see(s,'daam-end'),'office').state
  assert.ok(finished(s));assert.equal(current(s),null);assert.equal(due(s),'office-end')
  s=see(s,'office-end');assert.equal(due(s,()=>true),'')
  assert.equal(advance(s,'office').advanced,false)
  // Seeing twice or an unknown scene changes nothing.
  assert.deepEqual(see(s,'intro'),s);assert.deepEqual(see(s,'nope'),s)
})
test('B1585 a stored story is tidied, and the phone shows done, now and later',()=>{
  assert.deepEqual(tidy(null),{step:0,seen:[]})
  assert.deepEqual(tidy({step:99,seen:['jasper-end','x','intro','intro',5]}),{step:chapters.length,seen:['intro','jasper-end']})
  assert.deepEqual(tidy({step:-3,seen:'intro'}),{step:0,seen:[]})
  assert.deepEqual(tidy({step:1.5}),{step:0,seen:[]})
  assert.deepEqual(summary(fresh()).map(c=>c.state),['later','later','later','later'])
  assert.deepEqual(summary({step:1,seen:['intro']}).map(c=>c.state),['done','now','later','later'])
  assert.deepEqual(summary({step:4,seen:['intro']}).map(c=>c.state),['done','done','done','done'])
})
test('B1585 only Kapajev\'s chapter is claimed by the browser, and only by someone standing at his box',()=>{
  assert.deepEqual(Object.keys(claims),['kapajev'])
  assert.ok(claimOk('kapajev',{room:'city',...kapajevMiddle}))
  assert.ok(!claimOk('kapajev',{room:'city',x:kapajevMiddle.x+60,z:kapajevMiddle.z}))
  assert.ok(!claimOk('kapajev',{room:'bar',...kapajevMiddle}))
  assert.ok(!claimOk('jasper',{room:'city',...jasperSpot}))
  assert.ok(!claimOk('kapajev',null)&&!claimOk('kapajev',{room:'city',x:NaN,z:0}))
})
test('B1585 the server keeps the story per identity in the database file and moves it on a judged job',()=>{
  const dir=mkdtempSync(join(tmpdir(),'story-')),file=join(dir,'g.db')
  try{
    let st=storyStore(file)
    assert.deepEqual(st.view('a'),fresh())
    assert.equal(st.did('a','jasper',1).advanced,false) // no intro yet
    st.see('a','intro',2);st.see('a','nope',2)
    assert.deepEqual(st.view('a'),{step:0,seen:['intro']})
    assert.equal(st.did('a','kapajev',3).advanced,false)
    assert.deepEqual(st.did('a','jasper',4),{view:{step:1,seen:['intro']},advanced:true})
    assert.deepEqual(st.view('b'),fresh())
    st.close()
    st=storyStore(file) // a restart keeps it
    assert.deepEqual(st.view('a'),{step:1,seen:['intro']})
    st.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('B1585 the story field: view, a scene seen, a claimed chapter only where the server has the player; storyDid tells the sender',()=>{
  const story=storyStore(),sent=[],me={},w={story,send:(s,m)=>sent.push([s,m])}
  const p={uid:'u1',room:'city',x:0,z:0}
  let now=1000
  const call=(o,q=p)=>{handler.story({story:o},{s:me,p:q,now:now+=500,c,w})}
  const c={}
  call({view:true});assert.deepEqual(sent.pop(),[me,{story:fresh()}])
  call({seen:'intro'});assert.deepEqual(sent.pop()[1].story,{step:0,seen:['intro']})
  call({seen:'made-up'});assert.equal(sent.length,0)
  // Jasper's sale (judged in its own handler) moves the story and says which chapter.
  assert.equal(storyDid(w,me,p,'jasper',now),true)
  assert.deepEqual(sent.pop()[1].story,{step:1,seen:['intro'],done:'jasper'})
  assert.equal(storyDid(w,me,p,'jasper',now),false);assert.equal(sent.length,0)
  // Kapajev's is claimed: far from his box, nothing; at it, the next chapter.
  call({did:'kapajev'});assert.equal(sent.length,0);assert.equal(story.view('u1').step,1)
  call({did:'kapajev'},{...p,...kapajevMiddle});assert.equal(sent.pop()[1].story.done,'kapajev')
  // Another chapter cannot be claimed, junk is ignored, and too fast is ignored.
  call({did:'daam'},{...p,...kapajevMiddle});call({did:'office'});assert.equal(story.view('u1').step,2)
  for(const bad of [null,1,'x',{seen:5},{did:{}},{view:'yes'}])call(bad)
  assert.equal(sent.length,0)
  handler.story({story:{view:true}},{s:me,p,now,c,w});assert.equal(sent.length,0)
  // No identity yet, no answer; no store, nothing at all.
  call({view:true},{...p,uid:''});assert.equal(sent.length,0)
  assert.equal(storyDid({send(){throw Error('no')}},me,p,'jasper',now),false)
})
