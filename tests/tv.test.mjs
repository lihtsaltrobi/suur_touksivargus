// B1514: the made-up TV crew at the Tervisekassa door: where it stands (tv-rules.js), when the reporter comes over
// or calls after you, the camera's picture, the interview tree, and the server's check before the interview airs
// in Tõuksi Tõde (server/tv.mjs, server/msg/tv.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {search} from '../public/address-search.js'
import {show,crew,place,door,out,along,spots,visitors,visitorRoute,routeAt,facing,reach,pace,wait,react,canAsk,inShot,crossing,interview,paths,shown,ending,lines,pick,aired,nearCrew,gap} from '../public/tv-rules.js'
import {write,stories} from '../public/news-rules.js'
import {tvStudio} from '../server/tv.mjs'
import {tv as handler} from '../server/msg/tv.mjs'

const index=JSON.parse(gunzipSync(readFileSync(new URL('../server/street-index.json.gz',import.meta.url))))
const dot=(a,b)=>a.x*b.x+a.z*b.z,rel=q=>({x:q.x-door.x,z:q.z-door.z})

test('the crew stands on the pavement before Lastekodu 48, the house the game\'s address search finds',()=>{
  assert.equal(place.address,'Lastekodu 48, Tallinn')
  const hit=search(index,'Lastekodu 48',{x:door.x,z:door.z})[0]
  assert.equal(hit.kind,'house');assert.equal(hit.name,'Lastekodu 48')
  assert.ok(Math.hypot(hit.x-door.x,hit.z-door.z)<25,'the door is by the address point at the kerb')
  assert.ok(dot(rel(hit),out)>10,'out of the wall points to Lastekodu')
  assert.ok(Math.abs(dot(out,along))<1e-9&&Math.abs(Math.hypot(out.x,out.z)-1)<1e-9)
  for(const [who,q] of Object.entries(spots)){
    const o=dot(rel(q),out)
    assert.ok(o>2&&o<9,who+' stands outside the wall, short of the service road: '+o)
    assert.ok(nearCrew(q.x,q.z),who+' within the server\'s reach')
  }
  assert.ok(dot(rel(spots.camera),out)>dot(rel(spots.reporter),out)+4,'the camera films her from the street side')
})

test('people come out of the door to the footpath and walk off along it, past the reporter',()=>{
  for(const seed of [0,1,2,3,4,5,6,7,8,9]){
    const path=visitorRoute(seed),first=routeAt(path,0)
    assert.ok(Math.hypot(first.x-door.x,first.z-door.z)<1.5,'from the door')
    assert.ok(Math.abs(dot(rel(path[1]),out)-visitors.footpath)<1e-9&&Math.abs(dot(rel(path[2]),out)-visitors.footpath)<1e-9,'then on the footpath')
    let near=Infinity,s=0,o
    while((o=routeAt(path,s))){near=Math.min(near,Math.hypot(o.x-spots.reporter.x,o.z-spots.reporter.z));assert.ok(Math.abs(Math.hypot(o.dx,o.dz)-1)<1e-9);s+=.5}
    assert.ok(near<reach.walker-3,'passes the reporter: '+near)
    assert.ok(s>visitors.away,'walks off out of the crew\'s way')
    assert.equal(routeAt(path,1e6),null)
  }
  assert.notDeepEqual(visitorRoute(1)[2],visitorRoute(2)[2],'both ways')
})

test('figures face local -z: facing() turns them to look at the target',()=>{
  for(const [tx,tz] of [[3,0],[0,3],[-2,-5],[4,-1]]){
    const a=facing(0,0,tx,tz),l=Math.hypot(tx,tz)
    assert.ok(Math.abs(-Math.sin(a)-tx/l)<1e-9&&Math.abs(-Math.cos(a)-tz/l)<1e-9,tx+','+tz)
  }
})

