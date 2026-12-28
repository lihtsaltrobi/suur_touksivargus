// B1999: the film's music, written for it and made here out of oscillators and noise: a felt piano, slow strings, a pluck, a
// bass and a whistle. The theme is Joosep's whistling: one of its notes is always a quarter of a tone flat (screenplay, chapter 7).
// A chapter names a piece, where it begins and where it ends (ptk/<nr>.js, music).
import {freq} from '/music.js'

const {max,min,PI}=Math
// k: {ctx, out, room, hiss, gain, filter, job(t,f)}: from sound.js; job runs f shortly before t.
export function band(k,out){
  const {ctx,gain,filter,job,hiss}=k
  const piano=(n,t,long=2.4,v=.2)=>job(t,()=>{const f=freq(n),e=gain(out,0),low=filter(e,'lowpass',min(5200,f*5+400));e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+.006);e.gain.setTargetAtTime(0,t+.01,long/3.2)
    for(const [m,g,d] of [[1,.8,0],[2.001,.28,3],[3.004,.1,-4],[4.01,.05,2]]){const o=ctx.createOscillator();o.frequency.value=f*m;o.detune.value=d;o.connect(gain(low,g));o.start(t);o.stop(t+long+.6)}
    const h=gain(filter(out,'lowpass',900),0);h.gain.setValueAtTime(v*.16,t);h.gain.exponentialRampToValueAtTime(.0001,t+.06);hiss(h,t,.07)}) // the felt on the string
  const strings=(n,t,long,v=.05,soft=1.2,open=1100)=>job(t,()=>{const e=gain(filter(out,'lowpass',open,.4),0),f=freq(n);soft=min(soft,long*.45);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+soft);e.gain.setValueAtTime(v,t+long-soft*.8);e.gain.linearRampToValueAtTime(0,t+long)
    for(const d of [-11,-3,5,12]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=d;o.connect(gain(e,.3));const l=ctx.createOscillator();l.frequency.value=4.7+d*.03;l.connect(gain(o.detune,5));l.start(t);l.stop(t+long+.1);o.start(t);o.stop(t+long+.1)}})
  const pluck=(n,t,long=.35,v=.12,open=6)=>job(t,()=>{const f=freq(n),e=gain(out,0),low=filter(e,'lowpass',f*open,3);low.frequency.setValueAtTime(min(9000,f*open),t);low.frequency.exponentialRampToValueAtTime(f*1.4,t+long);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+.004);e.gain.exponentialRampToValueAtTime(.0008,t+long)
    for(const d of [-5,6]){const o=ctx.createOscillator();o.type='triangle';o.frequency.value=f;o.detune.value=d;o.connect(low);o.start(t);o.stop(t+long+.05)}const s=ctx.createOscillator();s.type='sawtooth';s.frequency.value=f;s.connect(gain(low,.35));s.start(t);s.stop(t+long+.05)})
  const bass=(n,t,long=.4,v=.3)=>job(t,()=>{const f=freq(n),e=gain(out,0);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+.012);e.gain.setTargetAtTime(0,t+long*.7,long*.22)
    for(const [w,m,g] of [['sine',1,.9],['triangle',1,.5],['sine',2,.16]]){const o=ctx.createOscillator();o.type=w;o.frequency.value=f*m;o.connect(gain(e,g));o.start(t);o.stop(t+long*2)}})
  // A man's whistle, cents: how far off its note is.
  const whistle=(n,t,long,v=.05,cents=0)=>job(t,()=>{const f=freq(n)*2**(cents/1200),e=gain(out,0),o=ctx.createOscillator(),l=ctx.createOscillator(),a=gain(filter(out,'bandpass',f,9),0)
    o.frequency.setValueAtTime(f*.965,t);o.frequency.linearRampToValueAtTime(f,t+.09);l.frequency.value=5.3;l.connect(gain(o.frequency,f*.0055));e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+.07);e.gain.setValueAtTime(v,t+long-.12);e.gain.linearRampToValueAtTime(0,t+long)
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v*1.6,t+.05);a.gain.linearRampToValueAtTime(0,t+long);o.connect(e);hiss(a,t,long);for(const q of [o,l]){q.start(t);q.stop(t+long+.05)}})
  const thump=(t,v=.5)=>job(t,()=>{const o=ctx.createOscillator(),e=gain(out,0);o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(41,t+.1);e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(e);o.start(t);o.stop(t+.32)})
  const brush=(t,v=.05,long=.07,f=6000)=>job(t,()=>{const e=gain(filter(out,'highpass',f),0);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+.008);e.gain.exponentialRampToValueAtTime(.0005,t+long);hiss(e,t,long+.02)})
  const drone=(n,t,long,v=.1,soft=2)=>job(t,()=>{const e=gain(filter(out,'lowpass',320,.5),0);soft=min(soft,long/2);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+soft);e.gain.setValueAtTime(v,t+long-soft*.6);e.gain.linearRampToValueAtTime(0,t+long)
    for(const [m,d,g] of [[1,0,.7],[1,7,.5],[2,-4,.25],[1.5,3,.12]]){const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=freq(n)*m;o.detune.value=d;o.connect(gain(e,g));o.start(t);o.stop(t+long+.1)}})
  return {piano,strings,pluck,bass,whistle,thump,brush,drone}
}
// Joosep's tune in D minor: [note, beats, cents]; the sixth note is the flat one.
export const joosep=[[69,1],[74,1.5],[76,.5],[77,2],[76,1],[72,1,-46],[74,3],[-1,1],[69,1],[74,1.5],[76,.5],[79,2],[77,1],[76,1],[74,4]]
const sing=(play,t,beat,end,up=0)=>{for(const [n,len,off=0] of joosep){if(n>0&&t<end-.2)play(n+up,t,min(len*beat*.95,end-t),off);t+=len*beat}return t}

