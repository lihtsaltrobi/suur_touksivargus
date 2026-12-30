// B1331, B1332: the calls of ambience.js, each built for its few seconds and then let go. Every function takes the
// audio context, the node to play into, the start time and a random source, and returns when it ends. Made from
// plain oscillators and noise, so an offline context can render them too (the sample in the row's post).

// A tone gliding from f0 to f1 over d seconds, as loud as v, into out.
export function tone(ctx,out,t,d,f0,f1,v,type='sine',attack=.01){
  const o=ctx.createOscillator(),g=ctx.createGain()
  o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(attack,d/3));g.gain.setValueAtTime(v,t+d*.6);g.gain.linearRampToValueAtTime(0,t+d)
  o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.02);o.onended=()=>{o.disconnect();g.disconnect()}
}
// A filtered noise tap: a woodpecker's knock, a wave's hiss.
export function tap(ctx,out,noise,t,d,hz,q,v){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  s.buffer=noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=q
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d)
  s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*(noise.duration-d-.1));s.stop(t+d+.02);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect()}
}
// Songbirds. A great tit's "ti-tüü" over and over; a chaffinch's falling trill with a flourish; a blackbird's slow
// fluting phrase; a sparrow's chirps.
export const songs={
  tit(ctx,out,t,r){const n=3+Math.floor(r()*3),hi=4800+r()*600,lo=hi*.72;let at=t;for(let i=0;i<n;i++){tone(ctx,out,at,.11,hi,hi*.97,.5);tone(ctx,out,at+.14,.13,lo,lo*.95,.45);at+=.36}return at},
  finch(ctx,out,t,r){let at=t,f=4600+r()*400,n=9+Math.floor(r()*5),gap=.11;for(let i=0;i<n;i++){tone(ctx,out,at,.06,f,f*.9,.4);at+=gap;f*=.96;gap*=.94}tone(ctx,out,at,.22,f*1.4,f*2,.45);return at+.25},
  blackbird(ctx,out,t,r){let at=t;const n=4+Math.floor(r()*4);for(let i=0;i<n;i++){const f=1500+r()*1400,d=.16+r()*.22;tone(ctx,out,at,d,f,f*(.85+r()*.4),.5,'sine',.03);at+=d+.04}tone(ctx,out,at,.3,6000,4200,.12);return at+.35},
  sparrow(ctx,out,t,r){let at=t;const n=3+Math.floor(r()*4);for(let i=0;i<n;i++){const f=3000+r()*900;tone(ctx,out,at,.09,f,f*1.15,.35,'triangle');at+=.18+r()*.2}return at}
}
// A gull: a long rising-falling cry, then a few short laughs; through a band-pass so it sounds hoarse.
export function gull(ctx,out,t,r){
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1700;f.Q.value=1.3;f.connect(out)
  tone(ctx,f,t,.55,900,1500,.6,'sawtooth',.05);tone(ctx,f,t+.45,.3,1500,850,.55,'sawtooth')
  let at=t+.9;const n=Math.floor(r()*4);for(let i=0;i<n;i++){tone(ctx,f,at,.14,1300,1000,.5,'sawtooth');at+=.2}
  return at
}
// A crow or jackdaw: two or three harsh caws.
export function crow(ctx,out,t,r){
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1200;f.Q.value=3;f.connect(out)
  let at=t;const n=2+Math.floor(r()*2);for(let i=0;i<n;i++){tone(ctx,f,at,.26,560,470,.9,'sawtooth',.02);at+=.42}
  return at
}
// A dog somewhere in the yards: two to four woofs, a rough low tone and a puff of breath each.
export function dog(ctx,out,noise,t,r){
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=750;f.Q.value=1.6;f.connect(out)
  let at=t;const n=2+Math.floor(r()*3),base=280+r()*160
  for(let i=0;i<n;i++){tone(ctx,f,at,.13,base*1.4,base,.9,'sawtooth',.01);tap(ctx,f,noise,at,.1,1100,2,.5);at+=.3+r()*.25}
  return at
}
// A tawny owl: "huu", a pause, then a long wavering "hu-huuu".
export function owl(ctx,out,t){
  tone(ctx,out,t,.5,430,410,.5,'sine',.08);tone(ctx,out,t+1.4,.18,430,420,.4,'sine',.04);tone(ctx,out,t+1.65,.9,420,380,.45,'sine',.1)
  return t+2.6
}
// A woodpecker drumming on a trunk: fast knocks that fade.
export function woodpecker(ctx,out,noise,t,r){
  const n=14+Math.floor(r()*8);for(let i=0;i<n;i++)tap(ctx,out,noise,t+i/17,.04,900+r()*200,6,.9*(1-i/n*.6))
  return t+n/17+.1
}
// A church bell: inharmonic partials over the strike note, the low ones ringing longest. A peal swings two bells for
// a while; the Orthodox zvon rings small bells fast over a slow big one.
function bell(ctx,out,t,f,v,long=5){
  for(const [k,a,d] of [[.5,.6,1],[1,1,.75],[1.2,.55,.5],[1.5,.4,.45],[2,.35,.35],[2.6,.2,.25],[3.01,.15,.2]]){
    const o=ctx.createOscillator(),g=ctx.createGain()
    o.frequency.value=f*k;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a*.25,t+.008);g.gain.exponentialRampToValueAtTime(.0003,t+long*d)
    o.connect(g);g.connect(out);o.start(t);o.stop(t+long*d+.05);o.onended=()=>{o.disconnect();g.disconnect()}
  }
}
export function peal(ctx,out,t,pitch=1,strokes=14){
  for(let i=0;i<strokes;i++)bell(ctx,out,t+i*1.1,i%2?330*pitch:262*pitch,1,4.5)
  return t+strokes*1.1+3
}
export function zvon(ctx,out,t,pitch=1,beats=10){
  for(let i=0;i<beats;i++){
    bell(ctx,out,t+i*1.6,196*pitch,1,5)
    for(let k=0;k<4;k++)bell(ctx,out,t+i*1.6+.4+k*.28,[660,784,880,990][(i+k)%4]*pitch,.35,1.4)
  }
  return t+beats*1.6+3
}
// The beds that run all the time: the city's hum (low rumble), crickets (a pulsed high tone), waves (slow washes).
export function beds(ctx,out,noise,brown){
  const hum=ctx.createBufferSource(),low=ctx.createBiquadFilter(),humGain=ctx.createGain()
  hum.buffer=brown;hum.loop=true;low.type='lowpass';low.frequency.value=170;humGain.gain.value=0
  hum.connect(low);low.connect(humGain);humGain.connect(out);hum.start()
  const chirp=ctx.createOscillator(),pulse=ctx.createOscillator(),pulseDepth=ctx.createGain(),gate=ctx.createOscillator(),gateDepth=ctx.createGain(),buzz=ctx.createGain(),crickets=ctx.createGain()
  chirp.frequency.value=4600;pulse.type='square';pulse.frequency.value=31;gate.type='square';gate.frequency.value=2.3
  buzz.gain.value=0;pulseDepth.gain.value=.5;gateDepth.gain.value=.5;crickets.gain.value=0
  pulse.connect(pulseDepth);pulseDepth.connect(buzz.gain);gate.connect(gateDepth);gateDepth.connect(buzz.gain)
  chirp.connect(buzz);buzz.connect(crickets);crickets.connect(out);chirp.start();pulse.start();gate.start()
  const wash=ctx.createBufferSource(),surf=ctx.createBiquadFilter(),swell=ctx.createOscillator(),swellDepth=ctx.createGain(),waveGain=ctx.createGain(),waves=ctx.createGain()
  wash.buffer=noise;wash.loop=true;surf.type='lowpass';surf.frequency.value=900;swell.frequency.value=.12;swellDepth.gain.value=.5;waveGain.gain.value=.5;waves.gain.value=0
  wash.connect(surf);surf.connect(waveGain);swell.connect(swellDepth);swellDepth.connect(waveGain.gain);waveGain.connect(waves);waves.connect(out);wash.start();swell.start()
  const all=[hum,low,humGain,chirp,pulse,pulseDepth,gate,gateDepth,buzz,crickets,wash,surf,swell,swellDepth,waveGain,waves]
  return {hum:humGain.gain,crickets:crickets.gain,waves:waves.gain,stop(){for(const n of all){try{n.stop?.()}catch{}n.disconnect()}}}
}
// White noise and brown noise (a random walk, deep like distant traffic), a second each.
export function noises(ctx){
  const n=ctx.sampleRate*2,white=ctx.createBuffer(1,n,ctx.sampleRate),brown=ctx.createBuffer(1,n,ctx.sampleRate),w=white.getChannelData(0),b=brown.getChannelData(0)
  let last=0;for(let i=0;i<n;i++){w[i]=Math.random()*2-1;last=(last+.02*w[i])/1.02;b[i]=last*3.5}
  return {white,brown}
}
