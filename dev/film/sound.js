// B1999: a chapter's sound, rendered offline in the page from its data: the beds of each shot (amb), single sounds (sfx), the
// spoken lines and the music (score.js), mixed so that whoever speaks is heard: the music and the town step back under every line.
// Stems are rendered one after the other (speech, world, music) and laid together, so that the balance is set by measured loudness.
import {chapter} from '/__trailer/__V__-data.js'
import {plan,spoken} from '/__trailer/__V__-time.js'
import {band,pieces} from '/__trailer/__V__-score.js'
import {wave as engine} from '/engine-voices-rules.js'

const rate=48000,{min,max,abs,PI,sin,exp,ceil}=Math
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
const voices=await (await fetch('/__trailer/__V__-voices.json')).json(),{shots,total,when}=plan(chapter),lines=spoken(chapter,voices).filter(l=>l.first)

function desk(secs){
  const ctx=new OfflineAudioContext(2,ceil(secs*rate),rate),jobs=[]
  const gain=(to,g=1)=>{const n=ctx.createGain();n.gain.value=g;n.connect(to);return n},pan=(to,p)=>{const n=ctx.createStereoPanner();n.pan.value=max(-1,min(1,p));n.connect(to);return n}
  const filter=(to,type,f,q=.7)=>{const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(to);return n}
  const noise=ctx.createBuffer(2,rate*4,rate);for(let c=0;c<2;c++){const d=noise.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}
  const hiss=(to,t,long)=>{const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;s.connect(to);s.start(t,rnd()*2);s.stop(t+long);return s}
  const echo=(long,k)=>{const b=ctx.createBuffer(2,rate*long,rate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(rnd()*2-1)*exp(-i/rate*k)*min(1,i/400)}const n=ctx.createConvolver();n.buffer=b;return n}
  const job=(t,f)=>jobs.push([t,f])
  const out=gain(ctx.destination),wide=echo(4,1.5),street=echo(1.1,5.5);wide.connect(gain(out,.5));street.connect(gain(out,.5))
  // Every sound is made just before it is due: thousands of waiting nodes make the rendering crawl.
  const render=()=>{jobs.sort((a,b)=>a[0]-b[0]);let next=0;const make=to=>{while(next<jobs.length&&jobs[next][0]<to)jobs[next++][1]()};make(1.4);for(let t=1;t<secs;t++)ctx.suspend(t).then(()=>{make(t+1.4);ctx.resume()});return ctx.startRendering()}
  return {ctx,gain,pan,filter,hiss,job,out,wide,street,render}
}
// A line of numbers over time for a gain: from g0, [time, value] …
const curve=(p,points)=>{p.setValueAtTime(points[0][1],max(0,points[0][0]));for(const [t,v] of points.slice(1))p.linearRampToValueAtTime(v,max(0,t))}