test('the reporter comes over within 8 m, the E prompt shows within 4 m, and sprinting past or walking off makes her call after you',()=>{
  const c={mode:'idle',cool:0},walk=d=>({d,speed:1.5,free:true})
  assert.equal(react(c,walk(reach.notice+.5),0),null)
  assert.equal(react(c,walk(reach.notice-.5),0),'notice');assert.equal(c.mode,'chase')
  assert.equal(react(c,walk(5),100),null,'standing near her is fine')
  assert.equal(react(c,walk(reach.flee+.1),200),'fled');assert.equal(c.mode,'idle')
  assert.equal(react(c,walk(3),300),null,'she sulks for a while');assert.equal(react(c,walk(3),200+wait.fled),'notice')
  // Sprinting past, before or after she noticed you.
  const d={mode:'idle',cool:0}
  assert.equal(react(d,{d:6,speed:pace.sprint+.5,free:true},0),'fled');assert.equal(d.mode,'idle')
  const e={mode:'chase',cool:0}
  assert.equal(react(e,{d:5,speed:pace.sprint,free:true},0),'fled')
  // In a car or a dialog she lets you be; during the interview nothing changes.
  const f={mode:'chase',cool:0}
  assert.equal(react(f,{d:3,speed:9,free:false},0),null);assert.equal(f.mode,'idle')
  assert.equal(react({mode:'idle',cool:0},{d:3,speed:0,free:false},0),null)
  const g={mode:'talk',cool:0};assert.equal(react(g,walk(30),0),null);assert.equal(g.mode,'talk')
  assert.equal(canAsk(reach.prompt-.1,true,0),true);assert.equal(canAsk(reach.prompt+.1,true,0),false)
  assert.equal(canAsk(1,false,0),false);assert.equal(canAsk(1,true,10,wait.after),false);assert.equal(canAsk(1,true,wait.after,wait.after),true)
})

test('walking through the camera\'s picture without stopping is "Sattusid kaadrisse", once',()=>{
  const cam=spots.camera,her=spots.reporter
  const mid={x:(cam.x+her.x)/2,z:(cam.z+her.z)/2}
  assert.equal(inShot(cam,her,mid.x,mid.z),true)
  assert.equal(inShot(cam,her,her.x+(her.x-cam.x)*.3,her.z+(her.z-cam.z)*.3),true,'just behind her')
  assert.equal(inShot(cam,her,cam.x-(her.x-cam.x),cam.z-(her.z-cam.z)),false,'behind the camera')
  assert.equal(inShot(cam,her,mid.x+along.x*4,mid.z+along.z*4),false,'beside the picture')
  // A walk across: out, in, in, out.
  const s={}
  const across=(t,stop=false)=>[-4,-1,0,1,4].map((k,i)=>crossing(s,inShot(cam,her,mid.x+along.x*k,mid.z+along.z*k),stop&&k===0?0:4.7,t+i*300))
  assert.deepEqual(across(0),[false,false,false,false,true])
  assert.deepEqual(across(2000),[false,false,false,false,false],'not again straight away')
  assert.deepEqual(across(2000+wait.shot,true),[false,false,false,false,false],'stopping in the picture is posing, not crossing')
  assert.deepEqual(across(4000+wait.shot*2),[false,false,false,false,true])
  assert.equal(lines.shot,'Sattusid kaadrisse');assert.equal(lines.fled,'Miks te põgenete?!');assert.equal(lines.prompt,'Anna intervjuu')
})

