// B1517, B1936: the pavement pairs' talks (chats-talk.js, chats-more.js) and which one a pair begins.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {talks,byId,choose,fits,memory,pairOf,placesAt,skiesOf,eventsAt,fresh,around,reading,longest} from '../public/chats-talk.js'
import {speaker} from '../public/office-talk-rules.js'
import {voiceId} from '../public/voice-rules.js'
import {tagsOf} from '../public/ads-rules.js'
import {sorts,duo} from '../public/chats-company.js'
import {clipList} from '../server/voice.mjs'

const kinds=['mw','mm','ww'],own=talks.filter(t=>t.pair)
const spot=(o={})=>({places:new Set(o.places),minutes:o.minutes??15*60,season:o.season||'summer',sky:new Set(o.sky),events:new Set(o.events)})

test('at least thirty talks for every kind of pair that fit anywhere, any time, and more for places and moments',()=>{
  for(const pair of kinds){
    assert.ok(talks.filter(t=>fits(t,pair,spot())).length>=30,pair)
    for(const season of ['winter','spring','summer','autumn'])assert.ok(own.some(t=>t.pair===pair&&t.when?.season?.includes(season)),pair+' '+season)
    for(const event of ['chase','crash','motorcade','shot'])assert.ok(own.some(t=>t.pair===pair&&t.when?.event===event),pair+' '+event)
    for(const place of ['old','lasna','beach','country','tartu'])assert.ok(own.some(t=>t.pair===pair&&t.when?.place===place),pair+' '+place)
  }
})

test('every talk is well formed: the two take turns, in their own voices, in lines a bubble holds',()=>{
  assert.equal(byId.size,talks.length,'no two talks share an id')
  const voices=new Map(),long=[]
  for(const t of talks){
    assert.ok(t.lines.length>=2&&t.lines.length<=8&&t.about&&t.clips.length===t.lines.length,t.about)
    const who=t.lines.map(l=>l[0]),two=new Set(who)
    if(t.pair&&!duo(t.pair)){
      // B2313: a company: only its own voices speak, two of them at least.
      assert.ok(two.size>=2&&[...two].every(g=>sorts[t.pair].who.includes(g)),t.about)
    }else assert.equal(two.size,2,t.about)
    who.forEach((g,i)=>assert.notEqual(g,who[i-1],t.about+': one speaks twice in a row'))
    if(t.pair==='mm')assert.deepEqual([...two].sort(),['m','m2']);else if(t.pair==='ww')assert.deepEqual([...two].sort(),['w','w2'])
    else if(!t.pair||t.pair==='mw')assert.deepEqual([...two].map(g=>g[0]).sort(),['m','w'])
    for(const [g,text] of t.lines){
      assert.match(text,/^[A-ZÕÄÖÜŠŽ].*[.!?]$/);assert.ok(text.length<=longest,text);assert.doesNotMatch(text,/\d|\s\s| [,.!?]/,text)
      // A clip is found by its text, so one text cannot be said in two voices.
      if(voices.has(text))assert.equal(voices.get(text),g,text);voices.set(text,g)
    }
    long.push(t.lines.length)
  }
  assert.ok(new Set(long).size>=5,'talks of different lengths')
  // The same thing is talked of once in a kind of pair.
  for(const pair of Object.keys(sorts)){const about=own.filter(t=>t.pair===pair).map(t=>t.about);assert.equal(new Set(about).size,about.length,pair)}
})

test('a talk for a place, an hour, a season, the sky or an event is told only then',()=>{
  const of=about=>talks.find(t=>t.about===about),yes=(about,o)=>fits(of(about),of(about).pair,spot(o))
  assert.ok(yes('kivid',{places:['old']})&&!yes('kivid'));assert.ok(!fits(of('kivid'),'mm',spot({places:['old']})),'not for two men')
  assert.ok(yes('öö',{minutes:23.5*60})&&yes('öö',{minutes:120})&&!yes('öö',{minutes:5*60})&&!yes('öö'),'over midnight')
  assert.ok(yes('lumememm',{season:'winter'})&&!yes('lumememm',{season:'spring'}))
  assert.ok(yes('võti',{sky:['rain']})&&!yes('võti'));assert.ok(yes('eesõigus',{events:['crash']})&&!yes('eesõigus'))
  for(const about of ['lumi','kingid','grill','jõulutõuks'])assert.ok(!yes(about)&&yes(about,{season:'winter'}),about+' is for the winter')
  assert.ok(fits(of('kontor'),'mm',spot({places:['office']}))&&!fits(of('kontor'),'mm',spot()))
  assert.deepEqual([...placesAt(tagsOf(['Harju maakond','Tallinn','Lasnamäe linnaosa','Laagna asum']))],['lasna'])
  assert.deepEqual([...placesAt(tagsOf(['Rapla maakond','Rapla']))],['country']);assert.deepEqual([...placesAt(tagsOf(['Pärnu maakond','Pärnu']),{parnu:true,beach:true})].sort(),['beach','parnu'])
  assert.deepEqual([...skiesOf({rain:.5,snowfall:0,wind:.6,fog:0,sun:0})],['rain','wind']);assert.deepEqual([...skiesOf({rain:0,snowfall:0,wind:0,fog:0,sun:.9})],['sun'])
  const e=[{kind:'chase',at:100,x:0,z:0}]
  assert.ok(eventsAt(e,50,0,101).has('chase')&&!eventsAt(e,around+1,0,101).size&&!eventsAt(e,0,0,100+fresh).size)
})

