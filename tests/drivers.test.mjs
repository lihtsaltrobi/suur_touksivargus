// B1189 (M122): hot, careful and dreamy drivers, by the car's seed, from one temper that the lane changes (B1191) and
// red-light runners (B1190) read too.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {driver,kinds,temper,impatient,runsRed,phone,wander,HOT,CAREFUL,IMPATIENT,RED} from '../public/drivers-rules.js'
import {follow,GO} from '../public/jams-rules.js'
import {clearance} from '../public/spacing.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1189 about one driver in seven is hot, one in five careful, one in ten dreamy; the hottest change lanes and run reds', () => {
  const n=20000,c={hot:0,usual:0,careful:0};let dreamy=0,imp=0,red=0
  for(let s=0;s<n;s++){const d=driver(s);c[d.kind]++;dreamy+=d.dreamy;imp+=impatient(s);red+=runsRed(s);assert.equal(d.temper,temper(s))}
  assert.ok(Math.abs(c.hot/n-(1-HOT))<.02&&Math.abs(c.careful/n-CAREFUL)<.02&&Math.abs(dreamy/n-.1)<.02)
  assert.ok(Math.abs(imp/n-(1-IMPATIENT))<.02&&Math.abs(red/n-(1-RED))<.01)
  for(let s=0;s<500;s++){const d=driver(s);if(d.runsRed)assert.ok(d.impatient&&d.kind==='hot');assert.deepEqual(driver(s),d,'the same for everyone')}
})

test('B1189 off a green light a hot queue goes sooner, faster and closer than a careful one', () => {
  const run=k=>{const d=kinds[k],x=[0,-6,-12,-18],v=[0,0,0,0],st=x.map(()=>({wait:0})),go=[];for(let t=0;t<25;t+=1/60)for(let i=0;i<4;i++){const gap=i?x[i-1]-x[i]-4.5:Infinity;v[i]=follow(st[i],v[i],1/60,gap,i?v[i-1]:0,9*d.pace,d.delay,d);if(v[i]>.2&&go[i]==null)go[i]=t;x[i]+=v[i]/60}return {start:go[3],v:v[0],gap:(x[2]-x[3]-4.5)/v[3]}}
  const hot=run('hot'),usual=run('usual'),careful=run('careful')
  assert.ok(hot.start<usual.start&&usual.start<careful.start)
  assert.ok(hot.v>usual.v&&usual.v>careful.v)
  assert.ok(hot.gap<usual.gap&&usual.gap<careful.gap)
  assert.equal(follow({wait:0},5,1/60,30,5,9,1),follow({wait:0},5,1/60,30,5,9,1,kinds.usual),'the usual driver drives as before')
})

test('B1189 at amber a hot driver still goes on from further, a careful one stops sooner; red is the same for all', () => {
  const line=d=>[{x:0,z:-d,stop:GO.amber,hard:true}],red=d=>[{x:0,z:-d,stop:GO.red,hard:true}]
  assert.equal(clearance({x:0,z:0},0,false,line(14),false,kinds.hot.amber),Infinity,'14 m off, a hot one goes on')
  assert.ok(clearance({x:0,z:0},0,false,line(14),false,1)<Infinity,'a usual one stops')
  assert.ok(clearance({x:0,z:0},0,false,line(8),false,kinds.careful.amber)<Infinity,'8 m off, a careful one still stops')
  assert.ok(clearance({x:0,z:0},0,false,red(4),false,kinds.hot.amber)<Infinity,'red stops a hot one as well')
})

test('B1189 a dreamy driver is on the phone now and then, and road-art.js drives every car by its driver', () => {
  let on=0;for(let t=0;t<600;t+=.1)on+=phone(42,t);assert.ok(on/6000>.08&&on/6000<.3)
  assert.ok(Math.abs(wander(3,1))<=.35)
  const r=read('road-art.js')
  assert.ok(r.includes('const mood=walk?null:driver(seed)')&&r.includes('speed*mood.pace,delay*mood.delay*(looking?3:1),mood)'))
  assert.ok(r.includes('calm.pushing(time),mood.amber)')&&r.includes('honkAt=time+1.6*mood.horn'))
  assert.ok(!/(const|let) drive\b/.test(r),'drive is the route planner of road-art.js: shadowing it in the tile builder threw and built no traffic at all')
})
