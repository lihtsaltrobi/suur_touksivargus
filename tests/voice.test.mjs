// B1517: the spoken lines for the Chatterbox voices (tools/voice-lines.mjs) and the clip player's quiet fallbacks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {collect,literals,spoken} from '../tools/voice-lines.mjs'
import {voiceId,voiceIds,voiceText,voiceGain,voicePlayer,voiceFar,voiceMost,speak,voiceSink} from '../public/voice-rules.js'

const all=collect(),texts=new Set(all.map(r=>r.text))

test('ids are short, stable hashes of the tidied text, the same on every run',()=>{
  assert.ok(all.length>200,all.length+' lines')
  assert.equal(voiceId('Jälle sajab. Ilmateade lubas ju päikest.'),voiceId('  Jälle sajab.\n Ilmateade lubas ju päikest. '))
  assert.equal(voiceId('„Mida?!“'),voiceId('Mida?!'),'quotes round a whole line are not words')
  assert.notEqual(voiceId('Hei!'),voiceId('Hei?'))
  assert.equal(new Set(all.map(r=>r.id)).size,all.length,'no two lines share an id')
  for(const r of all){assert.equal(r.id,voiceId(r.text));assert.match(r.id,/^[0-9a-z]{6,12}$/);assert.ok(r.speaker&&r.file)}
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

function fake({have=['a'],muted=false}={}){
  const loads=[],plays=[],ctx={}
  const p=voicePlayer({
    ids:null,audio:()=>muted?null:{ctx,master:{}},ears:()=>({x:0,y:0,z:0}),
    load:async id=>{loads.push(id);if(id===voiceId('Katki.'))throw new Error('decode');return have.includes(id)?{id}:null},
    play:(b,gain,at)=>{const o={b,gain,at,over:false,stop(){o.over=true},done:()=>o.over};plays.push(o);return o}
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
