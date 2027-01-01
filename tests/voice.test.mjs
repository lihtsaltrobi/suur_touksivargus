// B1517: the spoken lines for the Chatterbox voices (tools/voice-lines.mjs) and the clip player's quiet fallbacks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {voices as ages} from '../public/chats-company.js'
import {collect,literals,spoken,folk} from '../tools/voice-lines.mjs'
import {voiceId,voiceIds,voiceText,quotes,spokenParts,between,voiceGain,voicePlayer,voiceFar,voiceMost,speak,voiceSink} from '../public/voice-rules.js'

const all=collect(),texts=new Set(all.map(r=>r.text))

test('ids are short, stable hashes of the tidied text, the same on every run',()=>{
  assert.ok(all.length>200,all.length+' lines')
  assert.equal(voiceId('Jälle sajab. Ilmateade lubas ju päikest.'),voiceId('  Jälle sajab.\n Ilmateade lubas ju päikest. '))
  assert.equal(voiceId('„Mida?!“'),voiceId('Mida?!'),'quotes round a whole line are not words')
  assert.notEqual(voiceId('Hei!'),voiceId('Hei?'))
  assert.equal(new Set(all.map(r=>r.id)).size,all.length,'no two lines share an id')
  for(const r of all){assert.equal(r.id,voiceId(r.text)+(r.speaker==='prygi:tootaja'&&r.voice==='w'?'w':''));assert.match(r.id,/^[0-9a-z]{6,12}$/);assert.ok(r.speaker&&r.file)}
  assert.deepEqual(collect().map(r=>r.id),all.map(r=>r.id),'a second run gives the same list in the same order')
  assert.ok(['public/lines.js','public/chats-talk.js','public/office-talk-rules.js'].includes(all[0].file.split(':')[0]),'the street talks and lines are voiced first')
})

