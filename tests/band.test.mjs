import test from 'node:test'
import assert from 'node:assert/strict'
import {parts,song,chart,begin,press,pass,percent,together,bandName,names,choices,gap,window_} from '../public/plugins/band/rules.js'

test('every part plays the whole song and ends with it',()=>{
  assert.equal(song.beats,37*4);assert.ok(song.seconds>60&&song.seconds<90,song.seconds)
  for(const p of parts)assert.ok(song.notes.some(n=>n.voice===p.voice&&n.at===36*4),p.id)
  for(const p of parts)assert.equal(p.free.length,p.id==='drums'?4:8)
})
test('a chart holds every note of its part once, in four lanes and never too close',()=>{
  for(const p of parts){
    const c=chart(p.id);assert.equal(c.reduce((s,x)=>s+x.notes.length,0),song.notes.filter(n=>n.voice===p.voice).length)
    c.forEach((x,i)=>{assert.ok(Number.isInteger(x.lane)&&x.lane>=0&&x.lane<4,p.id+' '+x.lane);if(i)assert.ok(x.at-c[i-1].at>=gap-1e-6)})
    assert.ok(new Set(c.map(x=>x.lane)).size>=3,p.id+' uses '+new Set(c.map(x=>x.lane)).size)
    assert.ok(c.length/song.seconds<3.2,p.id+' '+(c.length/song.seconds))
  }
})
test('playing on time scores everything, a late hand less and silence nothing',()=>{
  for(const p of parts){
    const on=begin(p.id),late=begin(p.id),idle=begin(p.id)
    for(const c of on.chart){assert.equal(press(on,c.lane,c.at).mark,'perfect');pass(on,c.at)}
    for(const c of late.chart){pass(late,c.at+.1);assert.equal(press(late,c.lane,c.at+.1)?.mark,'good')}
    pass(on,999);pass(late,999)
    assert.equal(percent(on),100);assert.equal(on.best,on.chart.length);assert.equal(percent(late),70)
    assert.equal(pass(idle,999),idle.chart.length);assert.equal(percent(idle),0)
  }
})
test('a press counts once, only in its own lane and only near its time',()=>{
  const r=begin('bass'),c=r.chart[0]
  assert.equal(press(r,(c.lane+1)%4,c.at),null);assert.equal(press(r,c.lane,c.at-window_-.05),null)
  assert.ok(press(r,c.lane,c.at));assert.equal(r.streak,1);assert.equal(press(r,c.lane,c.at+.01),null);assert.equal(r.streak,0)
})
test('hammering every key does not win',()=>{
  const r=begin('drums')
  for(let t=0;t<song.seconds;t+=.12){pass(r,t);for(let l=0;l<4;l++)press(r,l,t)}
  assert.ok(percent(r)<20,percent(r))
})
test('joining in the middle counts only what is left',()=>{
  const r=begin('keys',30);assert.ok(r.chart[0].at>=30)
  for(const c of r.chart){press(r,c.lane,c.at);pass(r,c.at)}
  assert.equal(percent(r),100);assert.equal(together([100,50]),75);assert.equal(together([]),0)
})
test('band names are distinct and the choices never repeat the present one',()=>{
  assert.equal(new Set(Array.from({length:names},(_,i)=>bandName(i))).size,names);assert.equal(bandName(undefined),'Nimetu bänd');assert.equal(bandName(1e9),'Nimetu bänd')
  for(let i=0;i<50;i++){const c=choices(3);assert.equal(new Set(c).size,5);assert.ok(!c.includes(3))}
})
