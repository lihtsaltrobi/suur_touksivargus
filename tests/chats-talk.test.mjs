// B1517: the pavement pairs' Chatterbox talks (chats-talk.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {talks,talkFor} from '../public/chats-talk.js'
import {speaker} from '../public/office-talk-rules.js'

test('every talk has four lines in the voices its pattern says', () => {
  for(const t of talks){
    assert.equal(t.lines.length,4)
    const g=new Set(t.lines.map(l=>l[0]))
    assert.deepEqual([...g].sort().join(','),t.pair==='mw'?'m,w':t.pair[0]+','+t.pair[0]+'2')
    for(const [,text] of t.lines)assert.match(text,/^[A-ZÕÄÖÜ].*[.!?]$/)
  }
})
test('a pair gets a talk that fits who they are, the same one every time', () => {
  for(const people of [[{woman:false},{woman:false}],[{woman:true},{woman:true}],[{woman:true},{woman:false}]]){
    const w=people.filter(q=>q.woman).length,want=w===0?'mm':w===2?'ww':'mw'
    for(let seed=0;seed<20;seed++){assert.equal(talkFor(seed,people).pair,want);assert.equal(talkFor(seed,people),talkFor(seed,people))}
  }
})
test('the second man or woman of a same-sex pair is the other person, in another voice', () => {
  const men=[{woman:false},{woman:false}],mixed=[{woman:true},{woman:false}]
  assert.equal(speaker(men,'m'),0);assert.equal(speaker(men,'m2'),1)
  assert.equal(speaker(mixed,'w'),0);assert.equal(speaker(mixed,'m'),1)
})
