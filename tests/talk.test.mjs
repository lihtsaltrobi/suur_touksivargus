import test from 'node:test'
import assert from 'node:assert/strict'
import {personality,pick,wrap,fill,compass,distanceText,begin,reply,end,hash,canTalk} from '../public/talk.js'
import {lines,player,topics,names,moods} from '../public/lines.js'

const ids=Array.from({length:400},(_,i)=>[300*(i%3-1),300*(i%5-2),i].join(','))
const each=(o,f)=>{for(const v of Object.values(o))Array.isArray(v)?v.forEach(f):typeof v==='object'?each(v,f):f(v)}

test('a pedestrian has the same personality every time and on every client',()=>{
  for(const id of ids)assert.deepEqual(personality(id),personality(String(id)))
  const people=ids.map(personality)
  for(const q of people){
    assert.ok(names[q.lang].includes(q.name)&&moods.includes(q.mood))
    assert.equal(q.topics.length,2);assert.notEqual(q.topics[0],q.topics[1])
    assert.ok(q.topics.every(t=>topics.includes(t)))
  }
  const share=lang=>people.filter(q=>q.lang===lang).length/people.length
  assert.ok(share('et')>.7&&share('ru')>.04&&share('en')>.02,'mostly Estonian, some Russian and English')
  assert.ok(new Set(people.map(q=>q.name)).size>20)
  assert.ok(new Set(people.map(q=>q.topics[0])).size===topics.length)
  assert.notEqual(hash('0,0,1'),hash('0,0,2'))
})

test('the street has enough to say, in every topic and language',()=>{
  const et=lines.et
  assert.equal(topics.length,9)
  assert.ok(Object.values(et.open).flat().length>=40)
  assert.ok([...Object.values(et.friendly),...Object.values(et.cheeky)].flat().length>=40)
  for(const L of Object.values(lines)){
    for(const t of topics)assert.ok(L.open[t]?.length,'opening for '+t)
    for(const k of ['friendly','cheeky','time','way','scooter','bye','exit','refuse','angry','leave','hurt','tip'])assert.ok(Array.isArray(L[k])?L[k].length:topics.every(t=>L[k][t].length),k)
    assert.equal(L.dirs.length,8)
  }
  for(const t of topics)assert.ok(player[t].friendly&&player[t].cheeky)
  const all=[];each(lines,s=>all.push(s));each(player,s=>all.push(s))
  assert.equal(new Set(all).size,all.length,'no line appears twice')
  for(const s of all){
    assert.ok(s.trim()===s&&s.length>1&&s.length<=80,s)
    const keys=[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1])
    assert.ok(keys.every(k=>['time','street','place','dist','dir'].includes(k))&&keys.length===s.split('{').length-1,s)
  }
  assert.ok(lines.et.refuse.includes('Ma ei näinud midagi!'))
  assert.ok(lines.et.open.touks.includes('Kas sa oled see, kes tõukse varastab?'))
})

test('lines are picked by the seed without repeating the last one',()=>{
  const pool=['a','b','c']
  assert.equal(pick(pool,4),'b')
  assert.equal(pick(pool,4,'b'),'c')
  assert.equal(pick(pool,5,'c'),'a')
  assert.equal(pick(['only'],3,'only'),'only')
  for(let seed=0;seed<50;seed++)assert.notEqual(pick(pool,seed,pool[seed%3]),pool[seed%3])
})

test('bubble text wraps at 28 characters on word boundaries',()=>{
  assert.deepEqual(wrap('Kas sa oled see, kes tõukse varastab?'),['Kas sa oled see, kes tõukse','varastab?'])
  assert.deepEqual(wrap(''),[])
  assert.deepEqual(wrap('x'.repeat(30),28),['x'.repeat(28),'xx'])
  for(const s of Object.values(lines.et.open).flat()){
    const out=wrap(s)
    assert.ok(out.every(l=>[...l].length<=28),s)
    assert.equal(out.join(' '),s)
  }
})

test('fill, compass points and distances',()=>{
  assert.equal(fill('Kell on {time}, {nope}',{time:'12:30'}),'Kell on 12:30, {nope}')
  assert.equal(compass(0,-10),0);assert.equal(compass(10,-10),1);assert.equal(compass(10,0),2)
  assert.equal(compass(0,10),4);assert.equal(compass(-10,0),6);assert.equal(compass(-10,-10),7)
  assert.equal(distanceText(83,'et'),'80\u00a0m');assert.equal(distanceText(1234,'et'),'1,2\u00a0km');assert.equal(distanceText(1234,'en'),'1.2\u00a0km')
  assert.deepEqual(wrap('Lipuvargus on siit umbes '+distanceText(170,'et')+' edela pool.'),['Lipuvargus on siit umbes','170\u00a0m edela pool.'])
})

const local=ids.map(personality).filter(q=>q.lang==='et')
const find=f=>local.find(f)