// ---- Beds: k, the shot's time and length, how loud. Neighbouring shots with the same bed run on without a seam.
const beds={
  wind(k,t,l,g){const f=k.filter(k.gain(k.out,g*.5),'bandpass',420,.8),e=k.gain(f,1);k.hiss(e,t,l);for(let s=t;s<t+l;s+=1.7){f.frequency.linearRampToValueAtTime(260+420*rnd(),s+1.7);e.gain.linearRampToValueAtTime(.45+.8*rnd(),s+1.7)}return e},
  town(k,t,l,g){const e=k.gain(k.filter(k.out,'lowpass',210),g*.55);k.hiss(e,t,l);const h=k.gain(k.filter(k.out,'bandpass',1100,.4),g*.02);k.hiss(h,t,l);return e},
  bay(k,t,l,g){const e=k.gain(k.filter(k.out,'lowpass',130,.9),g);k.hiss(e,t,l);return e},
  hum(k,t,l,g){const e=k.gain(k.out,g*.05);for(const [f,v] of [[100,1],[200,.5],[300,.22]]){const o=k.ctx.createOscillator();o.frequency.value=f;o.connect(k.gain(e,v));o.start(t);o.stop(t+l)}return e}, // a street lamp close by
}
Object.assign(beds,{
  // Inside a tram on its way: the motors' hum under the floor, air, and the rails' joints two by two.
  vagun(k,t,l,g){const e=k.gain(k.out,g*.62),n=k.gain(k.filter(e,'lowpass',190,.9),1.5);k.hiss(n,t,l);const a=k.gain(k.filter(e,'bandpass',620,.5),.05);k.hiss(a,t,l)
    for(const [f,v] of [[58,.2],[87,.13],[174,.035]]){const q=k.ctx.createOscillator(),w=k.ctx.createOscillator();q.type='sawtooth';q.frequency.value=f;w.frequency.value=.23;w.connect(k.gain(q.frequency,f*.02));q.connect(k.gain(k.filter(e,'lowpass',420),v));for(const o of [q,w]){o.start(t);o.stop(t+l)}}
    for(let u=.4,i=0;u<l;u+=1.42+.06*rnd(),i++)for(const d of [0,.17]){const v=.5+.3*rnd();k.job(t+u+d,()=>{tone(k,e,150,72,t+u+d,.09,.3*v);puff(k,e,'bandpass',1150,1.3,t+u+d,.05,.16*v)})}return e},
  // A tunnel under the street at night: a lamp that buzzes, far air, a drop now and then.
  tunnel(k,t,l,g){const e=k.gain(k.out,g*.8),n=k.gain(k.filter(e,'bandpass',240,.6),.24);k.hiss(n,t,l);for(const [f,v] of [[100,.03],[200,.018],[400,.006]]){const q=k.ctx.createOscillator();q.type='triangle';q.frequency.value=f;q.connect(k.gain(e,v));q.start(t);q.stop(t+l)}
    for(let u=1.3+rnd();u<l;u+=3.1+4*rnd())k.job(t+u,()=>{const d=tone(k,e,1500+500*rnd(),820,t+u,.09,.045);d.connect(k.gain(k.wide,.9))});return e},
})
// ---- Single sounds, at time t: o as in the data ({g, pan, …}).
const tone=(k,to,f0,f1,t,long,g,type='sine')=>{const o=k.ctx.createOscillator(),e=k.gain(to,0);o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+long);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+min(.01,long/4));e.gain.exponentialRampToValueAtTime(.0006,t+long);o.connect(e);o.start(t);o.stop(t+long+.02);return e}
const puff=(k,to,type,f,q,t,long,g,up=.004)=>{const e=k.gain(k.filter(to,type,f,q),0);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+up);e.gain.exponentialRampToValueAtTime(.0005,t+long);k.hiss(e,t,long+.02)}
export const sounds={
  // The ice under the snow: a long falling moan with its echo from the other shore.
  oie(k,t,o,to){const f=o.f||150,long=o.long||3.4,e=k.gain(k.filter(to,'lowpass',900),0),s=k.gain(k.wide,.9);e.connect(s);curve(e.gain,[[t,0],[t+.25,.5],[t+long*.4,.34],[t+long,0]]);for(const [m,g] of [[1,1],[1.51,.4],[2.03,.3],[2.74,.14]]){const q=k.ctx.createOscillator(),l=k.ctx.createOscillator();q.frequency.setValueAtTime(f*m*1.5,t);q.frequency.exponentialRampToValueAtTime(f*m*.62,t+long);l.frequency.value=7+m;l.connect(k.gain(q.frequency,f*m*.05));q.connect(k.gain(e,g));for(const n of [q,l]){n.start(t);n.stop(t+long)}}tone(k,to,2600,240,t,.5,.12);tone(k,k.wide,3100,260,t+.02,.6,.2)},
  pragu(k,t,o,to){for(let i=0;i<5;i++){const u=t+i*.05*(1+rnd());tone(k,to,3400*(1+rnd()*.3),180,u,.22,.3);tone(k,k.wide,2900,200,u,.3,.3)}puff(k,to,'highpass',2500,.7,t,.12,.5)},
  // One foot in dry snow: many small grains.
  samm(k,t,o,to){for(let i=0;i<9;i++)puff(k,to,'bandpass',1500+2600*rnd(),2.2,t+i*.017+rnd()*.012,.035,.2+.25*rnd());puff(k,to,'lowpass',260,.8,t,.09,.45)},
  sammud(k,t,o,to){for(let i=0;i*(o.every||.52)<o.long;i++)k.job(t+i*(o.every||.52),()=>sounds.samm(k,t+i*(o.every||.52)+rnd()*.02,o,to))},
  lumi(k,t,o,to){puff(k,to,'bandpass',2600,.7,t,.4,.3,.12);puff(k,to,'bandpass',1500,.8,t+.22,.4,.3,.1)}, // a sleeve over snow
  pots(k,t,o,to){puff(k,to,'lowpass',500,.8,t,.2,.7);puff(k,to,'bandpass',1800,.6,t+.02,.25,.16)}, // snow falling off
  klops(k,t,o,to){tone(k,to,1500,900,t,.03,.35,'square');puff(k,to,'bandpass',3200,1.5,t,.03,.6)},
  tuhi(k,t,o,to){for(const d of [0,.17])tone(k,to,190,150,t+d,.11,.24,'square')}, // it is dead
  // Scooter 0471 speaks: two short, one long; ärka: it wakes.
  piiks(k,t,o,to){for(const [d,l,f] of o.lyhike?[[0,.09,1180]]:[[0,.09,1180],[.16,.09,1180],[.32,.34,1480]]){const e=tone(k,to,f,f,t+d,l,.2,'triangle');e.connect(k.gain(k.street,.5))}},
  ark(k,t,o,to){tone(k,to,300,1250,t,.32,.1,'triangle');tone(k,k.street,300,1250,t,.32,.1);tone(k,to,60,140,t,.5,.22)},
  sumin(k,t,o,to){const e=k.gain(k.filter(to,'highpass',1800),0);curve(e.gain,[[t,0],[t+.02,.035],[t+(o.long||.5),0]]);for(const f of [2093,2110,4186]){const q=k.ctx.createOscillator();q.type='square';q.frequency.value=f;q.connect(k.gain(e,.4));q.start(t);q.stop(t+(o.long||.5))}tone(k,to,900,900,t,.05,.1)}, // a lamp lights by itself
  uks(k,t,o,to){tone(k,to,160,70,t,.16,.6);puff(k,to,'bandpass',900,1,t,.12,.6);const e=k.gain(k.filter(to,'bandpass',900,5),0);curve(e.gain,[[t+.1,0],[t+.25,.1],[t+.7,.05],[t+.85,0]]);const q=k.ctx.createOscillator();q.type='sawtooth';q.frequency.setValueAtTime(210,t+.1);q.frequency.linearRampToValueAtTime(330,t+.5);q.frequency.linearRampToValueAtTime(260,t+.85);q.connect(e);q.start(t+.1);q.stop(t+.9)},
  kinni(k,t,o,to){tone(k,to,140,52,t,.24,.8);puff(k,to,'lowpass',1200,.8,t,.12,.8)},
  klaas(k,t,o,to){puff(k,to,'bandpass',2100,2,t,.05,.4);tone(k,to,240,170,t,.07,.3)}, // the lid's catch
  lohin(k,t,o,to){const l=o.long||2,e=k.gain(k.filter(to,'bandpass',760,1.1),0);curve(e.gain,[[t,0],[t+.1,.3],[t+l*.4,.12],[t+l*.5,.32],[t+l-.1,.2],[t+l,0]]);k.hiss(e,t,l)}, // dragged over snow
  // A scooter's motor from f0 to f1 over long seconds, wheels in the snow under it.
  mootor(k,t,o,to){const l=o.long||3,w=engine('Bolt'),q=k.ctx.createOscillator(),e=k.gain(k.filter(to,'lowpass',2600),0);q.setPeriodicWave(k.ctx.createPeriodicWave(Float32Array.from(w.real),Float32Array.from(w.imag)));q.frequency.setValueAtTime(o.f0||240,t);q.frequency.exponentialRampToValueAtTime(o.f1||620,t+l*(o.rise||.4));if(o.f2)q.frequency.exponentialRampToValueAtTime(o.f2,t+l);curve(e.gain,[[t,0],[t+.15,.2],[t+l-(o.fade||.3),.2],[t+l,0]]);q.connect(e);q.start(t);q.stop(t+l);const s=k.gain(k.filter(to,'bandpass',900,.5),0);curve(s.gain,[[t,0],[t+.6,.13],[t+l-(o.fade||.3),.13],[t+l,0]]);k.hiss(s,t,l)},
  // An old tram: the motors' two hums, the joints of the rails, the brake at its stop.
  tramm(k,t,o,to){const l=o.long,far=o.far??.25,p=k.pan(to,0),e=k.gain(p,0);curve(e.gain,[[t,far*.4],[t+l*.35,1],[t+l*.7,o.stay?.35:1],[t+l,o.stay?.3:far*.4]]);if(o.pans)curve(p.pan,[[t,o.pans[0]],[t+l,o.pans[1]]])
    const n=k.gain(k.filter(e,'lowpass',240,1),.9);k.hiss(n,t,l);for(const [f,g] of [[62,.3],[93,.16],[187,.05]]){const q=k.ctx.createOscillator();q.type='sawtooth';q.frequency.setValueAtTime(f*(o.from??1),t);q.frequency.linearRampToValueAtTime(f*(o.to??1),t+l*.75);q.connect(k.gain(k.filter(e,'lowpass',500),g));q.start(t);q.stop(t+l)}
    for(let u=.3,s=0;u<l*(o.stay?.6:1);u+=.95+.02*s++)for(const d of [0,.15]){tone(k,e,190,90,t+u+d,.07,.35);puff(k,e,'bandpass',1500,1.4,t+u+d,.05,.3)}
    if(o.stay){const b=k.gain(k.filter(e,'bandpass',2350,14),0);curve(b.gain,[[t+l*.4,0],[t+l*.5,.5],[t+l*.62,.3],[t+l*.64,0]]);k.hiss(b,t+l*.4,l*.25)}},
  // The tram's own bell: a hammer on a steel dish, twice.
  kell(k,t,o,to){for(const d of o.kord===1?[0]:[0,.3])for(const [m,g,l] of [[1,.5,1.7],[2.01,.2,1.1],[2.74,.26,.9],[4.1,.12,.5],[5.43,.07,.3]]){const e=tone(k,to,930*m,928*m,t+d,l,g*.55);e.connect(k.gain(k.wide,.35))}},
  toru(k,t,o,to){for(const d of [0,.42])for(const f of [440,554])tone(k,to,f,f,t+d,.3,.07)}, // a call goes out
  katkes(k,t,o,to){for(let i=0;i<2;i++)tone(k,to,425,425,t+i*.3,.17,.1)},
  auto(k,t,o,to){const l=o.long||4,e=k.gain(k.filter(to,'lowpass',420),0);curve(e.gain,[[t,.0],[t+l*.5,.4],[t+l,0]]);k.hiss(e,t,l)},
  must(k,t,o,to){tone(k,to,70,30,t,2.4,.9);tone(k,k.wide,120,32,t,1.6,.5)},
}

