// B1595: the band Pudelipost at their suvila by the Võsu beach promenade, and its "viis miinust" on the Varbola rules.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {open} from 'node:fs/promises'
import {inflateRawSync} from 'node:zlib'
import {T} from '../public/art.js'
import {floors} from '../public/clearings.js'
import '../public/vosu-art.js'
import {built as builds,lamps} from '../public/vosu-art.js'
import {inside as within} from '../public/shapes.js'
import {inverse} from '../public/projection.js'
import {decode} from '../server/rural-tiles.mjs'
import {voiceId} from '../public/voice-rules.js'
import {spoken,collect} from '../tools/voice-lines.mjs'
import {centre,frame,world,local,owns,house,window_,door,table,pole,hoop,rim,yard,onYard,spots,spotsUV,match,waitSpot,talkSpot,
  band,vodka,members,inside,onBreak,watch,doorStep,period,recording,phase,breakThrow,every,flight,beat,step,bars,playBars,level,hearing,
  lyrics,lyricAt,nameLine,banter,say,voiced,pay,fresh,revive,paid,won} from '../public/vosu-rules.js'
import * as varbola from '../public/varbola-court-rules.js'
import {browser} from './helpers/browser.mjs'
import {judge,power,msPerMetre,toHoop,aimAt,offSpot,outAt,court} from '../public/plugins/horse/rules.js'

browser() // the signs on the house draw on a canvas
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// The archived OSM tiles round the plot (server/rural.bin), read as server/geo.mjs does.
async function tilesAround(i0,j0){
  const {names}=JSON.parse(readFileSync(new URL('../server/rural.json',import.meta.url)))
  const f=await open(new URL('../server/rural.bin',import.meta.url))
  const rd=async(o,s)=>{const b=Buffer.alloc(s);await f.read(b,0,s,o);return b}
  const n=(await rd(0,4)).readUInt32LE(0),head=await rd(4,n*8),want=new Set(),out=[]
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++)want.add((i0+di)+','+(j0+dj))
  let off=4+n*8
  for(let k=0;k<n;k++){
    const i=head.readInt16LE(k*8),j=head.readInt16LE(k*8+2),s=head.readUInt32LE(k*8+4)
    if(want.has(i+','+j))out.push(decode(i,j,JSON.parse(inflateRawSync(await rd(off,s))),names))
    off+=s
  }
  await f.close()
  return out
}
const seg=(px,pz,[ax,az],[bx,bz])=>{const dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/L));return Math.hypot(px-ax-dx*t,pz-az-dz*t)}

test('B1595: the suvila stands on free grass at Võsu, south of the beach promenade, in one tile',async()=>{
  const [lon,lat]=inverse(frame.x,frame.z)
  assert.ok(Math.abs(lon-25.96)<.003&&Math.abs(lat-59.578)<.002,lon+','+lat) // Võsu, by the beach
  const tiles=await tilesAround(Math.round(frame.x/300),Math.round(frame.z/300))
  const ways=tiles.flatMap(t=>t.ways),blocks=tiles.flatMap(t=>t.blocks)
  assert.ok(ways.some(w=>w.name==='Ranna')&&ways.some(w=>w.surface==='paving_stones'))
  // The house, the yard, the table and the basket: clear of every way and every OSM building.
  for(let u=-17;u<=17;u+=.5)for(let v=-10.5;v<=9.5;v+=.5){
    const q=world(u,v)
    for(const w of ways)for(let k=0;k+1<w.line.length;k++)assert.ok(seg(q.x,q.z,w.line[k],w.line[k+1])-w.width/2>5,u+','+v+' by '+w.name)
    for(const b of blocks)for(let k=0;k+1<b.line.length;k++)assert.ok(seg(q.x,q.z,b.line[k],b.line[k+1])>10,u+','+v)
  }
  // The promenade runs north of the yard (-v), along u.
  const prom=ways.filter(w=>w.surface==='paving_stones').flatMap(w=>w.line).map(([x,z])=>local(x,z)).filter(q=>Math.abs(q.u)<20)
  assert.ok(prom.length&&prom.every(q=>q.v<-15&&q.v>-30),JSON.stringify(prom))
  const t={x:Math.round(frame.x/300)*300,z:Math.round(frame.z/300)*300}
  for(const q of [world(house.u1,house.v1),world(yard.u0,yard.v0),rim,world(table.u,table.v)])assert.ok(owns(t,q.x,q.z))
})

