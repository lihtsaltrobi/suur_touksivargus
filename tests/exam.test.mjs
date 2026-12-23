// B1946: the school's exam. The sums among the answers are worked out again here.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pool,deal,size,perField,percent,table,models,revive,sit,pass,prize} from '../public/exam-rules.js'
import {caps} from '../public/earn-rules.js'
import {fair,shown} from '../public/scores-rules.js'
import {cleanText} from '../public/progress-rules.js'

const answer=part=>{const q=pool.filter(q=>q.q.includes(part));assert.equal(q.length,1,part);return q[0].a[0]}
const plain=s=>Number(s.replace(/ /g,'').replace(',','.'))
test('every question has six different answers and a line of explanation',()=>{
  assert.ok(pool.length>=4*size)
  assert.equal(new Set(pool.map(q=>q.q)).size,pool.length)
  for(const q of pool){assert.equal(new Set(q.a).size,6,q.q);assert.ok(q.why.length>10&&q.q.endsWith('?'),q.q)}
})
test('the answers that can be computed are right',()=>{
  let zeros=0;for(let k=5;k<=2026;k*=5)zeros+=Math.floor(2026/k)
  assert.equal(plain(answer('2026!')),zeros)
  assert.equal(plain(answer('märgistatud tipule')),6**4)
  const gcd=(a,b)=>b?gcd(b,a%b):a,pow=(a,e,n)=>{let r=1;for(;e;e>>=1,a=a*a%n)if(e&1)r=r*a%n;return r}
  const prime=n=>{for(let d=2;d*d<=n;d++)if(n%d===0)return false;return n>1}
  const carmichael=n=>{if(prime(n))return false;for(let a=2;a<n;a++)if(gcd(a,n)===1&&pow(a,n-1,n)!==1)return false;return true}
  let n=4;while(!carmichael(n))n++
  assert.equal(plain(answer('Carmichaeli')),n)
  const cat=[1];for(let i=1;i<=6;i++)cat[i]=cat.slice(0,i).reduce((s,c,k)=>s+c*cat[i-1-k],0)
  assert.equal(plain(answer('kaheksanurga')),cat[6])
  // Four doors: the car behind door c, door 0 chosen, an empty one of the others opened, one of the last two taken.
  let win=0;for(let c=0;c<4;c++){const open=[1,2,3].filter(d=>d!==c);for(const o of open)for(const t of [1,2,3].filter(d=>d!==o))if(t===c)win+=1/4/open.length/2}
  assert.ok(Math.abs(win-3/8)<1e-12);assert.equal(answer('Nelja ukse'),'3/8')
  let zeta=0;for(let k=1;k<2000;k++)zeta+=1/k**4
  assert.ok(Math.abs(zeta-Math.PI**4/90)<1e-9);assert.equal(answer('1/2⁴'),'π⁴/90')
  let i=2**24-2;while(Math.fround(i)===i)i++
  assert.equal(plain(answer('ujukomaarv')),i)
  assert.ok(Math.abs(plain(answer('Isingu'))-2/Math.log(1+Math.SQRT2))<.0005)
  const r=2*6.674e-11*5.972e24/2.998e8**2
  assert.ok(Math.abs(r-.009)<.0003);assert.equal(answer('Maa massiga'),'umbes 9 mm')
  assert.ok(Math.abs(plain(answer('2p → 1s').replace('nm',''))-1e9/(1.0968e7*.75))<.1)
  let f=1;for(let k=2;k<=12;k++)f*=k
  assert.equal(plain(answer('12 heliastet')),f)
  assert.equal(plain(answer('leutsiini')),6)
})
test('a sitting has ten questions, few of a field, and the right answer moves',()=>{
  const places=new Set()
  for(let k=0;k<200;k++){
    const list=deal(),count={}
    assert.equal(list.length,size);assert.equal(new Set(list.map(q=>q.q)).size,size)
    for(const q of list){
      count[q.f]=(count[q.f]||0)+1;places.add(q.right)
      const of=pool.find(x=>x.q===q.q)
      assert.equal(q.options[q.right],of.a[0]);assert.deepEqual([...q.options].sort(),[...of.a].sort())
    }
    assert.ok(Math.max(...Object.values(count))<=perField)
  }
  assert.equal(places.size,6)
})
test('the prize is paid once, from half right on, and the best result is kept',()=>{
  let r=sit(null,40);assert.deepEqual(r,{book:{best:40,sat:1,paid:false},won:false})
  r=sit(r.book,pass);assert.deepEqual(r,{book:{best:pass,sat:2,paid:true},won:true})
  r=sit(r.book,100);assert.deepEqual(r,{book:{best:100,sat:3,paid:true},won:false})
  assert.equal(sit(r.book,10).book.best,100)
  assert.equal(revive({best:101,sat:1}),undefined);assert.equal(revive('x'),undefined)
  assert.equal(cleanText('eksam',{best:60,sat:2,paid:true,x:1}),'{"best":60,"sat":2,"paid":true}')
  assert.deepEqual([caps.exam.each,caps.exam.hour],[prize,prize])
})
test('the board takes a result in per cent and the table sorts you among the models',()=>{
  assert.ok(fair('eksam',percent(3))&&!fair('eksam',110)&&!fair('eksam',0));assert.equal(shown('eksam',70),'70 %')
  assert.deepEqual(table('Mari',50).map(r=>r.you?'sina':r.name),['GPT 6 Astra','sina','Claude Fable 5.1','o1','GPT-4o'])
  assert.ok(models.every(m=>m.value>0&&m.value<100))
})
test('the school offers the quiz and the exam',()=>{
  const hud=readFileSync(new URL('../public/hud.js',import.meta.url),'utf8')
  assert.match(hud,/\['Viktoriin',/);assert.match(hud,/\['Inimkonna viimane eksam',invitation\(\),\(\)=>exam\(body\)\]/)
})