// Estonian sentences: letters and punctuation only, no template leftovers, no English.
const estonian=(text,where)=>{
  assert.equal(typeof text,'string',where)
  assert.ok(text.length>2&&text.length<220,where+': '+text)
  assert.match(text,/^[\p{L}\p{N} .,:;!?'’„“”"()\-–—…/]+$/u,where+': '+text)
  assert.doesNotMatch(text,/undefined|null|NaN|\{|\}| {2}|^\s|\s$/,where+': '+text)
  assert.doesNotMatch(text,/\b(the|and|you|your|what|yes|no|is|are|tap|water|interview)\b/i,where+' is not English: '+text)
}
test('the interview: three questions on every path, two or three answers each, in Estonian, ending with the air time',()=>{
  const all=paths()
  assert.ok(all.length>=4,'it branches: '+all.length)
  for(const path of all)assert.equal(path.length,3,path.join('→'))
  const ids=Object.keys(interview).filter(k=>k!=='start'),used=new Set(all.flat())
  assert.deepEqual([...used].sort(),ids.sort(),'every question is reachable')
  for(const id of ids){
    const q=interview[id]
    assert.ok(q.answers.length>=2&&q.answers.length<=3,id)
    estonian(q.ask,id)
    for(const a of q.answers){
      estonian(a.label,id+' answer');estonian(a.reply,id+' reply')
      assert.ok(a.next==='end'||Object.hasOwn(interview,a.next),id+' → '+a.next)
    }
  }
  assert.match([...ids.map(id=>interview[id].ask)].join(' '),/mulli/i,'it is about the bubbly taps')
  assert.match(ids.flatMap(id=>interview[id].answers.map(a=>a.label)).join(' '),/[õäöü]/)
  assert.ok(ids.some(id=>interview[id].answers.some(a=>a.label==='Ei kommenteeri!')))
  assert.equal(lines.end,'Saade on eetris täna kell 21!')
  assert.ok(ending('Aitäh!').includes(lines.end))
  assert.equal(shown('Kas?',null),'„Kas?“');assert.equal(shown('Kas?','Jah!'),'„Jah!“ „Kas?“')
  for(const list of [lines.piece,lines.ask,lines.answer])for(const l of list)estonian(l,'line')
  for(const l of [lines.notice,lines.nudge,lines.fled,lines.shot,lines.thanks,lines.end,lines.prompt])estonian(l,'line')
  assert.ok(lines.answer.includes('Ei kommenteeri!'))
  assert.equal(pick(lines.ask,17),pick(lines.ask,17));assert.ok(lines.ask.includes(pick(lines.ask,'w-3')))
})

test('the show, the channel and the people are made up',()=>{
  const names=[show.name,show.channel,...Object.values(crew).map(c=>c.name)].join(' ')
  assert.doesNotMatch(names,/\bETV\b|\bERR\b|Kanal 2|TV3|Pealtnägija|Radar|Delfi|Postimees|Reporter\b|Ringvaade|Aktuaalne/)
})

test('the server airs an interview only near the crew, once in 30 minutes per identity',()=>{
  const studio=tvStudio(),at=(o={})=>({id:1,uid:'uid-a',name:'Mari',room:'city',x:spots.reporter.x+3,z:spots.reporter.z,...o})
  assert.equal(studio.air(at({uid:''}),0),'Oota, ühendus alles käib')
  assert.equal(studio.air(at({x:spots.reporter.x+reach.server+.5}),0),'Kaamera on liiga kaugel')
  assert.equal(studio.air(at({room:'office'}),0),'Kaamera on liiga kaugel')
  assert.equal(studio.air(at(),1000),null)
  assert.equal(studio.air(at(),1000+gap-1),'Sinuga on täna juba räägitud')
  assert.equal(studio.air(at({uid:'uid-b'}),2000),null,'another identity is its own')
  assert.equal(studio.air(at(),1000+gap),null)
  assert.equal(aired(at(),null,0),null)
})

test('the {tv} packet: the server\'s own name and position, a story only when it airs, never the packet\'s',()=>{
  const told=[],sent=[],w={studio:tvStudio(),send:(s,o)=>sent.push(o),news:(kind,o)=>told.push([kind,o])}
  const p={id:1,name:'Mari',room:'city',x:spots.reporter.x,z:spots.reporter.z};Object.defineProperty(p,'uid',{value:'uid-aaaaaaaa',enumerable:false})
  const c={},run=(m,now)=>handler.tv(m,{s:{},p,c,now,w})
  run({tv:{aired:'yes',name:'Häkker'}},0);run({tv:true},0);run({},0)
  assert.equal(told.length+sent.length,0,'nothing but {tv:{aired:true}}')
  run({tv:{aired:true,name:'Häkker',news:{headline:'x'}}},1000)
  assert.deepEqual(told,[['tv',{key:'uid-aaaaaaaa',by:'Mari'}]]);assert.deepEqual(sent,[{tv:{aired:true}}])
  run({tv:{aired:true}},1500);assert.equal(sent.length,1,'a packet every 2 s at most')
  run({tv:{aired:true}},4000);assert.deepEqual(sent.at(-1),{tv:{error:'Sinuga on täna juba räägitud'}});assert.equal(told.length,1)
  Object.assign(p,{x:p.x+50});c.nextTv=0
  const far={...w,studio:tvStudio()};handler.tv({tv:{aired:true}},{s:{},p,c,now:9000,w:far})
  assert.deepEqual(sent.at(-1),{tv:{error:'Kaamera on liiga kaugel'}});assert.equal(told.length,1)
  // The story names the player and the show.
  assert.ok(stories.tv)
  const s=write('tv',{by:'Mari'},1,()=>0)
  assert.equal(s.section,'Teler');assert.match(s.headline,/Mari/);assert.match(s.headline+' '+s.body,/Mullijaht/)
})