test('B1595: the house is built by its tile: walls, the window and door to the yard, the table, the basket, the REC lamp',()=>{
  const before=builds,t={x:Math.round(frame.x/300)*300,z:Math.round(frame.z/300)*300,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>4}
  for(const f of floors)f(t)
  assert.equal(builds,before+1)
  assert.ok(t.keep.length===1&&t.covers.length===1&&t.solids.length>=5)
  const mid=world((house.u0+house.u1)/2,(house.v0+house.v1)/2)
  assert.ok(t.solids.some(s=>within(s,mid.x,mid.z,.1)&&s.h>4+house.h))
  for(const q of [world(table.u,table.v),world(pole.u,pole.v)])assert.ok(t.solids.some(s=>within(s,q.x,q.z,.1)))
  for(const q of spots)assert.ok(!t.solids.some(s=>within(s,q.x,q.z,.3))) // the spots are open grass
  assert.ok(lamps.rec)
  // The window and the door are in the wall to the yard, the window wide enough to see the studio.
  assert.ok(window_.u1-window_.u0>3&&window_.u1<door.u0&&window_.u0>house.u0&&door.u1<house.u1)
  for(const s of Object.values(inside))assert.ok(s.u>house.u0&&s.u<house.u1&&s.v>house.v0&&s.v<house.v1)
  const t2={x:t.x+300,z:t.z,g:new T.Group(),keep:[],rides:[],solids:[],height:()=>4}
  for(const f of floors)f(t2)
  assert.equal(builds,before+1)
})