test('a wanted player or the driver who ran them over gets no chat',()=>{
  const q=local[0]
  const s=begin(q,{wanted:true})
  assert.ok(s.done&&s.hurry&&!s.choices.length&&lines.et.refuse.includes(s.say))
  const angry=begin(q,{grudge:true})
  assert.ok(angry.done&&lines.et.angry.includes(angry.say))
})

test('a conversation: opening, three choices, an answer and a second round',()=>{
  const q=find(q=>q.mood==='jutukas'||q.mood==='rõõmus')
  const s=begin(q,{count:0})
  assert.ok(lines.et.open[q.topics[0]].includes(s.say))
  assert.deepEqual(s.choices.map(c=>c.kind).slice(0,2),['friendly','cheeky'])
  assert.ok(['time','way','scooter'].includes(s.choices[2].kind))
  assert.equal(reply(s,5),s,'an unknown choice changes nothing')
  const a=reply(s,0,{time:'18:45',street:'Toompuiestee'})
  assert.ok(lines.et.friendly[s.topic].includes(a.say)&&a.warm&&!a.done)
  assert.deepEqual(a.choices.map(c=>c.kind),['bye',s.choices[2].kind==='time'?'way':'time','exit'])
  const t=reply(a,1,{time:'18:45',street:'Toompuiestee'})
  assert.ok(t.done&&!t.choices.length)
  assert.ok(t.say.includes(t.asked.at(-1)==='time'?'18:45':'Toompuiestee'),t.say)
  assert.equal(reply(t,0),t,'a finished conversation stays finished')
  // The second time the same walker opens with their other topic.
  assert.equal(begin(q,{count:1}).topic,q.topics[1])
  assert.notEqual(begin(q,{count:0,last:s.say}).say,s.say)
})

test('the question about the time and the way use the clock and the street',()=>{
  for(const q of local.slice(0,30)){
    const s=begin(q),i=s.choices.findIndex(c=>c.kind==='time'||c.kind==='way')
    if(i<0)continue
    const a=reply(s,i,{time:'07:05',street:'Kotzebue'})
    assert.ok(a.say.includes(s.choices[i].kind==='time'?'07:05':'Kotzebue'),a.say)
  }
})

test('a friendly goodbye from a helpful local can point to the nearest marker',()=>{
  const q=find(q=>q.helpful&&q.mood!=='kiirustav'),tip={place:'Rulahoov',distance:83,dx:10,dz:-10}
  const s=reply(reply(begin(q),0,{tip}),0,{tip})
  assert.equal(s.asked.join(),'friendly,bye')
  assert.ok(s.done&&s.say.includes('Rulahoov')&&s.say.includes('80\u00a0m')&&s.say.includes('kirde'),s.say)
  const cold=reply(begin(q),2,{tip})
  if(!cold.done)assert.ok(!reply(cold,0,{tip}).say.includes('Rulahoov'),'no tip without a friendly word')
  const shy=find(q=>!q.helpful&&q.mood!=='kiirustav'&&q.mood!=='tusane')
  assert.ok(!reply(reply(begin(shy),0,{tip}),0,{tip}).say.includes('Rulahoov'))
})

test('moods: hurried people answer once, grumpy ones leave after cheek',()=>{
  const hurried=find(q=>q.mood==='kiirustav')
  assert.ok(reply(begin(hurried),0).done)
  const grumpy=find(q=>q.mood==='tusane')
  const g=reply(begin(grumpy),1)
  assert.ok(g.done&&lines.et.cheeky[g.topic].includes(g.say))
})

test('walking away, getting hurt or becoming wanted ends the conversation',()=>{
  const s=begin(local[1])
  const away=end(s,'away')
  assert.ok(away.done&&!away.hurry&&!away.choices.length&&lines.et.leave.includes(away.say))
  assert.ok(lines.et.leave.includes(end(s,'timeout').say))
  const hurt=end(s,'hurt');assert.ok(hurt.hurry&&lines.et.hurt.includes(hurt.say))
  const wanted=end(s,'wanted');assert.ok(wanted.hurry&&lines.et.refuse.includes(wanted.say))
  const ru=ids.map(personality).find(q=>q.lang==='ru')
  assert.ok(lines.ru.refuse.includes(end(begin(ru),'wanted').say))
})

test('a bubble blip is counted even without audio',async()=>{
  const {blip,status}=await import('../public/sound.js')
  const before=status().blips
  blip()
  assert.equal(status().blips,before+1)
})

test('B942: nobody talks to a dead or knocked-over walker',()=>{
  const o={id:'w1',route:()=>({}),actor:{visible:true}},reactions=new Map()
  assert.equal(canTalk(o,reactions),true)
  assert.equal(canTalk({...o,actor:{visible:false}},reactions),false) // shot: the body lies there, the walker is hidden
  assert.equal(canTalk(o,new Map([['w1',{}]])),false) // run over, still tumbling
  assert.equal(canTalk({...o,route:undefined},reactions),false)
  assert.equal(canTalk(null,reactions),false)
})
