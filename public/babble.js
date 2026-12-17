// B1470: a talking voice without words. A buzz at the voice's pitch goes through two band-pass filters at the
// vowel's first two formants, and a hiss through a third filter makes the s, sh, ch and the bursts of stops.
// Syllables (tourists-rules.js phrase) are booked ahead on the audio clock, a phrase at a time.
// Close by the language is known by its rhythm, tune and sounds; the words cannot be made out.

// The hiss of each opening sound (Hz); p is a short burst after a moment of silence.
export const hissAt={s:6200,sh:2900,ch:1800,p:2100}
// Lead-in formants of a nasal and of the American r, glided into the vowel.
export const leadIn={n:[260,1050],r:[420,1150]}

export function voice(ctx,out,noise){
  const osc=ctx.createOscillator(),f1=ctx.createBiquadFilter(),f2=ctx.createBiquadFilter(),second=ctx.createGain(),voiced=ctx.createGain()
  osc.type='sawtooth';f1.type=f2.type='bandpass';f1.Q.value=5;f2.Q.value=8;second.gain.value=.6;voiced.gain.value=0
  osc.connect(f1);osc.connect(f2);f1.connect(voiced);f2.connect(second);second.connect(voiced);voiced.connect(out)
  const hiss=ctx.createBufferSource(),hf=ctx.createBiquadFilter(),hissed=ctx.createGain()
  hiss.buffer=noise;hiss.loop=true;hf.type='bandpass';hf.Q.value=2.2;hissed.gain.value=0
  hiss.connect(hf);hf.connect(hissed);hissed.connect(out)
  osc.start();hiss.start(0,Math.random()*noise.duration)
  const v={osc,f1,f2,voiced,hf,hissed,free:0}
  v.stop=()=>{try{osc.stop();hiss.stop()}catch{}for(const n of [osc,f1,f2,second,voiced,hiss,hf,hissed])n.disconnect()}
  return v
}
// One syllable from time t on the audio clock, as loud as `level` (0..1). A group talking beside you is about
// as loud as a car idling next to you (sound.js).
export function say(v,{d,f0,v:[F1,F2],v2:[G1,G2],c,level},t,loud=1){
  const L=loud*level,end=t+d
  const pitch=v.osc.frequency
  pitch.setValueAtTime(f0[0],t);pitch.linearRampToValueAtTime(f0[1],t+d/2);pitch.linearRampToValueAtTime(f0[2],end)
  let start=t
  if(c==='s'||c==='sh'||c==='ch'){
    const h=c==='s'?.07:.09,g=v.hissed.gain
    v.hf.frequency.setValueAtTime(hissAt[c],t);g.setValueAtTime(0,t);g.linearRampToValueAtTime(L*.45,t+.02);g.linearRampToValueAtTime(0,t+h)
    start=t+h*.75
  }else if(c==='p'){
    const g=v.hissed.gain
    v.hf.frequency.setValueAtTime(hissAt.p,t);g.setValueAtTime(0,t+.03);g.linearRampToValueAtTime(L*.6,t+.034);g.linearRampToValueAtTime(0,t+.05)
    start=t+.045
  }
  const lead=leadIn[c],a=v.f1.frequency,b=v.f2.frequency
  if(lead){a.setValueAtTime(lead[0],t);b.setValueAtTime(lead[1],t);a.linearRampToValueAtTime(F1,t+.07);b.linearRampToValueAtTime(F2,t+.07)}
  else{a.setValueAtTime(F1,start);b.setValueAtTime(F2,start)}
  a.linearRampToValueAtTime(G1,end);b.linearRampToValueAtTime(G2,end)
  // The voiced part: a nasal or an r starts softer; a short gap is left between syllables.
  const g=v.voiced.gain,top=Math.max(start+.025,end-.035),stop=Math.max(top+.01,end)
  g.setValueAtTime(0,start);g.linearRampToValueAtTime(lead?L*.55:L,start+.025)
  if(lead)g.linearRampToValueAtTime(L,Math.min(top,start+.07))
  g.setValueAtTime(L,top);g.linearRampToValueAtTime(0,stop)
}
