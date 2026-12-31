// B1178 (M110): the talking pairs meet, talk and part; when one leaves the talk ends.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {meeting,life,partings,parting} from '../public/chats-rules.js'

const trace=(seed,from=0,to=3000,step=.25)=>{const out=[];for(let t=from;t<to;t+=step)out.push({t,...meeting(seed,t)});return out}

test('B1178 a pair comes, greets, talks, says goodbye and goes, then meets again; the same for every player',()=>{
  for(const seed of [1,77,123456,9e8]){
    const all=trace(seed),order=[]
    for(const m of all)if(order.at(-1)!==m.phase)order.push(m.phase)
    const from=order.indexOf('come');assert.ok(from>=0,'meets at '+seed)
    assert.deepEqual(order.slice(from,from+4),['come','greet','talk','bye'])
    assert.ok(['leave','alone'].includes(order[from+4]));assert.ok(order.includes('empty'))
    assert.deepEqual(meeting(seed,1234.5),meeting(seed,1234.5))
    for(const m of all){
      assert.equal(m.together,m.phase==='talk','heard only while both stand and talk')
      if(m.phase==='empty')assert.ok(m.people.every(q=>!q.shown))
      if(m.phase==='come')assert.ok(m.people.every(q=>q.walking&&q.face==='in'&&q.out>0&&q.out<=life.speed*life.come))
    }
  }
})

test('B1178 when one leaves first the talk ends at once and the other stays alone a while, then goes too',()=>{
  let seen=0
  for(let seed=1;seed<60&&seen<3;seed++){
    const all=trace(seed,0,4000,.5),i=all.findIndex(m=>m.early&&m.phase==='alone')
    if(i<0)continue
    seen++
    const m=all[i],gone=m.people.findIndex(q=>q.face==='out'),stay=1-gone
    assert.ok(gone>=0&&m.people[stay].alone&&m.people[stay].out===0&&!m.together)
    const before=all.slice(0,i).reverse().find(q=>q.phase==='bye');assert.equal(before.say.by,before.say.kind==='early'?gone:stay)
    const later=all.slice(i).find(q=>q.phase!=='alone');assert.equal(later.phase,'empty');assert.ok(later.people.every(q=>!q.shown))
  }
  assert.equal(seen,3,'some meetings end early')
})

test('B1178 greetings and goodbyes in each language the pairs speak, said by the right one',()=>{
  for(const lang of ['et','ru','lv','fi'])for(const kind of ['hi','hiBack','bye','byeBack','early','earlyBack'])assert.ok(partings[lang][kind].length&&parting(lang,kind,5,2),lang+' '+kind)
  assert.equal(parting('xx','hi',1,1),parting('et','hi',1,1))
  const g=trace(42).find(m=>m.phase==='greet'&&m.say.kind==='hiBack');assert.equal(g.say.by,1-g.say.k)
})

test('B1178 chats.js places the two by the meeting, hides them when away and hears only those together',()=>{
  const src=readFileSync(new URL('../public/chats.js',import.meta.url),'utf8')
  assert.ok(src.includes('const life=pair.life=meeting(pair.s.seed,t,pair.people.length,pair.ways)'));assert.ok(src.includes('q.actor.visible=me.shown'))
  assert.ok(src.includes('!o.q.hit&&o.q.life?.together!==false'));assert.ok(src.includes('if(pair.met!==life.c){pair.met=life.c;'),'a new meeting starts a whole talk');assert.ok(src.includes("habitPose('phone',j,t)"))
})