export const pieces={
  // The bay: a drone, the whistle far off, and it stops as the wind does.
  jaa(b,t0,t1){b.drone(26,t0,t1-t0,.13,3);b.drone(33,t0+4,t1-t0-4,.06,4);sing((n,t,l,c)=>b.whistle(n,t,l,.02,c),t0+3.2,.95,t1)},
  // The title: one low bell of a chord and the tune's first four notes.
  pealkiri(b,t0,t1){for(const n of [38,50,57,62,65])b.piano(n,t0+.02,5,.2);b.drone(26,t0,t1-t0,.16,.05);b.strings(62,t0+.3,t1-t0-.3,.03,1.6);b.strings(65,t0+.3,t1-t0-.3,.028,1.8);[[69,.9],[74,1.7],[76,2.9],[77,3.3]].forEach(([n,t])=>t0+t<t1-.5&&b.piano(n,t0+t,3,.13))},
  // Rasmus at work: a sneaking bass, plucks that never quite agree, a brush.
  tanav(b,t0,t1){const q=60/92,line=[38,0,45,44,41,0,40,37];for(let i=0,t=t0;t<t1-.3;i++,t+=q/2){const s=i%32,bar=(i>>3)%4,n=line[i%8];if(n)b.bass(n+(bar===2?5:bar===3?-1:0),t,.26,.17);if(i%4===2)b.brush(t,.035,.09);if(i%8===7)b.brush(t+q/4,.02,.05)
    if([3,6,11,19,22,23,30].includes(s))b.pluck([74,77,69,75,74,72,68][[3,6,11,19,22,23,30].indexOf(s)]-(bar===3?1:0),t,.3,.045,4)}},
  // The ride: sixteenths, a beat that comes in after two bars, the tune in the strings above.
  soit(b,t0,t1){const q=60/116,chords=[[50,57,62,65],[46,53,58,62],[41,53,57,60],[48,55,60,64]];for(let i=0,t=t0;t<t1-.05;i++,t+=q/4){const bar=(i>>4)%4,c=chords[bar],up=[0,2,1,3,2,1,3,2][i%8],late=t1-t<2?.5:1;b.pluck(c[up]+12,t,.22,.05*late,5);if(i%2===0)b.bass(c[0]-12,t,.17,(i%4?.13:.2)*late)
      if(t-t0>4*q*2){if(i%8===0)b.thump(t,.36*late);if(i%8===4){b.brush(t,.11*late,.14,2200)}if(i%2)b.brush(t,.03*late,.04,8000)}
      if(i%16===0)for(const n of c.slice(1))b.strings(n,t,q*4+.3,.018*late,.5,1500)}
    sing((n,t,l,c)=>b.strings(n+(c?-.3:0),t,l+.25,.05,.12,2600),t0+q*8,q,t1);sing((n,t,l,c)=>b.whistle(n+12,t,l,.011,c),t0+q*8,q,t1)},
  // Mother: the same tune on the piano, slow, over two held notes.
  ema(b,t0,t1){const q=.98;sing((n,t,l,c)=>b.piano(n-(c?.4:0),t,l*1.5+1.2,.12),t0,q,t1);for(let t=t0,i=0;t<t1-1;t+=q*4,i++){const c=[[46,53],[41,48],[43,50],[45,52]][i%4];for(const n of c)b.piano(n,t,4.5,.09);b.strings([62,60,58,57][i%4],t,min(q*4.4,t1-t),.017,1.4)}},
  // Under a call that ought to be nothing: a heartbeat and one thin note.
  kone(b,t0,t1){for(let t=t0;t<t1-.4;t+=1.3){b.bass(26,t,.3,.2);b.bass(26,t+.26,.24,.12)}b.strings(81,t0,t1-t0,.007,3,3000);b.drone(26,t0,t1-t0,.05,3)},
  // What is under the lid: the pulse again, two notes a semitone apart, wider and wider.
  kaart(b,t0,t1){const long=t1-t0;for(let t=t0,i=0;t<t1-.3;t+=.65,i++)b.bass(i%2?26:27-(i%4?1:0),t,.3,.1+.12*(t-t0)/long);b.strings(74,t0+1,long-1,.012,3,2400);b.strings(75,t0+long*.45,long*.55,.014,3,2400);b.strings(50,t0+long*.3,long*.7,.04,4,900);b.drone(26,t0,long,.12,long*.7);[[69,2],[74,3.2],[76,5],[77,5.6]].forEach(([n,t])=>t<long-1&&b.piano(n,t0+t,3,.07))},
  // The night tram: a slow waltz in D minor on the piano, a bass on one, the tune's first notes in the strings now and then.
  reisija(b,t0,t1){const q=.62,ch=[[38,57,62,65],[34,58,62,65],[43,58,62,67],[33,57,61,64]];for(let t=t0,i=0;t<t1-.4;t+=q,i++){const c=ch[Math.floor(i/6)%4],s=i%3;if(s===0)b.bass(c[0],t,.9,.13);else{b.piano(c[s===1?1:2],t,1.1,.05);b.piano(c[3],t+.012,1.1,.05)}
      if(i%12===6)[[69,0],[74,1],[76,2.5],[77,3]].forEach(([n,d])=>t+d*q<t1-.5&&b.piano(n,t+d*q,2.2,.085));if(i%12===0)b.strings(c[2],t,min(q*12.4,t1-t),.013,2,1400)}},
  // What the card remembers: a pulse that never slows, clusters closing in; it is cut off when the dots meet.
  malestus(b,t0,t1){const long=t1-t0;for(let t=t0,i=0;t<t1-.05;t+=.3,i++){const k=(t-t0)/long;b.pluck([62,65,62,69][i%4],t,.24,.03+.05*k,3+3*k);if(i%4===0)b.bass(26,t,.3,.12+.14*k)}b.drone(26,t0,long,.12,long*.6);b.strings(69,t0,long,.012,long*.7,2200);b.strings(70,t0+long*.35,long*.65,.02,long*.4,2600);b.strings(63,t0+long*.6,long*.4,.026,long*.25,2200);b.piano(81,t0+long*.2,3,.05)},
  // To be believed: two held chords and the tune, very quiet, that for once goes to its end.
  usk(b,t0,t1){const q=.86,c=[[50,57,65],[46,53,62],[41,60,65],[48,55,64]];for(let t=t0,i=0;t<t1-1;t+=q*4,i++)for(const n of c[i%4])b.strings(n,t,min(q*4.5,t1-t),.017,1.6,1300);sing((n,t,l,c)=>b.piano(n-(c?.4:0),t,l*1.6+1.4,.085),t0+q*2,q,t1)},
}
