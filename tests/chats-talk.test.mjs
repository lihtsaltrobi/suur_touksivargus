// B1517: the pavement pairs' Chatterbox talks (chats-talk.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {talks,talkFor} from '../public/chats-talk.js'

test('every talk has four lines in the voices its pattern says', () => {
  for(const t of talks){
    assert.equal(t.lines.length,4)
    const g=new Set(t.lines.map(l=>l[0]))
    assert.deepEqual([...g].sort().join(''),t.pair==='mw'?'mw':t.pair[0])
    for(const [,text] of t.lines)assert.match(text,/^[A-ZÕÄÖÜ].*[.!?]$/)
  }
})
test('a pair gets a talk that fits who they are, the same one every time', () => {
  for(const people of [[{woman:false},{woman:false}],[{woman:true},{woman:true}],[{woman:true},{woman:false}]]){
    const w=people.filter(q=>q.woman).length,want=w===0?'mm':w===2?'ww':'mw'
    for(let seed=0;seed<20;seed++){assert.equal(talkFor(seed,people).pair,want);assert.equal(talkFor(seed,people),talkFor(seed,people))}
  }
})