// ---- The three stems.
async function speech(){
  const k=desk(total+.5),clean=k.filter(k.filter(k.gain(k.out,1),'highpass',85),'peaking',3000,.8);clean.gain.value=2.5
  const near=k.gain(clean,1);near.connect(k.gain(k.street,.05))
  for(const l of lines){
    const r=await fetch(`/__trailer/__V__-voice-${l.id}.wav`);if(!r.ok)continue
    const b=await k.ctx.decodeAudioData(await r.arrayBuffer()),s=k.ctx.createBufferSource();s.buffer=b
    let to=near
    // Through a phone's speaker held in the hand, or a voice that is in nobody's picture: close and dry.
    if(l.phone){const g=k.gain(clean,1.15),sh=k.ctx.createWaveShaper();sh.curve=Float32Array.from({length:512},(_,i)=>Math.tanh((i/256-1)*2.6)/1.05);sh.connect(k.filter(g,'highpass',520));to=k.filter(k.filter(sh,'lowpass',2900),'peaking',1500,1);to.gain.value=5}
    else if(l.over){to=k.gain(clean,1.02);to.connect(k.gain(k.wide,.05))}
    else if(l.far){to=k.gain(k.filter(clean,'lowpass',4200),.85);to.connect(k.gain(k.street,.3))}
    s.connect(k.gain(l.pan?k.pan(to,l.pan):to,l.g||1));s.start(l.at)
  }
  return k.render()
}
function world(){
  const k=desk(total+.5)
  // Beds: joined over neighbouring shots; a change of loudness takes a third of a second.
  for(const name of Object.keys(beds)){
    for(let i=0;i<shots.length;i++){
      const level=q=>q?.amb?.[name]||0;if(!level(shots[i])||level(shots[i-1]))continue
      let j=i;while(level(shots[j+1]))j++
      const t=shots[i].at,l=shots[j].at+shots[j].secs-t,g=k.gain(k.out,0),e=beds[name]({...k,out:g},t,l,1);void e
      const cut=shots[i].hard?.02:.3;curve(g.gain,[[t,i?0:0],[t+cut,level(shots[i])],...shots.slice(i+1,j+1).flatMap((q,n)=>[[q.at-.05,level(shots[i+n])],[q.at+(q.hard?.02:.3),level(q)]]),[t+l-(shots[j].stop??.35),level(shots[j])],[t+l,0]])
    }
  }
  for(const q of shots)for(const [name,at,o={}] of q.sfx||[]){const f=sounds[name];if(!f)throw Error('no sound '+name);const t=q.at+at;k.job(max(0,t),()=>f(k,max(0,t),o,(e=>{e.connect(k.gain(k.street,.12));return e})(k.gain(k.pan(k.out,o.pan||0),o.g??1))))}
  return k.render()
}
function music(){
  const k=desk(total+.5),bus=k.gain(k.out,1);bus.connect(k.gain(k.wide,.32));const b=o=>band(k,o)
  const at=v=>typeof v==='number'?v:Array.isArray(v)?when(v[0])+v[1]:when(v)
  for(const m of chapter.music||[]){const t0=at(m.from),t1=m.to==null?total:at(m.to),g=k.gain(bus,m.g??1),fade=m.fade??.6;g.gain.setValueAtTime(m.g??1,0);g.gain.setValueAtTime(m.g??1,max(0,t1-fade));g.gain.linearRampToValueAtTime(0,t1);if(!pieces[m.piece])throw Error('no piece '+m.piece);pieces[m.piece](b(g),t0,t1)}
  return k.render()
}
// How loud the loud parts of a stem are: the mean of the loudest third of its 0.4 s pieces.
const level=b=>{const n=rate*.4,all=[],[l,r]=[b.getChannelData(0),b.getChannelData(1)];for(let i=0;i+n<l.length;i+=n){let s=0;for(let j=i;j<i+n;j+=2)s+=l[j]*l[j]+r[j]*r[j];all.push(s/n)}all.sort((x,y)=>y-x);const top=all.filter(v=>v>1e-7).slice(0,ceil(all.length*.2));return Math.sqrt(top.reduce((a,v)=>a+v,0)/max(1,top.length))}
export async function render(){
  const stems={speech:await speech(),world:await world(),music:await music()},db=v=>10**(v/20)
  // The mix: speech is the measure, the town and the music under it, and both lower while somebody speaks.
  const want={speech:db(-17),world:db((chapter.mix?.world??-7)-17),music:db((chapter.mix?.music??-6)-17)},k={},n=Math.round(total*rate),duck=new Float32Array(ceil(n/480)+1)
  for(const q in stems){const v=level(stems[q]);k[q]=v?want[q]/v:0}
  for(let i=0;i<duck.length;i++){const t=i/100;let d=0;for(const l of lines)if(voices[l.id])d=max(d,t>l.at-.25&&t<l.at+l.dur+.45?min(1,(t-l.at+.25)/.25,(l.at+l.dur+.45-t)/.45):0);duck[i]=d}
  const pcm=new Int16Array(n*2),s=[0,1].map(c=>Object.fromEntries(Object.entries(stems).map(([q,b])=>[q,b.getChannelData(c)])));let peak=0
  const limit=x=>{const a=abs(x);return a<.7?x:Math.sign(x)*(.7+.25*Math.tanh((a-.7)/.25))}
  for(let i=0;i<n;i++){const d=duck[i/480|0],m=1-.58*d,w=1-.42*d;for(let c=0;c<2;c++){const v=limit(s[c].speech[i]*k.speech+s[c].music[i]*k.music*m+s[c].world[i]*k.world*w);peak=max(peak,abs(v));pcm[i*2+c]=v*32767}}
  const head=new DataView(new ArrayBuffer(44)),text=(o,q)=>[...q].forEach((c,i)=>head.setUint8(o+i,c.charCodeAt(0)));text(0,'RIFF');head.setUint32(4,36+pcm.byteLength,true);text(8,'WAVEfmt ');head.setUint32(16,16,true);head.setUint16(20,1,true);head.setUint16(22,2,true);head.setUint32(24,rate,true);head.setUint32(28,rate*4,true);head.setUint16(32,4,true);head.setUint16(34,16,true);text(36,'data');head.setUint32(40,pcm.byteLength,true)
  const all=new Uint8Array(44+pcm.byteLength);all.set(new Uint8Array(head.buffer));all.set(new Uint8Array(pcm.buffer),44)
  for(let i=0;i<all.length;i+=3e6){let q='';const p=all.subarray(i,i+3e6);for(let j=0;j<p.length;j+=32768)q+=String.fromCharCode.apply(null,p.subarray(j,j+32768));await window.__frame(btoa(q))}
  return {secs:total,peak,gains:k,silent:lines.filter(l=>!voices[l.id]).map(l=>l.id)}
}