test('no talk again while the pair has one the player has not heard, then the oldest; neighbours talk of other things',()=>{
  for(const pair of kinds){
    const m=memory(),at=spot(),fit=talks.filter(t=>fits(t,pair,at)).length,told=[]
    for(let i=0;i<fit*3;i++){const t=choose(pair,at,m,[],(i*.618)%1);told.push(t.id);m.add(t.id)}
    assert.equal(new Set(told.slice(0,fit)).size,fit,'every one once first')
    for(let i=fit;i<told.length;i++)assert.ok(!told.slice(i-fit+1,i).includes(told[i]),'at least '+(fit-1)+' others between')
  }
  // Two and three pairs side by side, over and over: never the same talk nor the same subject, the last told included.
  const m=memory(),near=[];for(let i=0;i<200;i++){
    const t=choose(kinds[i%3],spot({places:['old']}),m,near.slice(-3),(i*.377)%1)
    assert.ok(!near.slice(-3).some(q=>q.id===t.id||q.about===t.about));near.push(t);m.add(t.id)
  }
  // What has just happened comes first, once.
  const h=memory();let n=0;for(let i=0;i<40;i++){const t=choose('mm',spot({events:['chase']}),h,[],(i+.5)/40);if(t.when?.event)n++}
  assert.ok(n>=24,'most rolls give the chase: '+n)
})

test('the memory lives through a reload, stays small and forgets talks that are gone',()=>{
  const m=memory();for(const t of [...talks,...talks])m.add(t.id)
  assert.equal(m.ids.length,talks.length);assert.ok(m.text.length<2000,'short: '+m.text.length)
  const again=memory(m.text);assert.deepEqual(again.ids,m.ids);assert.equal(again.age(talks.at(-1).id),1);assert.equal(again.age('zzz'),Infinity)
  assert.deepEqual(memory('gone,'+talks[3].id+','+talks[3].id+',<b>').ids,[talks[3].id]);assert.deepEqual(memory(null).ids,[])
})

test('who says a line, and how long it stands without a clip',()=>{
  const men=[{woman:false},{woman:false}],mixed=[{woman:true},{woman:false}]
  assert.equal(speaker(men,'m'),0);assert.equal(speaker(men,'m2'),1)
  assert.equal(speaker(mixed,'w'),0);assert.equal(speaker(mixed,'m'),1);assert.equal(speaker(mixed,'m2'),1);assert.equal(speaker(mixed,'w2'),0)
  assert.equal(pairOf(men),'mm');assert.equal(pairOf(mixed),'mw')
  assert.ok(reading('Oi.')>=1.5&&reading('x'.repeat(longest))<7)
})

test('every line is on the list for the reader, and the page asks only for the clips the server has',async()=>{
  const rows=new Map(JSON.parse(readFileSync(new URL('../voice/lines.json',import.meta.url),'utf8')).map(r=>[r.id,r]))
  for(const t of own)for(const [g,text] of t.lines){const r=rows.get(voiceId(text));assert.ok(r,'node tools/voice-lines.mjs --add chats: '+text);assert.equal(r.voice,g,text)}
  const dir=mkdtempSync(join(tmpdir(),'clips-'));writeFileSync(join(dir,'abc.ogg'),'');writeFileSync(join(dir,'.x.ogg.part'),'');writeFileSync(join(dir,'ids.json'),'[]')
  const list=clipList(dir,1000);assert.equal(await list(0),'["abc"]')
  writeFileSync(join(dir,'kontor-1.ogg'),'');assert.equal(await list(500),'["abc"]');assert.equal(await list(1500),'["abc","kontor-1"]')
  assert.equal(await clipList(join(dir,'none'))(0),'[]')
  const src=readFileSync(new URL('../public/chats.js',import.meta.url),'utf8');assert.ok(src.includes('recorded.has(name)?clipFor'))
})
