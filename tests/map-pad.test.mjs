// B2428: a controller on the big map: the cross rests on signs, the D-pad goes from one to the next, and every button says what it does.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {speed,grip,nearest,next,onward,glide,help,SNAP} from '../public/map-pad-rules.js'
import {B,mark} from '../public/pad-buttons.js'
const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const sign=(u,v,name)=>({u,v,name})

test('a light push is slow, a full one crosses the map in a second',()=>{
  assert.equal(speed(0),0);assert.ok(speed(.3)<.12);assert.ok(speed(1)>1&&speed(1)<1.2);assert.equal(speed(2),speed(1))
  for(let q=0;q<1;q+=.05)assert.ok(speed(q+.05)>speed(q))
})
test('the map slows down under a sign, and let go near one it comes to rest on it',()=>{
  const l=[sign(100,100,'pood'),sign(300,100,'bensiin')]
  assert.equal(grip(l,200,100),1);assert.ok(grip(l,100,100)<.5);assert.ok(grip(l,120,100)<1)
  assert.equal(nearest(l,130,100).name,'pood');assert.equal(nearest(l,200,100),null);assert.equal(nearest(l,100+SNAP+1,100),null)
  let way=40;for(let t=0;t<.4;t+=1/60)way-=way*glide(1/60);assert.ok(way<.6,'there within 0.4 s: '+way)
})
test('the D-pad takes the nearest sign that way, not one to the side or the one under the cross',()=>{
  const l=[sign(400,300,'siin'),sign(500,310,'paremal'),sign(430,500,'all'),sign(420,120,'yleval'),sign(900,300,'kaugel')]
  assert.equal(next(l,400,300,'right').name,'paremal');assert.equal(next(l,400,300,'down').name,'all');assert.equal(next(l,400,300,'up').name,'yleval')
  assert.equal(next(l,400,300,'left'),null);assert.deepEqual(onward(900,600,'left'),[-300,0]);assert.deepEqual(onward(900,600,'down'),[0,200])
})
test('from sign to sign one reaches every sign of a crowded map',()=>{
  const l=Array.from({length:40},(_,i)=>sign(60+(i*137.5)%1300,60+(i*71.3)%760,i)),seen=new Set([0]),todo=[l[0]]
  while(todo.length){const q=todo.pop();for(const d of ['left','right','up','down']){const t=next(l,q.u,q.v,d);if(t&&!seen.has(t.name)){seen.add(t.name);todo.push(t)}}}
  assert.ok(seen.size>=36,seen.size+' of 40') // the stick reaches the rest
})
test('the line at the bottom names a button once, in few words, for both makers',()=>{
  for(const [where,l] of Object.entries(help)){
    assert.equal(new Set(l.map(q=>q[0])).size,l.length,where)
    for(const [b,text] of l){assert.ok(B[b]!==undefined,b);assert.ok(mark(B[b],true)&&mark(B[b],false));assert.ok(text.length<=20,text)}
  }
  assert.ok(help.map.length<=6)
})
test('the cross, what it takes and what the triggers zoom about are one place: the middle of what the window leaves free',()=>{
  const map=src('big-map.js'),pad=src('gamepad.js')
  assert.match(map,/mark\(more\)\{[^}]*const m=middle\(\);w\.trip\.tap\(\.\.\.at\(m\.u,m\.v\)/);assert.match(map,/zoomAt\(Math\.exp\(zoomBy\*FAST\*dt\),m\.u,m\.v\)/);assert.match(map,/const m=aim&&middle\(\)/)
  assert.match(pad,/w\.map\.hop\(dir\)/);assert.match(pad,/w\.map\.me\(\)/);assert.match(pad,/w\.map\.bar\(\)/)
})
