// B1011: the men of Balti jaam who sing the anthem in Russian for a packet of cigarettes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {notes,length} from '../public/flag-rules.js'
import {lines,lineAt,singing,ready,loudness,voices,heardAt,objective,breath,rest,audible} from '../public/station-anthem-rules.js'

test('six lines over the whole tune, each from its own note, none before the breath or after the end',()=>{
  assert.equal(lines.length,6);assert.ok(lines.every(l=>/^[\p{Script=Cyrillic} ,.!]+$/u.test(l.text)))
  const seen=[];for(let t=0;t<breath+length;t+=.05){const i=lineAt(t);if(i>=0&&seen.at(-1)!==i)seen.push(i)}
  assert.deepEqual(seen,[0,1,2,3,4,5]);assert.equal(lineAt(breath/2),-1);assert.equal(lineAt(breath+length+.1),-1)
  for(const [i,l] of lines.entries()){
    const till=lines[i+1]?notes[lines[i+1].note].at:length
    assert.ok(till-notes[l.note].at>2.5,'time to read it')
    // A line has a note for every syllable.
    const syllables=(l.text.match(/[аеёиоуыэюя]/gi)||[]).length,sung=(lines[i+1]?.note??notes.length)-l.note
    assert.ok(syllables<=sung+2&&syllables>=sung-4,l.text+' '+syllables+' '+sung)
  }
})
test('one song at a time, a rest after it, and whoever comes late hears the rest of it',()=>{
  assert.ok(singing(0)&&!singing(breath+length));assert.ok(!ready(3)&&!ready(breath+length+rest-1)&&ready(breath+length+rest)&&ready(-1))
  assert.equal(heardAt({anthem:1000},11000),1000);assert.equal(heardAt({anthem:1000},100000),null)
  for(const e of [{},{anthem:'x'},{anthem:NaN},{anthem:1e9},null])assert.equal(heardAt(e,5000),null)
})
test('two voices under the tune, silent far off',()=>{
  for(const n of notes)for(const v of voices(n))assert.ok(v.n<n.note&&v.n>30&&v.level<=.2)
  assert.equal(loudness(audible),0);assert.equal(loudness(5),1);assert.ok(loudness(20)>loudness(40))
  assert.ok(objective('buy','120 m').includes('€5')&&objective('bring','9 m').includes('9 m')&&objective('','')==='')
})
