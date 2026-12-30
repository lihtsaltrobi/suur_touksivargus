import test from 'node:test'
import assert from 'node:assert/strict'
import {styles,labels,nextStyle,known,freq,stepSeconds,stepAt,hits,drive,events,bpm,status,choose,cycle} from '../public/music.js'

test('N cycles off, chill house, hard rock, classical, by the situation and back to off',()=>{
  assert.deepEqual(styles,['off','house','rock','classical','auto'])
  let s='off'
  const seen=[]
  for(let i=0;i<5;i++){s=nextStyle(s);seen.push(labels[s])}
  assert.deepEqual(seen,['Chill house','Hard rock','Klassika','Olukorra järgi','Väljas'])
  assert.equal(nextStyle('nonsense'),'off')
  assert.equal(known('rock'),'rock')
  assert.equal(known(null),'off')
  choose('off');cycle();assert.equal(status().style,'house');choose('off');assert.equal(status().style,'off')
})

test('note frequencies follow equal temperament from A4 at 440 Hz',()=>{
  assert.equal(freq(69),440)
  assert.equal(freq(57),220)
  assert.ok(Math.abs(freq(60)-261.626)<.001)
  assert.ok(Math.abs(freq(64)/freq(57)-2**(7/12))<1e-12)
})

test('steps are sixteenth notes at each tempo and patterns wrap',()=>{
  assert.equal(stepSeconds('house'),.125)
  assert.ok(Math.abs(stepSeconds('rock')-15/140)<1e-12)
  assert.equal(stepSeconds('off'),0)
  assert.ok(bpm.classical<bpm.house&&bpm.house<bpm.rock)
  assert.equal(stepAt('x..y',5),'.')
  assert.equal(stepAt('x..y',-1),'y')
  assert.ok(hits('x...',8)&&!hits('x...',9))
})

test('the distortion curve is odd, rising and bounded',()=>{
  const c=drive(30,101)
  assert.equal(c[50],0)
  for(let i=1;i<c.length;i++)assert.ok(c[i]>c[i-1])
  for(let i=0;i<c.length;i++)assert.ok(Math.abs(c[i]+c[c.length-1-i])<1e-6&&Math.abs(c[i])<=1)
})

const bars=(style,from,to)=>{const out=[];for(let b=from;b<to;b++)for(let s=0;s<16;s++)out.push(...events(style,b,s).map(e=>({...e,b,s})));return out}

test('house keeps four on the floor with offbeat hats, pads and bass',()=>{
  for(let s=0;s<16;s++){
    const v=events('house',0,s).map(e=>e.v)
    assert.equal(v.includes('kick'),s%4===0)
    if(s%4===2)assert.ok(v.includes('hat')&&v.includes('bass'))
  }
  assert.equal(events('house',0,0).find(e=>e.v==='pad').n.length,4)
})

test('rock plays power chords of root, fifth and octave over kick, snare and hats',()=>{
  const all=bars('rock',0,8),guitar=all.filter(e=>e.v==='guitar')
  assert.ok(guitar.length>30)
  for(const g of guitar)assert.deepEqual(g.n.map(m=>m-g.n[0]),[0,7,12])
  assert.ok(all.some(e=>e.v==='snare'&&e.s===4)&&all.some(e=>e.v==='kick'&&e.s===0))
})

test('every style varies between passes and stays in a sensible range',()=>{
  for(const style of ['house','rock','classical']){
    const key=list=>JSON.stringify(list.map(({b,...e})=>e))
    const len=style==='classical'?8:4
    assert.notEqual(key(bars(style,0,len)),key(bars(style,len,len*2)),style)
    for(const e of bars(style,0,24)){
      for(const m of [].concat(e.n??[]))assert.ok(m>=24&&m<=96,`${style} ${m}`)
      assert.ok(e.g>0&&e.g<=1)
    }
  }
  assert.deepEqual(events('off',0,0),[])
})
