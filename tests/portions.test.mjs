import test from 'node:test'
import assert from 'node:assert/strict'
import {portions,next,size,longest} from '../public/portions-rules.js'

// Draws `things` things whose portion takes the card cost(n) ms; returns the portions and the time.
function play(things,cost){
  const q=portions(),met=new Set(),sizes=[];let now=1000
  for(let frame=0;frame<5000;frame++){
    if(!q.may(now,false))assert.fail('an idle card is never waited for')
    if(q.state.over)break
    let n=0
    for(let i=0;i<things;i++)if(!met.has(i)&&q.take()){met.add(i);n++}
    const took=cost(n);sizes.push(n);now+=took;q.back(took)
  }
  return {q,met,sizes,ms:now-1000}
}

test('B1982 the first picture goes in portions and all of it is drawn in the end',()=>{
  const {q,met,sizes}=play(400,()=>10)
  assert.equal(met.size,400);assert.equal(q.state.over,true)
  assert.equal(sizes[0],size.first)
  assert.ok(sizes.length<8,'a quick card gets larger and larger portions: '+sizes)
})
test('B1982 a slow card gets smaller portions, but never none',()=>{
  const {sizes}=play(60,n=>n*40)
  assert.ok(Math.max(...sizes.slice(2))*40<=size.slow*1.4,'about a quarter of a second at a time: '+sizes)
  assert.equal(next(size.least,9999),size.least);assert.equal(next(size.most,1),size.most);assert.equal(next(20,100),20)
})
test('B1982 while the card is busy nothing is drawn, and the wait ends',()=>{
  const q=portions()
  assert.equal(q.may(1000,false),true);assert.equal(q.may(1100,true),false);assert.equal(q.state.over,false)
  assert.equal(q.may(1001+longest,true),true);assert.equal(q.state.over,true)
  for(let i=0;i<500;i++)assert.equal(q.take(),true,'then the rest comes at once')
})
test('B1982 the loading screen gone early draws the rest at once',async()=>{
  const {readFileSync}=await import('node:fs'),read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('loading.js'),/function end\(\)\{[^}]*\}\)[^}]*drawWhole\(\)/)
  assert.match(read('portions.js'),/export function whole\(\)\{\s*if\(!on\)return[^}]*\}\s*run\.state\.over=true;on=false;redraw\(\)/)
})
