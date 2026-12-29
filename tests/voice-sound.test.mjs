// B2205: a voice through the game server: the frames and packets (public/voice-codec.js), the two ends in the browser's sound
// thread (public/voice-worklet.js, run here with stand-ins), the words and choices of the microphone's settings.
import test from 'node:test'
import assert from 'node:assert/strict'
import {RATE,FRAME,DATA,HEAD,LAST,coder,encode,decode,slower,loudness,pack,unpack,passed,heard} from '../public/voice-codec.js'
import {short,words,itemsFrom} from '../public/voice-settings.js'

const tone=(hz,rate,n,loud=.3,from=0)=>Float32Array.from({length:n},(_,i)=>loud*Math.sin(2*Math.PI*hz*(i+from)/rate))
const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)
// Speech has many tones that come and go.
const speech=(n,from=0)=>Float32Array.from({length:n},(_,i)=>{const t=(i+from)/RATE;return .25*(.6+.4*Math.sin(2*Math.PI*4*t))*(Math.sin(2*Math.PI*160*t)+.6*Math.sin(2*Math.PI*640*t+1)+.35*Math.sin(2*Math.PI*1900*t)+.15*Math.sin(2*Math.PI*3300*t))/1.5})
const noise=(a,b)=>10*Math.log10(a.reduce((s,v)=>s+v*v,0)/a.reduce((s,v,i)=>s+(v-b[i])**2,0))

test('a frame is a quarter of the samples\' size, is near to what went in, and stands on its own',()=>{
  const c=coder(),out=[],frames=[]
  for(let k=0;k<20;k++){
    const pcm=speech(FRAME,k*FRAME),b=new Uint8Array(DATA),back=new Float32Array(FRAME)
    encode(c,pcm,b);decode(b,0,back);frames.push(b);out.push(noise(pcm,back))
  }
  assert.equal(DATA,324)
  assert.ok(Math.min(...out.slice(1))>18,'dB over the noise: '+out.map(x=>x.toFixed(0)))
  // The frame after a lost one is the same as if nothing had been lost.
  const a=new Float32Array(FRAME),b=new Float32Array(FRAME)
  decode(frames[7],0,a);decode(frames[3],0,b);decode(frames[7],0,b);assert.deepEqual(a,b)
})
test('the coder takes the loudest sound, silence and what is no number',()=>{
  const b=new Uint8Array(DATA),back=new Float32Array(FRAME)
  for(const v of [1,-1,5,-5,0,NaN]){const c=coder();for(let i=0;i<3;i++){b.fill(0);encode(c,new Float32Array(FRAME).fill(v),b)}decode(b,0,back);assert.ok(back.every(x=>x>=-1&&x<=1));assert.ok(Math.abs(back[FRAME-1]-Math.max(-1,Math.min(1,v||0)))<.02,String(v))}
  decode(new Uint8Array(DATA).fill(255),0,back);assert.ok(back.every(Number.isFinite),'any bytes decode to something')
})
test('the microphone\'s rate becomes 16 000 with the voice kept and what is over 8 kHz gone',()=>{
  for(const rate of [48000,44100,16000,96000,8000]){
    const through=hz=>{const d=slower(rate),got=[];const x=tone(hz,rate,rate);for(let i=0;i<x.length;i+=1024)d.push(x.subarray(i,i+1024),f=>got.push(...f));return got}
    const got=through(1000)
    assert.ok(Math.abs(got.length-RATE)<=FRAME,rate+' gives '+got.length)
    assert.ok(Math.abs(rms(got.slice(1000))/(.3/Math.SQRT2)-1)<.02,rate+' keeps the loudness')
    if(rate>20000)assert.ok(rms(through(11000).slice(1000))<.01*.3,rate+' keeps no whistle of 11 kHz')
  }
})
test('loudness: silence nothing, a whisper little, speech in the upper half',()=>{
  assert.equal(loudness(new Float32Array(FRAME)),0)
  assert.ok(loudness(tone(200,RATE,FRAME,.003))<.2);assert.ok(loudness(tone(200,RATE,FRAME,.1))>.5);assert.ok(loudness(tone(200,RATE,FRAME,1))>.95)
})
test('packets: named listeners there, the talker\'s id back, and nothing malformed',()=>{
  const frame=new Uint8Array(DATA).map((_,i)=>i===3?0:i%80),b=pack([7,4e9],0,300,frame),m=unpack(b)
  assert.equal(b.length,HEAD+8+DATA);assert.deepEqual([m.flags,m.number,m.ids],[0,300&255,[7,4e9]]);assert.deepEqual([...m.frame],[...frame])
  const p=passed(12,m);assert.equal(p.length,HEAD+DATA);assert.deepEqual(heard(p),{from:12,last:false,number:44});assert.deepEqual([...p.subarray(HEAD)],[...frame])
  const end=unpack(pack([7],LAST,1));assert.equal(end.frame,null);assert.equal(heard(passed(12,end)).last,true)
  assert.equal(unpack(pack([1,2,3,4,5,6,7,8,9],0,0,frame)).ids.length,8,'eight listeners at most')
  const bad=(name,change)=>{const x=pack([7],0,0,frame),y=change(x)||x;assert.equal(unpack(y),null,name)}
  bad('text',()=>'hello');bad('empty',()=>new Uint8Array(0));bad('short',x=>x.subarray(0,x.length-1));bad('long',x=>{const y=new Uint8Array(x.length+1);y.set(x);return y})
  bad('huge',()=>new Uint8Array(16384).fill(1));bad('another format',x=>{x[0]=2});bad('unknown flag',x=>{x[1]=2});bad('nobody named',x=>{x[2]=0});bad('more named than there are',x=>{x[2]=2})
  bad('nobody has id 0',x=>{x[HEAD]=0});bad('the same one twice',()=>pack([7,7],0,0,frame));bad('a step there is not',x=>{x[HEAD+6]=89});bad('a frame at the end',x=>{x[1]=LAST})
  for(const x of [new Uint8Array(3),new Uint8Array(HEAD),passed(1,m).subarray(0,20)])assert.equal(heard(x),null)
})