test('what people say is in, Estonian only, nothing with blanks to fill',()=>{
  for(const t of ['Jälle sajab. Ilmateade lubas ju päikest.','Vaata ette!','Kuule, sõber! Suitsu on?','Oi, noor inimene, kas sa aitaksid mind?','Tõuks igale kodanikule!'])
    assert.ok(texts.has(t),t)
  for(const t of texts){
    assert.doesNotMatch(t,/[\u0400-\u04ff]|\{\w+\}|\$\{/,t)
    assert.doesNotMatch(t,/(?<!\p{L})(the|you|is|are)(?!\p{L})/iu,t)
  }
})

test('labels, signs, menus and key hints are left out',()=>{
  for(const t of ['Kalmistu','Mälestusmärk','KABUUM!','KLÕNK!','Mälestusmärk · Mälesta (E)','Pikk Hermann','TÄNA: ROSINAKRINGEL €4','Vali algusaeg','Levi pole'])
    assert.ok(!texts.has(t),t)
  for(const t of texts)assert.doesNotMatch(t,/·|\([A-ZÕÄÖÜ0-9]{1,5}\)|^[A-ZÕÄÖÜ\s!?.]+$/,t)
  assert.equal(spoken('SUUSALAENUTUS'),false);assert.equal(spoken('Tõuks'),false);assert.equal(spoken('Ava kaart (M)'),false)
  assert.equal(spoken('Ära trügi!'),true);assert.equal(spoken('Not me. I cannot even ride a bike.'),false)
})

test('string literals: comments and templates with ${} are skipped',()=>{
  const src="// 'Kommentaaris.'\nconst a='Üks.',b=\"Kaks!\" /* 'Kolm.' */\nconst c=`Neli ${x}.`,d=`Viis.`"
  assert.deepEqual(literals(src).map(l=>[l.text,l.line]),[['Üks.',2],['Kaks!',2],['Viis.',3]])
})

test('a toast quoting someone finds the line without the name',()=>{
  assert.deepEqual(voiceIds('Mari: „Aitäh, et peatusid!“'),[voiceId('Mari: „Aitäh, et peatusid!“'),voiceId('Aitäh, et peatusid!')])
  assert.equal(voiceGain(0),voiceGain(2));assert.ok(voiceGain(10)<voiceGain(2));assert.equal(voiceGain(voiceFar),0)
  assert.ok(voiceGain(0)<=.6,'quiet')
})

function fake({have=['a'],ids=null,muted=false}={}){
  const loads=[],plays=[],ctx={}
  const p=voicePlayer({
    ids,audio:()=>muted?null:{ctx,master:{}},ears:()=>({x:0,y:0,z:0}),
    load:async id=>{loads.push(id);if(id===voiceId('Katki.'))throw new Error('decode');return have.includes(id)?{id}:null},
    play:(b,gain,at,a,wait=0)=>{const o={b,gain,at,wait,over:false,stop(){o.over=true},done:()=>o.over};plays.push(o);return o}
  })
  return {p,loads,plays}
}

test('a missing clip is silently nothing, and asked for only once',async()=>{
  const {p,loads,plays}=fake({have:[]})
  assert.equal(await p.say('Vaata ette!',{x:1,z:1}),false)
  assert.equal(await p.say('Vaata ette!',{x:1,z:1}),false)
  assert.equal(loads.length,1);assert.equal(plays.length,0);assert.equal(p.stats.missing,1)
  assert.equal(await p.say('Katki.'),false,'a clip that does not decode is missing too')
  // No sink (node, tests): speak() does nothing and throws nothing.
  voiceSink(null);speak('Vaata ette!',{x:0,z:0});speak(undefined)
})

test('a clip plays from the speaker, quieter further off; not while muted, not out of earshot, three at most',async()=>{
  const ids=['Üks!','Kaks!','Kolm!','Neli!'].map(voiceId)
  const {p,loads,plays}=fake({have:ids})
  assert.equal(await p.say('Üks!',{x:2,y:0,z:0},'A'),true)
  assert.equal(plays[0].b.id,ids[0]);assert.deepEqual(plays[0].at,{x:2,y:0,z:0})
  assert.equal(await p.say('Kaks!',{x:20,y:0,z:0},'B'),true);assert.ok(plays[1].gain<plays[0].gain)
  assert.equal(await p.say('Kolm!',{x:0,y:0,z:voiceFar+1},'C'),false,'too far: not even loaded')
  assert.ok(!loads.includes(ids[2]))
  assert.equal(await p.say('Kolm!',{x:1,y:0,z:0},'C'),true)
  assert.equal(voiceMost,3);assert.equal(await p.say('Neli!',{x:1,y:0,z:0},'D'),false,'a fourth voice waits its turn')
  assert.equal(await p.say('Neli!',{x:1,y:0,z:0},'A'),true,'a speaker\'s new line cuts their old one');assert.equal(plays[0].over,true)
  const m=fake({have:ids,muted:true})
  assert.equal(await m.p.say('Üks!'),false);assert.equal(m.loads.length,0);assert.equal(m.p.stats.muted,1)
})

test('B2308: a told line is heard by its quotes, a quote within a quote stays in its place',()=>{
  assert.deepEqual(quotes('„Ahah! Sina lähed koju."\nHeino on unine.'),['Ahah! Sina lähed koju.'])
  assert.deepEqual(quotes('Andres: „Kuus rubla!"\nPearu: „Minu omad.“ „…"'),['Kuus rubla!','Minu omad.'])
  assert.deepEqual(quotes('„Andres ütles „ahah". Kolm rubla."'),['Andres ütles „ahah". Kolm rubla.'])
  assert.deepEqual(quotes('Tere!'),[]);assert.deepEqual(quotes('„Lahti jäänud'),[]);assert.deepEqual(spokenParts('Tere!'),['Tere!'])
})

test('B2308: the quotes follow one another, a missing one is left out, and nobody talks over themselves',async()=>{
  const have=['Üks!','Kolm!','Neli!'].map(voiceId),{p,plays}=fake({have,ids:new Set([...have,voiceId('Kaks!')])})
  const load=async t=>p.say(t,{x:1,y:0,z:0},'Vello')
  assert.equal(await load('„Üks!" Ta naerab. „Kaks!" Ja veel: „Kolm!"'),true)
  assert.deepEqual(plays.map(q=>q.b.id),['Üks!','Kolm!'].map(voiceId));assert.equal(plays[0].wait,0);assert.equal(plays[1].wait,between)
  assert.equal(p.stats.missing,1)
  // The same words again, from a toast at the ears: once is enough.
  assert.equal(await p.say('Vello: „Üks!“'),true,'another text');assert.equal(await p.say('Üks!'),false,'which sounds already')
  assert.equal(await load('Neli!'),true);assert.ok(plays[0].over&&plays[1].over,'the whole of the old talk is cut')
  assert.equal(p.playing.filter(q=>q.who==='Vello').length,1)
  // Two lines at once, before the first has come from the server: the later one counts.
  const q=fake({have:['Üks!','Neli!'].map(voiceId)}),both=await Promise.all([q.p.say('Üks!',null,'A'),q.p.say('Neli!',null,'A')])
  assert.deepEqual(both,[false,true]);assert.deepEqual(q.plays.map(o=>o.b.id),[voiceId('Neli!')])
})

test('B2308: everybody has one voice, and every line of theirs a clip in that voice',()=>{
  const rows=new Map(JSON.parse(readFileSync('voice/lines.json','utf8')).map(r=>[r.id,r]))
  for(const [place,[lines]] of Object.entries(folk)){
    assert.ok(lines.length>3,place);const voices=new Map()
    for(const {who,voice,text} of lines){
      assert.ok(['m','w','m2','w2','m3','w3',...Object.keys(ages)].includes(voice),place+' '+who);assert.ok(text,place+' '+who)
      if(who!=='valvur')assert.equal(voices.get(who)??voice,voice,who+' has two voices');voices.set(who,voice)
      for(const t of spokenParts(text)){
        const r=rows.get(voiceId(t));assert.ok(r,t);assert.equal(r.voice,voice,t)
        assert.ok(existsSync('public/voice/'+r.id+'.ogg'),'no clip: '+t)
      }
    }
  }
  assert.equal(rows.size,JSON.parse(readFileSync('voice/lines.json','utf8')).length)
})

test('B2308: a line is heard from where a figure, a bubble over it or a plain place is',async()=>{
  const {placeOf}=await import('../public/voice.js'),{T}=await import('../public/art.js'),o=new T.Group(),head=new T.Object3D()
  o.position.set(3,1,4);head.position.y=2;o.add(head)
  assert.deepEqual(placeOf(head),{x:3,y:3,z:4});assert.deepEqual(placeOf({x:1,z:2}),{x:1,y:undefined,z:2});assert.equal(placeOf(null),null);assert.equal(placeOf({}),null)
})

test("B2352: the first part of the waste firm's story is heard: each of its people in one voice of their own, the worker as a man and as a woman",async()=>{
  const {voiced,part,calls,street}=await import('../public/waste-story-voices.js'),{missions}=await import('../public/missions.js'),{linesOf}=await import('../public/scene-rules.js'),{cast}=await import('../public/waste-story-people.js')
  const rows=new Map(JSON.parse(readFileSync('voice/lines.json','utf8')).map(r=>[r.id,r])),l=voiced(missions),by=new Map()
  for(const q of l){const r=rows.get(q.id);assert.ok(r,q.text);assert.equal(r.voice,q.voice,q.text);assert.ok(existsSync('public/voice/'+q.id+'.ogg'),'no clip: '+q.text);assert.ok(!/\d/.test(q.text),q.text);(by.get(q.who)||by.set(q.who,new Set()).get(q.who)).add(q.voice)}
  assert.deepEqual([...by.get('tootaja')].sort(),['m','w']);for(const [who,v] of by)if(who!=='tootaja')assert.equal(v.size,1,who)
  const own=Object.values(cast).map(c=>c.voice);assert.equal(new Set(own).size,own.length,'nobody shares a voice');assert.ok(own.every(v=>!['m','w','m2','w2'].includes(v)))
  const has=new Set(l.map(q=>q.id));for(const id of part)for(const s of missions[id].steps)for(const q of s.do.flatMap(linesOf))assert.ok(has.has(voiceId(q.text)),q.text)
  assert.deepEqual(Object.keys(calls),part);assert.equal(Object.keys(street).length,4)
})

test('B2352: the next line waits for the voice of the one before, and the words stay as long',async()=>{
  const {times,lineMs,readMs,queue}=await import('../public/scene-rules.js'),{times:measured,oggMs}=await import('../tools/voice-times.mjs'),{missionOf}=await import('../public/missions.js')
  await import('../server/mission-film.mjs')
  assert.deepEqual(Object.fromEntries(times),measured(),'run tools/voice-times.mjs');assert.ok(times.size>20)
  const d=missionOf('kotlet');let i=0,k=-1;for(const [a,s] of d.steps.entries())for(const [b,o] of s.do.entries())if(k<0&&o.talk?.filter(l=>!l.when).length>1){i=a;k=b}
  const q=queue([],d,i,k,{},1e6),talk=d.steps[i].do[k].talk
  for(const [n,o] of q.entries()){const t=talk[o.n].text,ms=oggMs(readFileSync('public/voice/'+voiceId(t)+'.ogg')),her='public/voice/'+voiceId(t)+'w.ogg';assert.ok(o.to-o.at>=ms,t);if(existsSync(her))assert.ok(o.to-o.at>=oggMs(readFileSync(her)),t);if(n)assert.ok(o.at>=q[n-1].to)}
  assert.equal(lineMs('Seda lauset ei ole keegi lugenud.'),readMs('Seda lauset ei ole keegi lugenud.'))
})

test('B2352: a woman who works for one says the same words in her own voice',async()=>{
  const {staff}=await import('../public/voice-rules.js'),have=[voiceId('Üks!'),voiceId('Üks!')+'w',voiceId('Kaks!')],q=fake({have,ids:new Set(have)})
  try{staff.woman=true;await q.p.say('Üks!',{x:0,y:0,z:0},'a');await q.p.say('Kaks!',{x:0,y:0,z:0},'b')}finally{staff.woman=false}
  await q.p.say('Üks!',{x:0,y:0,z:0},'c');assert.deepEqual(q.plays.map(o=>o.b.id),[voiceId('Üks!')+'w',voiceId('Kaks!'),voiceId('Üks!')])
})
