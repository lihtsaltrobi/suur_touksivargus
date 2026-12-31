// B2223: the number plates: made up from the car's id, and laid where the models have their empty plates.
import test from 'node:test'
import assert from 'node:assert/strict'
import {plateOf,textOf,clean,letters,packed,platesIn,slots,size,atlas,band,wordOf,cellOf} from '../public/plates-rules.js'
import {blender} from '../public/sport-model.js'

test('B2223: a car has one number, the same wherever it is asked, also when it is driven off',()=>{
  assert.deepEqual(plateOf('3,4,17'),plateOf('traffic:3,4,17'));assert.notDeepEqual(plateOf('3,4,17'),plateOf('3,4,18'))
  const digits=new Set(),words=new Map(),n=60000
  for(let i=0;i<n;i++){const q=plateOf('p'+i*.1+':'+(i*7.3%911).toFixed(1));assert.match(textOf(q),/^\d{3} [A-Z]{3}$/);assert.ok(q.n>=1&&q.n<=999);assert.ok(clean(q.l),q.l);digits.add(q.n);words.set(q.l,(words.get(q.l)||0)+1)}
  assert.equal(digits.size,999,'every number is about');assert.ok(words.size>8000)
  assert.equal(plateOf('a',{a:7}).n,7);assert.equal(plateOf('traffic:a',{a:7}).n,7);assert.equal(plateOf('a',{a:7}).l,plateOf('a').l)
})
test('B2223: no word one would not say aloud',()=>{
  for(const l of ['SEX','KKK','HUJ','PER','ASS','SSX'])assert.ok(!clean(l),l)
  let n=0;const L=letters.length;for(let i=0;i<L**3;i++)if(clean(wordOf(i)))n++
  assert.ok(n>L**3*.98)
})
test('B2223: the cells of a plate as the shader takes them apart',()=>{
  const q={n:42,l:'KXB'},[a,b]=packed(q),digit=s=>Math.floor(a/10**(3-s)+.001)%10,cell=s=>Math.floor(b/64**(6-s)+.0001)%64
  assert.deepEqual([1,2,3].map(digit),[0,4,2]);assert.deepEqual([4,5,6].map(cell),[...'KXB'].map(cellOf))
  assert.ok(Math.fround(b)===b&&packed({n:999,l:'ZZZ'})[1]<2**24);assert.ok(band+1<atlas.cols*atlas.rows)
  let x=0;for(const [from,to] of slots){assert.ok(Math.abs(from-x)<1e-9&&to>from);x=to}
  assert.ok(Math.abs(x-size[0])<1e-9);assert.deepEqual(slots.map(s=>s[2]).filter(s=>s<7),[0,1,2,3,4,5,6])
})
test('B2223: the empty plates are found on a model, one at each end, facing out',()=>{
  const g=blender.Car.get('white'),n=g.attributes.position.count,color=new Float32Array(n*3);for(let i=0;i<n;i++)color.set([1,.947,.807],i*3)
  const [a,b]=platesIn(g.attributes.position.array,color,g.index.array)
  assert.equal(a.way,-1);assert.equal(b.way,1);assert.ok(Math.abs(a.z+2.25)<.03&&Math.abs(b.z-1.93)<.03,a.z+' '+b.z);for(const q of [a,b])assert.ok(Math.abs(q.x)<.01&&q.w>.5&&q.w<.53)
  assert.deepEqual(platesIn(g.attributes.position.array,new Float32Array(n*3),g.index.array),[])
})