// The browser's side of a processor, as far as these two use it.
const made={}
globalThis.AudioWorkletProcessor=class{constructor(){this.port={sent:[],onmessage:null,postMessage(m){this.sent.push(m)}}}}
globalThis.registerProcessor=(name,c)=>{made[name]=c}
globalThis.sampleRate=48000
await import('../public/voice-worklet.js')
const run=(o,seconds)=>{const all=[];for(let i=0;i<seconds*sampleRate/128;i++){const x=new Float32Array(128);assert.equal(o.process([],[[x]]),true);all.push(...x)}return all}
const give=(o,data)=>o.port.onmessage({data})

test('a voice plays once 100 ms are there, at the right pitch and loudness, and ends with the key',()=>{
  for(const rate of [48000,44100]){
    globalThis.sampleRate=rate
    const o=new made['voice-out']()
    give(o,tone(500,RATE,FRAME));give(o,tone(500,RATE,FRAME,.3,FRAME))
    assert.equal(rms(run(o,.05)),0,'80 ms are not enough')
    let got=[]
    for(let k=2;k<27;k++){give(o,tone(500,RATE,FRAME,.3,k*FRAME));got.push(...run(o,.04))}
    const mid=got.slice(rate*.2,rate*.8);let ups=0;for(let i=1;i<mid.length;i++)if(mid[i-1]<0&&mid[i]>=0)ups++
    assert.ok(Math.abs(ups/(mid.length/rate)-500)<8,'pitch '+ups/(mid.length/rate));assert.ok(Math.abs(rms(mid)/(.3/Math.SQRT2)-1)<.03)
    assert.equal(o.dry,0)
    give(o,'last');run(o,.3);assert.ok(rms(run(o,.1))<1e-4,'silent after the end');assert.equal(o.dry,0,'which is no gap in the line')
  }
  globalThis.sampleRate=48000
})
test('a short word is played though it is less than the wait; an uneven line makes the wait longer; a jam is not carried along',()=>{
  const o=new made['voice-out']();give(o,tone(500,RATE,FRAME));give(o,'last');assert.ok(rms(run(o,.03))>.1)
  const u=new made['voice-out']();for(let i=0;i<3;i++)give(u,tone(500,RATE,FRAME));run(u,.3);assert.equal(u.dry,1);assert.equal(u.wait,1600+640)
  for(let i=0;i<20;i++){for(let k=0;k<14;k++)give(u,tone(500,RATE,FRAME));run(u,1)}
  assert.ok(u.wait<=4800);assert.ok(u.left>0);assert.ok(u.put-u.got<=u.wait+3200)
  const j=new made['voice-out']();for(let i=0;i<40;i++)give(j,tone(500,RATE,FRAME));assert.ok(j.put-j.got<=1600+3200,'at most .3 s behind')
  give(j,null);assert.equal(j.process([],[[new Float32Array(128)]]),false,'and goes away')
})
test('the microphone\'s end hands on all it gets, in pieces, until told to stop',()=>{
  const i=new made['voice-in']()
  for(let k=0;k<100;k++)i.process([[new Float32Array(128).fill(k)]])
  const n=i.port.sent.reduce((s,x)=>s+x.length,0);assert.ok(n>=12800-1024&&n<=12800);assert.equal(i.port.sent[0][0],0);assert.ok(i.port.sent[0].length>=896)
  assert.equal(i.process([[]]),true,'nothing plugged in for a moment');i.port.onmessage({});assert.equal(i.process([[]]),false)
})
test('the settings: names that fit, the one that is gone, a word for each loudness',()=>{
  assert.equal(short('Headset Microphone (046d:0a87)'),'Headset Microphone');assert.equal(short('Sisseehitatudmikrofonimassiiv'),'Sisseehita…');assert.ok(short('a b c d e f g h i j k l m n o p q r s t u v').length<=24)
  assert.deepEqual(itemsFrom([],''),[['','Vaikimisi']])
  assert.deepEqual(itemsFrom([['a','Üks'],['b','']],'c'),[['','Vaikimisi'],['a','Üks'],['b','Mikrofon 2'],['c','Pole ühendatud']])
  assert.deepEqual([0,.2,.6,1].map(words),['Vait','Vaikne','Hea','Liiga vali'])
})
