// B2313: which company stands where, how it looks, where each has a place, and what the children are kept from (chats-company.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sorts,voices,suits,sortAt,sortOf,chosen,sight,ranks,plain,duo,minors,calm,atWork,places,towards,looks,STEPS,about,CHILD,turnOver} from '../public/chats-company.js'
import {company} from '../public/chats-company-talks.js'
import {talks,fits} from '../public/chats-talk.js'
import {meeting,talker,life,members} from '../public/chats-rules.js'
import {wardrobe} from '../public/crowd.js'
const at=(places=[],hour=13,more={})=>({places:new Set(places),minutes:hour*60,season:'summer',calm:true,...more})
const days=[[],['old'],['tartu'],['country'],['lasna'],['beach'],['office']]

test('neighbours are of several sorts by day, one of them of three or four',()=>{
  // Some streets: spots about 45 m apart, as many as a tile has.
  for(let town=0;town<40;town++){
    const list=Array.from({length:14},(_,i)=>({seed:(town*7919+i*104729+13)>>>0,x:(i%5)*45,z:Math.floor(i/5)*50})),r=ranks(list)
    assert.deepEqual(r,ranks(list));assert.ok(r.every(k=>k>=0&&k<STEPS))
    for(const p of days)for(const hour of [10,13,16,20])for(const since of [0,turnOver*5+3,turnOver*31]){
      const s=r.map(k=>sortOf(k,since,at(p,hour)))
      list.forEach((o,i)=>{
        const near=list.map((q,j)=>[Math.hypot(q.x-o.x,q.z-o.z),s[j]]).sort((a,b)=>a[0]-b[0]).slice(0,6).map(q=>q[1])
        assert.ok(new Set(near).size>=2,town+' '+p+' '+hour+': '+near)
      })
      assert.ok(new Set(s).size>=4,s.join());assert.ok(s.some(k=>sorts[k].who.length>=3),s.join())
    }
  }
})
test('two in sight are not alike at any hour, whatever tile each is of, and every page finds the same',()=>{
  let same=0,all=0
  for(let town=0;town<30;town++){
    // Spots as far apart as in the centre; ranks made for each half alone, as by two tiles.
    const list=Array.from({length:12},(_,i)=>({seed:(town*7919+i*104729+13)>>>0,x:(i%4)*95+(town*i*7)%30,z:Math.floor(i/4)*100,lang:'et'}))
    for(const half of [list.slice(0,6),list.slice(6)])ranks(half).forEach((r,i)=>{half[i].rank=r})
    const io=(hour,known)=>({known,at:()=>at([],hour),meets:(s,t)=>meeting(s.seed,t),near:s=>list.filter(q=>q!==s&&Math.hypot(q.x-s.x,q.z-s.z)<sight)})
    for(const hour of [3,9,13,20,23])for(const t of [50000,51234,99000]){
      const go=(o,l)=>new Map(l.map(s=>[s,chosen(s,meeting(s.seed,t).since,o)])),now=go(io(hour,new Map()),list),other=go(io(hour),[...list].reverse())
      for(const s of list){
        assert.equal(now.get(s),other.get(s))
        const near=list.filter(q=>Math.hypot(q.x-s.x,q.z-s.z)<=120);if(near.length<2)continue
        all++;if(new Set(near.map(q=>now.get(q))).size<2)same++
      }
    }
  }
  assert.ok(all>1000);const l=[{seed:5,x:0,z:0,rank:2,lang:'et'},{seed:9,x:60,z:0,rank:2,lang:'et'}]
  for(let t=1000;t<90000;t+=777)for(const hour of [3,13,20]){
    const o={at:()=>at([],hour),meets:(s,t)=>meeting(s.seed,t),near:s=>l.filter(q=>q!==s)},r=l.map(s=>chosen(s,meeting(s.seed,t).since,o))
    assert.notEqual(r[0],r[1],hour+' '+t)
  }
  assert.ok(same<=all*.01,same+' of '+all)
  for(let t=0;t<5000;t+=13.7)for(const [n,w] of [[2,'one'],[3,''],[4,'']])assert.ok(Math.abs(meeting(77,t,n,w).since-meeting(77,t).since)<1e-6&&meeting(77,t,n,w).c===meeting(77,t).c,'one clock for all')
})
test('the pairs are of all kinds, a third of the company or so, and no longer always a man and a woman',()=>{
  const n={};for(let i=0;i<4000;i++){const s=sortAt((i+.5)/4000,at());n[s]=(n[s]||0)+1}
  assert.ok(n.mm&&n.ww&&n.mw&&Math.abs(n.mm-n.mw)<200&&Math.abs(n.ww-n.mw)<200)
  const two=(n.mm+n.ww+n.mw)/4000;assert.ok(two>.25&&two<.5,'pairs '+two)
  assert.deepEqual([...new Set(Array.from({length:60},(_,i)=>plain(i*37)))].sort(),['mm','mw','ww'])
  // Why it was so: the last bit of a wardrobe's number is a man's or a woman's.
  for(let i=0;i<50;i++){assert.equal(wardrobe(i*2).model,0);assert.equal(wardrobe(i*2+1).model,1)}
  for(const s of ['mw','mm','ww'])for(let i=0;i<30;i++)assert.deepEqual([0,1].map(k=>looks(s,k,i*991).profile.model),sorts[s].who.map(g=>g[0]==='w'?1:0))
})
test('the company fits the place and the hour',()=>{
  const ok=(s,...a)=>suits(s,at(...a))
  assert.ok(ok('tudengid',['tartu'])&&!ok('tudengid',['old'])&&!ok('tudengid',['tartu'],5));assert.ok(ok('turistid',['old'])&&!ok('turistid',['lasna']))
  assert.ok(ok('kolleegid',['office'])&&ok('kolleegid',['work'])&&!ok('kolleegid',['work'],22)&&!ok('kolleegid'))
  assert.ok(ok('naabrid',['country'])&&!ok('naabrid',['old']));assert.ok(ok('kullerid',[],22)&&!ok('kullerid',['country']));assert.ok(ok('ehitajad',[],8)&&!ok('ehitajad',[],19))
  for(const p of days)for(let h=0;h<24;h++)assert.ok(sorts[sortAt(.99,at(p,h))]&&suits(sortAt(.5,at(p,h)),at(p,h)))
  assert.ok(atWork([{x:10,z:0,type:'Kontor'}],0,0)&&!atWork([{x:90,z:0,type:'Kontor'}],0,0)&&!atWork(null,0,0))
})
test('every company has at least four talks of its own, some that fit at any time, and at least forty in all',()=>{
  assert.ok(company.length>=40,company.length+' talks')
  for(const s of Object.keys(sorts).filter(s=>!duo(s))){
    const own=talks.filter(t=>t.pair===s);assert.ok(own.length>=4,s)
    const p=sorts[s].place?[sorts[s].place[0]]:[],here={places:new Set(p),minutes:13*60,season:'autumn',sky:new Set(),events:new Set()}
    assert.ok(talks.filter(t=>fits(t,s,here)).length>=3,s);assert.ok(talks.filter(t=>fits(t,s,here)).every(t=>t.pair===s),'only its own: '+s)
    assert.deepEqual([...new Set(own.flatMap(t=>t.lines.map(l=>l[0])))].sort(),[...sorts[s].who].sort(),s+': everybody speaks')
  }
  const old=new Set(talks.filter(t=>!company.some(c=>c.about===t.about&&c.pair===t.pair)).flatMap(t=>t.lines.map(l=>l[1])))
  for(const t of company)for(const [,text] of t.lines)assert.ok(!old.has(text),text)
})
test('children: by day, with a grown-up of their own, never by a bar, a club, a casino or a gun shop, nor while there is shooting',()=>{
  for(const s of Object.keys(sorts)){
    const kids=sorts[s].who.filter(g=>voices[g].age==='child')
    assert.equal(minors(s),kids.length>0||s==='noored',s)
    if(minors(s))for(let u=0;u<1;u+=.01)assert.notEqual(sortAt(u,at([],13,{calm:false})),s)
    if(!kids.length)continue
    assert.ok(kids.length<sorts[s].who.length&&sorts[s].ways==='one',s+': they come and leave together')
    for(let h=0;h<24;h++)if(h<8||h>=19)assert.ok(!suits(s,at([],h)),s+' '+h)
    assert.ok(suits(s,at([],12))&&!suits(s,at([],12,{calm:false})))
    for(const t of talks.filter(t=>t.pair===s)){
      assert.ok(!t.when?.event,t.about)
      for(const [,text] of t.lines)assert.doesNotMatch(text,/õlu|õlle|viin|joo(?!ks)|baar|püss|relv|politsei|varas|varga|kasiino|võlg|suits(?!u)|loll|paks|kole/i,text)
    }
  }
  for(const q of [{type:'Baar'},{type:'Ööklubi'},{kind:'ooklubi'},{type:'Kasiino'},{type:'Relvapood'},{shop:'alkohol'},{name:'Vana Pubi'}])assert.ok(!calm([{x:20,z:0,...q}],0,0)&&calm([{x:90,z:0,...q}],0,0),JSON.stringify(q))
  assert.ok(calm([{x:3,z:3,type:'Kohvik'}],0,0)&&calm(null,0,0))
  const src=readFileSync(new URL('../public/chats.js',import.meta.url),'utf8')
  assert.ok(src.includes('if(!minors(sort))locals.add(q.local)'),'nobody in such a company can be hit');assert.ok(src.includes("look.age==='child')"),'nobody rings at a child')
})
test('a company with a child comes and leaves together, from one side, and nobody of three or more goes early',()=>{
  for(let seed=1;seed<40;seed++)for(let t=0;t<900;t+=3.7){
    const a=meeting(seed,t,2,'one');assert.ok(!a.early&&!a.say);assert.deepEqual(a.people[0],a.people[1])
    if(a.people[0].walking)assert.ok(Math.abs(a.people[0].side)===1)
    const b=meeting(seed,t,4);assert.equal(b.people.length,4);assert.ok(!b.early&&b.people.every(q=>q.shown===b.people[0].shown));if(b.say)assert.ok(b.say.by<4)
    assert.ok(b.since<=t+1e-6&&b.next>t);assert.deepEqual(meeting(seed,t),meeting(seed,t,2))
    assert.ok(talker(seed,t,4).who<4);assert.equal(talker(seed,t).who,talker(seed,t,2).who)
  }
  // The side they go away to is the other one, straight on.
  const m=Array.from({length:900},(_,t)=>meeting(5,t,2,'one')),i=m.findIndex((q,k)=>k&&m[k-1].phase==='empty'&&q.phase==='come'),o=m.slice(i).find(q=>q.phase==='leave')
  assert.equal(o.people[0].side,-m[i].people[0].side);assert.ok(life.come>0)
})
test('three and four stand in a loose ring on the pavement, face its middle and turn to who speaks',()=>{
  for(let seed=0;seed<60;seed++){
    const a=seed*.7,s={x:5,z:-3,dx:Math.cos(a),dz:Math.sin(a),seed}
    assert.deepEqual(places(s,2),members(s))
    for(const n of [3,4]){
      const at=places(s,n);assert.equal(at.length,n)
      for(const [i,q] of at.entries()){
        const u=(q.x-s.x)*s.dx+(q.z-s.z)*s.dz,v=-(q.x-s.x)*s.dz+(q.z-s.z)*s.dx
        assert.ok(Math.abs(v)<=.66&&Math.abs(u)<=.9,'on the pavement')
        for(let j=0;j<i;j++)assert.ok(Math.hypot(q.x-at[j].x,q.z-at[j].z)>.75,n+' not in one another')
        // A figure looks to -z at yaw 0.
        assert.ok(-Math.sin(q.a)*(s.x-q.x)-Math.cos(q.a)*(s.z-q.z)>0,'faces the middle')
        for(const o of at)if(o!==q){const w=q.a+towards(q,o.x,o.z);assert.ok(-Math.sin(w)*(o.x-q.x)-Math.cos(w)*(o.z-q.z)>0)}
      }
    }
  }
})
test('looks go with the age and the voice; in a company no two sound the same',()=>{
  for(const [name,s] of Object.entries(sorts)){
    assert.equal(new Set(s.who).size,s.who.length,name);assert.ok(s.who.every(g=>voices[g]))
    for(let seed=1;seed<25;seed++)for(const [k,g] of s.who.entries()){
      const l=looks(name,k,seed*677,'autumn');assert.deepEqual(l,looks(name,k,seed*677,'autumn'));assert.equal(l.profile.model,voices[g].woman?1:0)
      if(voices[g].age==='child'){assert.equal(l.tall,CHILD);assert.ok(l.profile.jewel===0&&l.profile.fit[4]===0)}
      if(['child','teen'].includes(voices[g].age))assert.equal(l.profile.face,0,'no beard')
      if(voices[g].age==='old')assert.ok(l.profile.hairColor===6&&l.stride.stride<1)
      if(voices[g].age==='teen')assert.ok(l.tall<1&&l.profile.hairColor!==6)
    }
  }
  assert.ok(about>50)
})
