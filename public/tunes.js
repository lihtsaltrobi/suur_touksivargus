// Live instruments for the street musicians (B885) and the rehearsal room (B884).
// All tunes are written for this game. The score helpers are pure; play() needs Web Audio.

// A score is bars of "note:beats" or "-:beats" for a rest; a chord joins notes with +.
// Drums are written kick, snare, hat and tom.
export const drums=['kick','snare','hat','tom']
const steps={c:0,d:2,e:4,f:5,g:7,a:9,b:11}
export const midi=name=>{const [,n,sharp,octave]=/^([a-g])(#?)(-?\d)$/.exec(name);return 12*(+octave+1)+steps[n]+(sharp?1:0)}
export function score(text){
  const notes=[];let at=0
  for(const word of text.replace(/\|/g,' ').trim().split(/\s+/)){
    const [names,beats]=word.split(':'),len=+beats||1
    if(names!=='-')for(const n of names.split('+'))notes.push({at,len,n:drums.includes(n)?n:midi(n)})
    at+=len
  }
  return {notes,beats:at}
}
// Joins parts of one tune: each part is [voice, level, score text].
export function tune(bpm,parts){
  const all=parts.map(([voice,level,text])=>({voice,level,...score(text)})),beats=Math.max(...all.map(p=>p.beats))
  const notes=all.flatMap(p=>p.notes.map(n=>({...n,voice:p.voice,level:p.level}))).sort((a,b)=>a.at-b.at)
  return {bpm,beats,notes,seconds:beats*60/bpm}
}
// Notes of a looping tune that begin in [from, to), in seconds from its start.
export function due(t,from,to){
  const out=[],beat=60/t.bpm
  for(let loop=Math.max(0,Math.floor(from/t.seconds));loop*t.seconds<to;loop++)for(const n of t.notes){
    const at=loop*t.seconds+n.at*beat
    if(at>=from&&at<to)out.push({...n,when:at,seconds:n.len*beat})
  }
  return out
}

// A slow-footed waltz in A minor for the accordion, sixteen bars.
export const waltz=tune(160,[
  ['accordion',.16,`e5:2 d5:1 | c5:1 b4:1 a4:1 | g#4:2 b4:1 | e4:3 | b4:2 c5:1 | d5:1 f5:1 e5:1 | c5:2 a4:1 | a4:3 |
    d5:2 e5:1 | f5:1 a5:1 f5:1 | e5:2 c5:1 | a4:2 c5:1 | b4:1 c5:1 d5:1 | g#4:1 e4:1 b4:1 | a4:3 | a4:2 -:1`],
  ['accordion',.07,`a2:1 a3+c4+e4:1 a3+c4+e4:1 | e2:1 a3+c4+e4:1 a3+c4+e4:1 | e2:1 g#3+b3+d4:1 g#3+b3+d4:1 | b2:1 g#3+b3+d4:1 g#3+b3+d4:1 |
    e2:1 g#3+b3+d4:1 g#3+b3+d4:1 | b2:1 g#3+b3+d4:1 g#3+b3+d4:1 | a2:1 a3+c4+e4:1 a3+c4+e4:1 | e2:1 a3+c4+e4:1 a3+c4+e4:1 |
    d2:1 a3+d4+f4:1 a3+d4+f4:1 | a2:1 a3+d4+f4:1 a3+d4+f4:1 | a2:1 a3+c4+e4:1 a3+c4+e4:1 | e2:1 a3+c4+e4:1 a3+c4+e4:1 |
    e2:1 g#3+b3+d4:1 g#3+b3+d4:1 | b2:1 g#3+b3+d4:1 g#3+b3+d4:1 | a2:1 a3+c4+e4:1 a3+c4+e4:1 | a2:1 a3+c4+e4:1 -:1`]
])
// A quick dance in D for the violin, eight bars.
export const dance=tune(108,[
  ['violin',.17,`d5:.5 f#5:.5 a5:.5 f#5:.5 e5:.5 d5:.5 b4:1 | a4:.5 b4:.5 d5:.5 e5:.5 f#5:1 e5:1 | g5:.5 f#5:.5 e5:.5 d5:.5 b4:.5 d5:.5 e5:1 | f#5:.5 e5:.5 d5:.5 b4:.5 a4:2 |
    d5:.5 e5:.5 f#5:.5 a5:.5 b5:1 a5:1 | g5:.5 b5:.5 a5:.5 f#5:.5 e5:1 f#5:1 | g5:.5 e5:.5 c#5:.5 e5:.5 a4:.5 c#5:.5 e5:1 | d5:1 a4:1 d5:2`]
])

let hiss
function noise(ctx){
  if(hiss?.ctx===ctx)return hiss.buffer
  const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=buffer.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  hiss={ctx,buffer};return buffer
}
// [oscillators as [type, ratio, cents, share], filter at the start and end as multiples of the pitch, attack, decay or 0 to hold]
const voices={
  accordion:{osc:[['sawtooth',1,-9,.5],['sawtooth',1,8,.5],['square',2,0,.14]],open:5,shut:4,attack:.035,decay:0},
  violin:{osc:[['sawtooth',1,0,.8],['triangle',1,3,.5]],open:5,shut:6,attack:.07,decay:0,vibrato:16},
  // A choir singing "aa": a soft wide sound with a slow start.
  choir:{osc:[['sawtooth',1,-14,.34],['sawtooth',1,0,.34],['sawtooth',1,13,.34],['sine',1,0,.6]],open:2.6,shut:3.4,attack:.09,decay:0,vibrato:9},
  guitar:{osc:[['sawtooth',1,-4,.55],['triangle',1,4,.8],['triangle',2,0,.2]],open:9,shut:1.6,attack:.004,decay:1.5},
  bass:{osc:[['triangle',1,0,1],['sawtooth',1,0,.25]],open:5,shut:1.5,attack:.006,decay:.9},
  keys:{osc:[['triangle',1,0,.8],['sine',2,0,.4],['sine',3,2,.14]],open:8,shut:3,attack:.005,decay:1.7},
}
// Plays one note into the node out, when seconds from now. Drums take 'kick', 'snare', 'hat' or 'tom'.
export function play({ctx},out,voice,n,when,length,level){
  const t=ctx.currentTime+Math.max(0,when),gain=ctx.createGain();gain.connect(out)
  if(voice==='drums'){
    const tone=n==='kick'||n==='tom',long={kick:.28,tom:.3,snare:.2,hat:.06}[n]
    gain.gain.setValueAtTime(level,t);gain.gain.exponentialRampToValueAtTime(.001,t+long)
    if(tone||n==='snare'){
      const o=ctx.createOscillator(),body=ctx.createGain(),f={kick:130,tom:190,snare:210}[n]
      o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime({kick:44,tom:90,snare:150}[n],t+long*.6)
      body.gain.value=n==='snare'?.5:1;o.connect(body).connect(gain);o.start(t);o.stop(t+long)
    }
    if(!tone){
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();s.buffer=noise(ctx)
      f.type=n==='hat'?'highpass':'bandpass';f.frequency.value=n==='hat'?7500:2300;f.Q.value=.6
      s.connect(f).connect(gain);s.start(t,Math.random()*.5);s.stop(t+long)
    }
    return
  }
  const v=voices[voice],f=440*2**((n-69)/12),filter=ctx.createBiquadFilter(),end=t+(v.decay?Math.max(length,.25)+.12:length*1.02+.05)
  filter.type='lowpass';filter.connect(gain)
  filter.frequency.setValueAtTime(Math.min(12000,f*v.open),t);filter.frequency.exponentialRampToValueAtTime(Math.min(12000,f*v.shut),t+Math.max(.1,Math.min(length,.6)))
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level,t+v.attack)
  if(v.decay)gain.gain.setTargetAtTime(level*.0005,t+v.attack,v.decay/4);else gain.gain.setValueAtTime(level*.85,Math.max(t+v.attack,t+length*.86))
  gain.gain.linearRampToValueAtTime(0,end)
  let wave
  if(v.vibrato){const o=ctx.createOscillator();wave=ctx.createGain();o.frequency.value=5.6;wave.gain.setValueAtTime(0,t);wave.gain.linearRampToValueAtTime(v.vibrato,t+.3);o.connect(wave);o.start(t);o.stop(end)}
  for(const [type,ratio,cents,share] of v.osc){
    const o=ctx.createOscillator(),g=ctx.createGain()
    o.type=type;o.frequency.value=f*ratio;o.detune.value=cents;g.gain.value=share;wave?.connect(o.detune)
    o.connect(g).connect(filter);o.start(t);o.stop(end)
  }
}
