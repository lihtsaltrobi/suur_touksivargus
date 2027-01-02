// B2426: somebody is taken out of their car: how long it takes, that nobody goes through the car, a door or another, what they do then, and that
// one of two who grab the same door gets it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as R from '../public/carjack-rules.js'
import {peopleOf,temper} from '../public/car-people-rules.js'
import {doorFor} from '../public/acts.js'
import {hulls} from '../public/thing-rules.js'
import {validState} from '../server/state.mjs'
import {lines} from '../public/carjack-lines.js'

// Everything of the traffic one can take.
const types=[{type:'Car'},{type:'Car',cab:true,taxi:true},{type:'Car',patrol:true,police:true},{type:'Van'},{type:'Van',patrol:true,police:true},{type:'Sport'},{type:'Truck'},...['BinLorry','Rig','Timber','Kombi','Suv','Hatch','Saloon'].filter(t=>hulls[t]).map(type=>({type}))]
const seg=(p,[a,b])=>{const dx=b.x-a.x,dz=b.z-a.z,u=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a.x-dx*u,p.z-a.z-dz*u)}
const apart=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const every=function*(){
  for(const t of types){
    const d=doorFor({ride:t.type,cab:t.cab,patrol:t.patrol,color:0x225588}),size=hulls[t.type].size
    for(const side of [-1,1])for(let i=0;i<60;i++)for(const out of [false,true]){
      const room=i%3?undefined:[R.TIGHT,R.TIGHT],o={id:'300,600,'+i,type:t.type,taxi:t.taxi,police:t.police,x:0,z:0,a:0,side,out,room},m=R.moodAt(o)
      for(const from of [{x:side*3,z:2},{x:-side*2.5,z:1},{x:.4,z:-size[1]/2-1},{x:.3,z:size[1]/2+1}]){
        const way=R.wayTo(from,d,side,size),T=R.times(m?.mood,Math.max(.25,Math.min(1.6,R.lengthOf(way)/R.PACE)),m?.over)
        yield {t,d,size,side,o,m,way,T,people:R.exits(o,d,T)}
      }
    }
  }
}
test('at the door it takes one and a half to two and a half seconds, more only when they hold on, and the walk round the car',()=>{
  for(const mood of ['scared','angry','pleading']){const T=R.times(mood,.4);assert.ok(T.take+.95>1.5&&T.take+.95<2.7,mood+' '+(T.take+.95))}
  assert.ok(R.times('holds',.4).take>R.times('angry',.4).take+1);assert.equal(R.times('fights',.4).take,undefined)
  assert.ok(R.times(null,.4).take<1,'nobody in front: open it and sit in')
  assert.deepEqual(R.halt(0),{way:0,time:0});assert.ok(R.halt(8).way<6)
})
test('whoever takes the car walks round it, stands clear of its door, and nobody meets anybody on the way out',()=>{
  let seen=0
  for(const {t,d,size:[w,l],side,way,T,people,o} of every()){
    const what=t.type+(t.cab?' takso':'')+' '+o.id+' '+side+(o.out?' out':''),end=Math.max(T.end,...people.map(q=>q.at+q.lasts))
    for(let s=0;s<=end+.01;s+=.05){
      const me=s<=T.end+.05?R.taker(s,T,way,side):null,open=R.doorNow(Math.min(s,T.end),T)
      if(me){
        for(const k in me)assert.ok(typeof me[k]==='boolean'||Number.isFinite(me[k]),what+': '+k)
        assert.ok(Math.abs(me.x)>w/2+.18||Math.abs(me.z)>l/2+.18,`${what}: through the car at ${s.toFixed(2)} s: ${me.x.toFixed(2)}, ${me.z.toFixed(2)}`)
        if(open>.02)assert.ok(seg(me,R.leaf(d,side,open))>.2,`${what}: in the door at ${s.toFixed(2)} s, ${seg(me,R.leaf(d,side,open)).toFixed(2)} m`)
      }
      const out=[]
      for(const q of people){
        const u=(s-q.at)/q.lasts;if(u<=0||u>1)continue
        const at=R.exitAt(u,q.d,q.side,q.over,q.room);at.q=q
        if(Math.abs(at.x)>=q.d.half+.12)out.push(at)
        const leaf=q.door==='front'&&q.side===side?R.leaf(d,side,open):R.leaf(q.d,q.side,1)
        assert.ok(seg(at,leaf)>.16||Math.abs(at.x)<q.d.half-.1,`${what}: ${q.seat} in the door at ${u.toFixed(2)}, ${seg(at,leaf).toFixed(2)} m`)
      }
      for(const a of out){
        if(me)assert.ok(apart(a,me)>.4,`${what}: ${a.q.seat} and the player ${apart(a,me).toFixed(2)} m apart at ${s.toFixed(2)} s`)
        for(const b of out)if(a!==b)assert.ok(apart(a,b)>.45,`${what}: ${a.q.seat} and ${b.q.seat} ${apart(a,b).toFixed(2)} m apart`)
      }
      seen++
    }
  }
  assert.ok(seen>50000)
})
test('everybody in the car gets out of it once, the one at the player\'s door is the one pulled, and the driver is never there twice',()=>{
  for(const {people,o,T} of every()){
    const all=peopleOf(o)
    assert.deepEqual(people.map(q=>q.seat),all.map(q=>q.seat).filter(s=>!(o.out&&s==='driver')),'who stands outside already is not in it')
    assert.ok(people.filter(q=>q.pulled).length<=1);for(const q of people)assert.equal(q.n,all.find(v=>v.seat===q.seat).n)
    if(!o.out)assert.ok(people.some(q=>q.pulled))
    for(const q of people)assert.ok(Number.isFinite(q.at)&&q.at>=T.opened&&q.lasts>.3)
  }
})
test('on the road they keep clear of the car, and every story comes to its end',()=>{
  const size=[1.9,4.5],car={x:100,z:50,a:.7}
  for(const mood of ['scared','angry','pleading','holds'])for(const side of [-1,1])for(const first of [true,false])for(const leaves of [0,1.2,9]){
    const at=R.toWorld(car,{x:side*2.6,z:.2}),W=q=>R.toWorld(car,q),steps=R.story(mood,{at,car,size,first,kerb:W({x:side*6,z:.5}),away:W({x:side*6,z:15}),off:W({x:side*6,z:40})})
    const m={...at,a:0,i:0,since:0,steps},did=new Set();let t=0,done=false
    for(;t<120&&!done;t+=1/30){
      const gone=t>leaves&&leaves<9||t>40,was={x:m.x,z:m.z},r=R.act(m,1/30,{car,size,gone,free:()=>true});did.add(r.do);done=r.done&&m.i===steps.length-1
      if(!gone){const q=R.toLocal(car,m);assert.ok(Math.abs(q.x)>size[0]/2+.2||Math.abs(q.z)>size[1]/2+.2,`${mood}: in the car`)}
      assert.ok(Math.hypot(m.x-was.x,m.z-was.z)<=5/30+1e-6,'no jump')
    }
    assert.ok(done,mood+' ends, at step '+m.i);assert.ok(did.has('phone'))
    if(mood==='scared')assert.ok(did.has('hands'));if(mood==='angry'){assert.ok(did.has('fist'));if(first&&leaves===9)assert.ok(did.has('thump'),'the boot, as long as the car stands')}
    if(mood==='pleading'&&leaves)assert.ok(did.has('plead'))
  }
})
test('from wherever they stand beside the car, close up against it too, they get to any other side of it without going through',()=>{
  const size=[1.9,4.5],car={x:0,z:0,a:0},spots=[[0,-2.35],[.7,-2.4],[-1.05,1],[1.1,-2],[0,2.4],[3,0],[-1,-2.3]],ends=[[1.5,1.8],[-1.5,1.8],[0,-4],[0,5]]
  const hit=(x,z)=>Math.abs(x)<size[0]/2&&Math.abs(z)<size[1]/2
  for(const [x,z] of spots)for(const [X,Z] of ends){
    const m={x,z,a:0,i:0,since:0,steps:[{go:{x:X,z:Z},pace:2},{do:'look',for:1}]}
    for(let t=0;t<9&&!m.i;t+=1/30){R.act(m,1/30,{car,size,gone:false,free:()=>true});assert.ok(!hit(m.x,m.z),`${x},${z} to ${X},${Z}: in the car at ${m.x.toFixed(2)},${m.z.toFixed(2)}`)}
    assert.ok(m.i===1&&Math.hypot(m.x-X,m.z-Z)<.1,`${x},${z} gets to ${X},${Z}`)
  }
})
test('the car settles a little after it was taken: whoever goes to its boot gets there without walking on the spot, and shut in they do what comes next',()=>{
  const size=[1.9,4.5],was={x:0,z:0,a:0}
  for(const a of [0,.15,-.15,.35])for(const [ox,oz] of [[0,0],[.3,0],[-.3,0],[.6,0],[0,.6],[-.6,.5]])for(const [x,z] of [[-.9,-3.2],[.9,-3.2],[2,-.6],[-2.2,-.6]]){
    const car={x:ox,z:oz,a},on=q=>{const l=R.toLocal(car,q);return Math.abs(l.x)<size[0]/2+.22&&Math.abs(l.z)<size[1]/2+.22}
    const steps=R.story('angry',{at:{x,z},car:was,size,kerb:{x:4,z:0},away:{x:4,z:17},off:{x:4,z:60},first:true}),thump=steps.findIndex(s=>s.do==='thump')
    const m={x,z,a:0,i:2,since:0,steps};let still=0,t=0,from={x,z}
    for(;t<14&&m.i<thump;t+=1/30){R.act(m,1/30,{car,size,gone:false,free:(x,z)=>!on({x,z})||on(m)});if(Math.hypot(m.x-from.x,m.z-from.z)>.3){from={x:m.x,z:m.z};still=0}else still+=1/30
      assert.ok(still<.9,`from ${x},${z}, the car at ${ox},${oz},${a}: on the spot at ${m.x.toFixed(2)},${m.z.toFixed(2)}`)}
    const l=R.toLocal(car,m);assert.ok(m.i===thump&&Math.abs(l.z-1.8)<.1&&Math.abs(Math.abs(l.x)-1.37)<.1,'at the boot')
  }
  const m={x:0,z:0,a:0,i:0,since:0,steps:[{go:{x:3,z:0},pace:1.6},{do:'look',for:1}]};let t=0
  for(;t<9&&!m.i;t+=1/30)R.act(m,1/30,{car:null,size,gone:true,free:(x,z)=>Math.hypot(x,z)<.2})
  assert.ok(m.i===1&&t<4,'shut in for '+t.toFixed(1)+' s')
})
test('they go round whoever stands in the way, or wait',()=>{
  const m={x:0,z:0,a:0,i:0,since:0,steps:[{go:{x:0,z:-6},pace:2},{do:'look',for:1}]},post={x:0,z:-3}
  for(let t=0;t<8;t+=1/30){R.act(m,1/30,{free:(x,z)=>Math.hypot(x-post.x,z-post.z)>.5});assert.ok(Math.hypot(m.x-post.x,m.z-post.z)>.5)}
  assert.ok(m.z<-5.8)
})
const good={id:'300,600,3',type:'Car',x:10,z:20,a:1,at:1e12,v:0,by:4,side:-1,from:[12,20,0],color:0x112233}
test('the server takes a proper claim of a car and no other, and only so many',()=>{
  const key='jack:'+good.id,ok=o=>validState('city',{[key]:o})
  assert.ok(ok(good));assert.ok(ok({...good,taxi:true,fight:good.at+1500}))
  for(const bad of [{id:'x'},{type:'Maja'},{side:0},{v:90},{from:[99,99,0]},{at:'eile'},{by:1.5},{police:'jah'},{room:[9,1]},{room:[1.2]},{fight:good.at-5},{color:-1},{x:NaN}])assert.ok(!ok({...good,...bad}),JSON.stringify(bad))
  const many=n=>Object.fromEntries(Array.from({length:n},(_,i)=>['jack:a'+i,{...good,id:'a'+i}]))
  assert.ok(validState('city',many(R.MOST)));assert.ok(!validState('city',many(R.MOST+1)))
  assert.ok(R.stale(good,good.at+R.GRAB+1));assert.ok(!R.stale({...good,fight:good.at+1000},good.at+R.GRAB+1))
})
test('the claim is let go of in the change that makes the car a ride',()=>{
  const of=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
  assert.match(of('server/msg/world.mjs'),/startsWith\('jack:'\)/)
  assert.match(of('public/rides.js'),/\['ride:'\+id\]:ride,\[claim\]:null/)
  assert.doesNotMatch(of('public/acts.js'),/throwDriver/,'nobody else is made for the one thrown out')
})
test('there are words for everybody, short ones',()=>{
  for(const k of ['scared','angry','pleading','holds','fights','officer','fare','rider','cabbie','trucker','gone','call','free','tired','ouch'])assert.ok(lines[k].length>=2,k)
  for(const l of Object.values(lines).flat())assert.ok(l.length<60,l)
  for(let i=0;i<400;i++)for(const q of peopleOf({id:'1,2,'+i,type:'Car'}))assert.ok(lines[temper('1,2,'+i,q)])
})