test('B1595: viis miinust with Liis is the Varbola game: the same shared court, throw, gold spot and minuses',()=>{
  // Both are court() of plugins/horse/rules.js; only the rim, the spots and the bot differ.
  assert.deepEqual(Object.keys(match).sort(),Object.keys(varbola.match).sort())
  assert.equal(String(match.shoot),String(varbola.match.shoot))
  assert.deepEqual(match.players,['player','liis']);assert.equal(match.rim,rim);assert.equal(rim.y,3.05)
  const src=readFileSync(new URL('../public/vosu.js',import.meta.url),'utf8'),var_=readFileSync(new URL('../public/varbola-court.js',import.meta.url),'utf8')
  for(const s of [src,var_]){assert.match(s,/from '\.\/horse-court\.js'/);assert.match(s,/horseCourt\(\{rules:match/);assert.doesNotMatch(s,/judge\(|performance\.now\(\)-charging/)}
  const at=(q,da=0)=>({x:q.x,z:q.z,a:aimAt(q,rim)+da}),held=(g,who)=>({...g,owner:who})
  for(const q of spots){
    const d=toHoop(q,rim);assert.ok(d>1&&d<7.5)
    assert.ok(onYard(local(q.x,q.z),.5))
    assert.ok(match.shoot(held(match.startGame(),'player'),'player',at(q),power(d*msPerMetre)).attempt.hit)
    assert.ok(!match.shoot(held(match.startGame(),'player'),'player',at(q,.5),d).attempt.hit)
    const b=match.botSpot(q,q);assert.ok(!offSpot(b,q)&&onYard(local(b.x,b.z),.3))
  }
  // A basket makes Liis match it from the gold spot; her miss there is a minus; five lose.
  let g=match.startGame()
  assert.deepEqual(match.ballSpot(g),spots[1])
  g=match.shoot(held(g,'player'),'player',at(spots[3]),toHoop(spots[3],rim))
  assert.ok(g.challenge&&g.turn==='liis');assert.deepEqual(match.spotFor(g,{x:0,z:0}),{x:spots[3].x,z:spots[3].z})
  g=match.shoot(held(g,'liis'),'liis',at(spots[3]),1);assert.deepEqual(g.scores,{liis:1})
  for(let k=0;k<200&&!g.done;k++){
    const who=g.turn,q=who==='player'?spots[1]:match.spotFor(g,{x:0,z:0}),t=match.botThrow(q,who==='player',.3)
    g=match.shoot(held(g,who),who,t,t.pw)
  }
  assert.equal(g.done,'player');assert.equal(g.scores.liis,outAt)
  // The yard holds the court: the wait spot is off it, the talk spot by the table.
  assert.ok(dist(waitSpot,rim)>5&&dist(talkSpot,world(table.u,table.v))<5)
})

test('B1595: they record for five minutes of every seven and take a break in the yard; the hoops on a break are shared',()=>{
  assert.equal(period,420);assert.equal(recording,300)
  assert.deepEqual([phase(0).kind,phase(299).kind,phase(300).kind,phase(419).kind,phase(420).kind],['rec','rec','break','break','rec'])
  assert.equal(phase(1000).start,840);assert.equal(phase(1150).start,1140)
  const a=breakThrow(10),b=breakThrow(10)
  assert.deepEqual(a,b);assert.ok(['kriss','siim'].includes(a.who))
  assert.notEqual(breakThrow(0).who,breakThrow(every).who)
  assert.ok(Math.abs(breakThrow(every*3+flight/2).u-.5)<1e-9);assert.equal(breakThrow(every*3+flight+.1).u,null)
  const made=Array.from({length:200},(_,k)=>breakThrow(k*every).made).filter(Boolean).length
  assert.ok(made>70&&made<150)
  for(const id of Object.keys(onBreak))assert.ok(members.some(m=>m.id===id))
  // Their own spots, a metre or more apart; while a match is on, the watchers stand clear of every throwing spot.
  const at=Object.values(onBreak).map(q=>world(q.u,q.v))
  for(let i=0;i<at.length;i++)for(let j=i+1;j<at.length;j++)assert.ok(dist(at[i],at[j])>1)
  for(const q of Object.values(watch))for(const s of [...spots,waitSpot])assert.ok(dist(world(q.u,q.v),s)>2.5)
  assert.ok(doorStep.v<house.v0)
})

test('B1595: the made-up song: drums, bass, guitar and a tune, 32 bars and 4 quiet; louder by the window',()=>{
  const all=Array.from({length:bars*16},(_,n)=>beat(n)),voices=new Set(all.flat().map(e=>e.v))
  for(const v of ['kick','snare','hat','bass','pluck','voice','pad'])assert.ok(voices.has(v),v)
  assert.ok(all.slice(playBars*16).every(e=>!e.length))
  assert.ok(all.slice(0,64).flat().every(e=>e.v!=='voice')) // the intro has no tune
  assert.deepEqual(beat(bars*16+5),beat(5));assert.deepEqual(beat(-1),[])
  assert.ok(Math.abs(step-15/112)<1e-9)
  assert.equal(level(hearing),0);assert.equal(level(0),1);assert.ok(level(10)>level(30)&&level(30)>0)
  // The words: the made-up lines, and with a win the player's name in every other line.
  assert.equal(lyricAt(0),'');assert.equal(lyricAt(4*16*step+.01),lyrics[0])
  const named=Array.from({length:8},(_,i)=>lyricAt((4+i*4)*16*step+.01,'Mari'))
  assert.ok(named.includes(nameLine('Mari'))&&named.includes(lyrics[0]))
  assert.equal(lyricAt(playBars*16*step+.01,'Mari'),'')
  assert.ok(lyrics.every(l=>!spoken(l))) // sung, not spoken: no clip is asked for
})

test('B1595: a win pays once a city day and puts the name in the song; the state survives a reload',()=>{
  const s=fresh(),stats={money:10}
  assert.equal(won(s,stats,5,'Mari'),pay);assert.equal(stats.money,10+pay);assert.equal(s.song,'Mari');assert.ok(paid(s,5))
  assert.equal(won(s,stats,5,'Jüri'),0);assert.equal(stats.money,10+pay);assert.equal(s.song,'Jüri')
  assert.equal(won(s,stats,6,'Jüri'),pay)
  assert.deepEqual(revive(JSON.parse(JSON.stringify(s))),s);assert.deepEqual(revive(null),fresh());assert.deepEqual(revive({won:'x',song:5}),fresh())
})

test('B1595: the band, the vodka and their lines are made up, Estonian and voiced in their own voices',()=>{
  assert.equal(band,'Pudelipost');assert.equal(vodka,'Laineviin')
  assert.equal(members.length,4);assert.equal(members.find(m=>m.id==='liis').voice,'w')
  assert.ok(members.filter(m=>m.id!=='liis').every(m=>m.voice[0]==='m'))
  const lines=[...Object.values(banter).flat(),...Object.values(say).map(([,t])=>t)]
  assert.equal(voiced.length,lines.length)
  for(const t of lines)assert.ok(spoken(t),t)
  const rows=new Map(collect().map(r=>[r.id,r])),ids=new Set(JSON.parse(readFileSync(new URL('../public/voice/ids.json',import.meta.url),'utf8')))
  for(const {voice,text} of voiced){
    const r=rows.get(voiceId(text));assert.ok(r,text);assert.equal(r.voice,voice);assert.equal(r.file,'public/vosu-rules.js')
    assert.ok(ids.has(voiceId(text)),'run node tools/voice-lines.mjs: '+text)
  }
  // The dialog quotes a line as „…“ after the speaker's name, which voiceIds strips back to the listed line.
  const src=readFileSync(new URL('../public/vosu.js',import.meta.url),'utf8')
  assert.match(src,/name\+': „'\+text\+'“'/)
})
