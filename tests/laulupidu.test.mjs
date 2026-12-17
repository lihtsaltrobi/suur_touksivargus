import test from 'node:test'
import assert from 'node:assert/strict'
import {song,parts,begin,lyric,letter,firstNote,every,lead,nextFestival,current,mayRehearse,pay,rank,toNext,calls,callText} from '../public/plugins/laulupidu/rules.js'
import {press,pass,percent} from '../public/rhythm.js'

test('all voices, the dance and the accordion last equally long and end together',()=>{
  assert.equal(song.beats,34*4);assert.ok(song.seconds>75&&song.seconds<90)
  for(const id of ['sopran','alt','tenor','bass','accordion','steps'])assert.ok(Math.max(...song.notes.filter(n=>n.voice===id).map(n=>n.at+n.len))>=34*4-1e-6,id)
})
test('the voices sound together without clashing on the strong beats',()=>{
  for(let bar=2;bar<34;bar++){
    const now=song.notes.filter(n=>['sopran','alt','tenor','bass'].includes(n.voice)&&n.at<=bar*4+1e-6&&n.at+n.len>bar*4+1e-6).map(n=>n.n).sort((a,b)=>a-b)
    assert.equal(now.length,4,'bar '+bar)
    for(let i=1;i<4;i++)assert.ok(now[i]-now[i-1]!==1,'bar '+bar+' '+now)
  }
})
test('each part can be played through perfectly and is not too dense',()=>{
  for(const p of parts){
    const r=begin(p.id);assert.ok(r.chart.length>50&&r.chart.length/song.seconds<2.6,p.id+' '+r.chart.length)
    for(const c of r.chart){assert.ok(c.lane>=0&&c.lane<4);press(r,c.lane,c.at);pass(r,c.at)}
    assert.equal(percent(r),100)
  }
  assert.equal(letter(firstNote('sopran')),'G');assert.equal(letter(59),'H');assert.equal(letter(58),'B')
})
test('the words follow the music and stop with it',()=>{
  const bar=4*60/song.bpm
  assert.equal(lyric(0),'');assert.match(lyric(2*bar+.1),/^Tuul/);assert.match(lyric(10*bar+.1),/^Laula/);assert.match(lyric(18*bar+.1),/^Tuul/);assert.equal(lyric(34*bar+.1),'')
})
test('a festival starts on every full and half hour for everyone',()=>{
  const t=1797465600;assert.equal(t%every,0)
  assert.equal(nextFestival(t-10),t);assert.equal(nextFestival(t),t+every)
  assert.deepEqual(current(t-lead),{start:t,festival:true});assert.deepEqual(current(t+20),{start:t,festival:true});assert.equal(current(t+song.seconds+3),null);assert.equal(current(t-60),null)
})
test('rehearsals fill the time between but never run into a festival',()=>{
  const t=1797465600+600
  assert.ok(mayRehearse(t));assert.equal(mayRehearse(nextFestival(t)-60),false);assert.equal(mayRehearse(nextFestival(t)+5),false)
  assert.deepEqual(current(t+5,t+lead),{start:t+lead,festival:false});assert.equal(current(t+300,t),null)
  assert.equal(current(nextFestival(t)+1,nextFestival(t)-5).festival,true)
})
test('taking part pays a little, more for singing well, and ranks grow',()=>{
  assert.equal(pay(0),0);assert.equal(pay(50),20);assert.equal(pay(100),30)
  assert.equal(rank(0),'Pealtvaataja');assert.equal(rank(1),'Uus laulja');assert.equal(rank(20),'Laulupeo legend');assert.equal(toNext(1),2);assert.equal(toNext(12),0)
  assert.match(callText(calls[0]),/3 min/);assert.match(callText(calls[1]),/30 s/)
})
