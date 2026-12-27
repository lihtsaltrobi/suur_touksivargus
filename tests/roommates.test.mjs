// B1982: the other players around are listed once for each word of the server, and the figures' players are found in it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {roommates} from '../public/roommates.js'
import {share,playerOf,everybody} from '../public/game.js'

const row=(id,room='city')=>({id,room})
test('one list as long as nothing changes, another for every change',()=>{
  const inRoom=roommates();let players=[row(1),row(2),row(3,'mall'),row(4)]
  const a=inRoom(players,1,'city',null);assert.deepEqual(a.map(q=>q.id),[2,4]);assert.equal(inRoom(players,1,'city',null),a)
  assert.deepEqual(inRoom(players,1,'mall',null).map(q=>q.id),[3]);assert.deepEqual(inRoom(players,2,'city',null).map(q=>q.id),[1,4])
  players=[row(1),row(4)];assert.deepEqual(inRoom(players,1,'city',null).map(q=>q.id),[4])
  players.push(row(9));assert.deepEqual(inRoom(players,1,'city',null).map(q=>q.id),[4,9])
  const game={};assert.notEqual(inRoom(players,1,'city',game),inRoom(players,1,'city',null))
})
test('a minigame that hides somebody is asked anew every time',()=>{
  const inRoom=roommates(),players=[row(1,'g'),row(2,'g'),row(3,'g')],gone=new Set([2]),game={hidden:q=>gone.has(q.id)}
  assert.deepEqual(inRoom(players,1,'g',game).map(q=>q.id),[3]);gone.add(3);assert.deepEqual(inRoom(players,1,'g',game),[])
})
test('a figure finds its player whatever the order, and nobody for one who left',()=>{
  const p=row(0),w={others:[row(5),row(6),row(7)]};share({p,w})
  assert.equal(playerOf('me'),p)
  for(const id of [5,6,7,7,5,6,5])assert.equal(playerOf(id)?.id,id)
  assert.equal(playerOf(8),undefined);w.others=[row(7)];assert.equal(playerOf(7)?.id,7);assert.equal(playerOf(5),undefined)
  w.others=[];assert.equal(playerOf(7),undefined)
})
test('everybody is this player and then the others, as they are at that moment',()=>{
  const p=row(0),w={others:[row(5),row(6)]};share({p,w})
  assert.deepEqual(everybody().map(q=>q.id),[0,5,6]);w.others=[row(6)];assert.deepEqual(everybody().map(q=>q.id),[0,6])
  w.others=undefined;assert.deepEqual(everybody(),[p])
})
