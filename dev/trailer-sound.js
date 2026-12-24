// B1960: the trailer's sound, rendered offline in the page: one piece of music written for it and played with the game's own
// instruments (tunes.js) and techno drums, and under it the engines, sirens, rain, gulls and the spoken lines of public/voice.
import {play,score} from '/tunes.js'
import {freq,drive} from '/music.js'
import {wave} from '/engine-voices-rules.js'
import {gull,peal} from '/ambience-voices.js'
import {line,total,when} from '/__trailer/__V__-line.js'

const rate=48000,{min,max,PI,sin}=Math
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
export async function render(){
  const secs=total+.5,ctx=new OfflineAudioContext(2,Math.ceil(secs*rate),rate)
  const gain=(to,g=1)=>{const n=ctx.createGain();n.gain.value=g;n.connect(to);return n},pan=(to,p)=>{const n=ctx.createStereoPanner();n.pan.value=p;n.connect(to);return n}
  const filter=(to,type,f,q=.7)=>{const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(to);return n}
  const hiss=ctx.createBuffer(2,rate*4,rate);for(let c=0;c<2;c++){const d=hiss.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}
  const noise=(to,t,long,off=rnd()*2)=>{const s=ctx.createBufferSource();s.buffer=hiss;s.loop=true;s.connect(to);s.start(t,off);s.stop(t+long);return s}
  // A room: a decaying noise as its echo.
  const hall=ctx.createBuffer(2,rate*2.6,rate);for(let c=0;c<2;c++){const d=hall.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(rnd()*2-1)*Math.exp(-i/rate*2.6)*min(1,i/300)}
  const out=ctx.createDynamicsCompressor();out.threshold.value=-9;out.ratio.value=5;out.attack.value=.004;out.release.value=.14;out.connect(ctx.destination)
  const music=gain(out,.9),world=gain(out,.8),talk=gain(out,1.5),room=ctx.createConvolver();room.buffer=hall;const wet=gain(out,.22);room.connect(wet)
  const send=(n,g)=>{const s=ctx.createGain();s.gain.value=g;n.connect(s);s.connect(room)}
  const pump=gain(music,1),keys=gain(pump,2.7),drums=gain(music,1);send(keys,.5);send(world,.12)
  // Every sound is made just before it is due: thousands of waiting nodes would make the rendering crawl.
  const jobs=[],due=f=>(t,...rest)=>{jobs.push([t,()=>f(t,...rest)])}
  const note=(voice,n,t,long,level,to=keys)=>{jobs.push([t,()=>play({ctx},to,voice,n,t-ctx.currentTime,long,level)])}
  // ---- The drums.
  const kick=due((t,g=1)=>{const o=ctx.createOscillator(),e=gain(drums,0);o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(46,t+.09);e.gain.setValueAtTime(.8*g,t);e.gain.exponentialRampToValueAtTime(.001,t+.34);o.connect(e);o.start(t);o.stop(t+.36)
    pump.gain.setValueAtTime(.35,t);pump.gain.linearRampToValueAtTime(1,t+.24)})
  const hat=due((t,g,long=.05)=>{const e=gain(pan(drums,.2),0);e.gain.setValueAtTime(g*2,t);e.gain.exponentialRampToValueAtTime(.001,t+long);noise(filter(e,'highpass',7800),t,long)})
  const clap=due((t,g=.5)=>{for(const d of [0,.013,.027]){const e=gain(drums,0);e.gain.setValueAtTime(g*(d?1:.7),t+d);e.gain.exponentialRampToValueAtTime(.001,t+d+.15);noise(filter(e,'bandpass',1700,.9),t+d,.17)}})
  const boom=due((t,g=1)=>{const o=ctx.createOscillator(),e=gain(out,0);o.frequency.setValueAtTime(92,t);o.frequency.exponentialRampToValueAtTime(29,t+1.1);e.gain.setValueAtTime(.8*g,t);e.gain.exponentialRampToValueAtTime(.001,t+2);o.connect(e);o.start(t);o.stop(t+2.1)
    const n=gain(out,0);n.gain.setValueAtTime(.35*g,t);n.gain.exponentialRampToValueAtTime(.001,t+1.2);noise(filter(n,'lowpass',2400),t,1.3);send(n,.8)})
  const rise=due((t,long,g=.3)=>{const f=filter(gain(out,1),'bandpass',300,1.4),e=gain(f,0);f.frequency.setValueAtTime(250,t);f.frequency.exponentialRampToValueAtTime(7000,t+long);e.gain.setValueAtTime(.001,t);e.gain.exponentialRampToValueAtTime(g,t+long-.03);e.gain.linearRampToValueAtTime(0,t+long);noise(e,t,long)})
  const swish=due((t,g=.16)=>{const f=filter(out,'bandpass',900,1),e=gain(f,0);f.frequency.setValueAtTime(700,t-.14);f.frequency.exponentialRampToValueAtTime(3600,t+.12);e.gain.setValueAtTime(0,max(0,t-.14));e.gain.linearRampToValueAtTime(g,t);e.gain.linearRampToValueAtTime(0,t+.2);noise(e,max(0,t-.14),.36)})
  // The bass: a saw through a closing filter, driven.
  const grit=ctx.createWaveShaper();grit.curve=drive(2.2);grit.connect(gain(pump,.24))
  const bass=(n,t,long,open=700,loud=.6)=>{jobs.push([t,()=>{const o=ctx.createOscillator(),sub=ctx.createOscillator(),e=gain(grit,0),f=filter(e,'lowpass',open,5);o.type='sawtooth';o.frequency.value=freq(n);sub.frequency.value=freq(n);f.frequency.setValueAtTime(open,t);f.frequency.exponentialRampToValueAtTime(130,t+long);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(loud,t+.006);e.gain.setValueAtTime(loud,t+long*.7);e.gain.linearRampToValueAtTime(0,t+long);o.connect(f);sub.connect(e);o.start(t);sub.start(t);o.stop(t+long+.02);sub.stop(t+long+.02)}])}
  // ---- The tune: A minor, F, D minor, E; a bar is two seconds. An accordion dance over a techno beat.
  const chords=[[57,60,64],[53,57,60],[50,57,62],[52,56,59]],roots=[33,29,38,28]
  const riff=score('a4:.5 e5:.25 e5:.25 d5:.5 c5:.5 b4:.5 c5:.25 d5:.25 e5:1 | f5:.5 c5:.25 c5:.25 a4:.5 c5:.5 g5:.5 f5:.25 e5:.25 c5:1 | d5:.5 f5:.25 f5:.25 a5:.5 f5:.5 e5:.5 d5:.25 e5:.25 f5:1 | e5:.5 b4:.25 b4:.25 g#4:.5 b4:.5 d5:.5 c5:.25 b4:.25 g#4:1').notes
  const drop=when('minek'),chase=when('politsei'),stop=when('kusimus'),title=when('loojang'),end=when('saun')
  const phrase=(from,to,voice,level,up=0,t0=from)=>{for(let b=t0;b<to;b+=8)for(const n of riff){const t=b+n.at*.5;if(t>=from&&t<to-.01)note(voice,n.n+up,t,n.len*.5*.92,level)}}
  const pad=(from,to,level,voice='choir')=>{for(let t=from,i=0;t<to;t+=2,i++)for(const n of chords[i%4])note(voice,n,t,min(2.1,to-t),level)}
  // Quiet: a low note, a slow choir, a few keys.
  const calm=when('riik');for(let t=0;t<calm;t+=4){note('choir',45,t,min(4.2,calm-t),.05);note('choir',52,t,min(4.2,calm-t),.035)}
  pad(6,calm,.022);for(const n of [57,64,69,71])note('keys',n,when('esitleb'),1.9,.05);for(const [t,n] of [[1,76],[2.5,72],[6.5,69],[8,71],[10.5,64],[12.5,68],[13.5,71]])note('keys',n,t,1.6,.05)
  boom(when('riik'),.8);boom(when('touks'),.8);boom(when('lukk'),.8)
  // The build.
  for(let t=calm,i=0;t<drop;t+=2,i++){const w=when('tuvid'),quiet=t>=w&&t<w+4?.55:1;for(let k=0;k<8;k++){bass(roots[i%4],t+k*.25,.2,260+i*60,.3);if(t>=calm+2)hat(t+k*.25+.125,.06*quiet)}}
  phrase(calm,when('lukk'),'accordion',.055,0,calm);pad(calm,drop-1,.03)
  for(let i=0;i<16;i++){const t=drop-2+i*.125;clap(t,.08+.022*i)}rise(drop-3,3,.32)
  // The drop, and the ride through the town.
  const club=(from,to,hard=0)=>{for(let t=from,i=0;t<to-.01;t+=.5,i++){const bar=Math.floor(i/4)%4,r=roots[bar];kick(t);hat(t+.25,.2,.09);hat(t+.125,.08);hat(t+.375,.08);if(i%2)clap(t,.42)
    for(const d of hard?[.125,.25,.375]:[.25,.375])bass(r+(hard&&d===.375?12:0),t+d,.12,hard?1500:900)
    if(i%8===7&&!hard)for(const d of [.25,.375])clap(t+d,.2)}}
  boom(drop);club(drop,chase);phrase(drop,chase,'accordion',.12);pad(drop,chase,.03)
  for(let t=drop,i=0;t<chase;t+=2,i++)for(const d of [.25,.75,1.25,1.75])for(const n of chords[i%4])note('guitar',n+12,t+d,.12,.035)
  phrase(drop+8,chase,'violin',.05,12,drop+8)
  // The chase: the breath before it, then harder.
  rise(chase-1,1,.2);boom(chase,1);const go=chase+2.5;for(let t=chase;t<go;t+=.25)bass(33,t,.2,300+(t-chase)*300);for(let i=0;i<8;i++)clap(go-1+i*.125,.1+.04*i)
  boom(go);club(go,stop,1);phrase(go,stop,'accordion',.12);phrase(go,stop,'violin',.085,12);pad(go,stop,.045)
  for(let t=go;t<stop;t+=.125)hat(t,.05);rise(stop-4,4,.34)
  boom(stop,.9)
  // The title.
  rise(title-1.2,1.2,.16);boom(title);club(title+1.5,end-2);boom(title+1.5,1.1);pad(title,end-2,.055);phrase(title,end-2,'accordion',.12);phrase(title,end-2,'violin',.07,12)
  boom(end-2,1.1);kick(end-2);for(const n of [45,57,64,69,72])note('choir',n,end-2,1.9,.05);for(const n of [57,64,69,76])note('accordion',n,end-2,.5,.07)
  // ---- The town. A cut is heard a little.
  for(const q of line)if(q.at>=drop&&q.at<stop)swish(q.at,.09)
  const span=n=>{const q=line.find(q=>q.shot===n);return [q.at,q.secs]}
  const bed=(to,t,long,g,soft=.15)=>{const e=gain(to,0);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+soft);e.gain.setValueAtTime(g,t+long-soft);e.gain.linearRampToValueAtTime(0,t+long);return e}
  const sea=bed(filter(world,'lowpass',520),0,8,.3,.8);noise(sea,0,8)
  for(const [t,p] of [[.4,.5],[2.1,-.4],[7.2,.6],[11.9,-.6],[when('tuvid')+2.2,.3]])gull(ctx,gain(pan(world,p),.17),t,rnd)
  peal(ctx,gain(world,.12),when('vana')+.1,1,3)
  const rain=(n,g=.2)=>{const [t,l]=span(n);noise(filter(bed(world,t,l,g,.05),'highpass',1400),t,l);noise(filter(bed(world,t,l,g*1.2,.05),'lowpass',420),t,l)}
  rain('limusiin',.1);rain('peatus',.13);rain('jaht3',.09);rain('kusimus',.17);rain('vastus',.17)
  const roll=when('kangelane')+3.7;noise(filter(bed(world,roll,2.2,.8,.5),'lowpass',110),roll,2.2) // thunder far off
  for(let i=0;i<14;i++){const e=gain(world,0),t=when('kangelane')+4+i*.07+rnd()*.05;e.gain.setValueAtTime(.09,t);e.gain.exponentialRampToValueAtTime(.001,t+.03);noise(filter(e,'highpass',3000),t,.04)}
  // An engine through a shot: its own wave from one pitch to another.
  const motor=(type,n,f0,f1,g,p=0)=>{const [t,l]=span(n),w=wave(type),o=ctx.createOscillator();o.setPeriodicWave(ctx.createPeriodicWave(Float32Array.from(w.real),Float32Array.from(w.imag)));o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+l);o.connect(filter(bed(pan(world,p),t,l,g,.07),'lowpass',1500));o.start(t);o.stop(t+l)}
  for(let i=0;i<7;i++)note('guitar',[81,84,83,88,81,84,83][i],when('vargus')+.1+i*.25,.12,.05);motor('Bolt','minek',620,840,.06);motor('Laada','kolimine',24,34,.3,.2);motor('Fantoom','limusiin',17,22,.3,-.2);motor('Tractor','sugis',11,14,.45);motor('Tank','kevad',9,13,.5)
  for(const n of ['jaht1','jaht2','jaht3','kapijaht','paraad'])motor('Car',n,38,52,.17,-.2);motor('Bolt','jaht1',700,940,.05);motor('Bolt','hype',800,1150,.07);motor('Laada','kapijaht',33,42,.22,.3);motor('Tank','paraad',11,14,.28,.2)
  // Sirens: two tones that sway, the nearer the louder.
  const wail=(from,to,g,p,speed)=>{const o=ctx.createOscillator(),l=ctx.createOscillator(),d=gain(o.frequency,260);o.type='square';o.frequency.value=930;l.type='triangle';l.frequency.value=speed;l.connect(d);o.connect(filter(bed(pan(world,p),from,to-from,g,.1),'bandpass',1200,1));o.start(from);l.start(from);o.stop(to);l.stop(to)}
  wail(chase+.5,stop,.075,-.3,.55);wail(go,stop,.06,.4,.83);wail(when('paraad'),stop,.05,0,3.1);wail(title+4,end-1.6,.03,.3,.7)
  const skid=(t,l,g)=>{const o=ctx.createOscillator(),e=bed(world,t,l,g,.05);o.type='sawtooth';o.frequency.setValueAtTime(1050,t);o.frequency.linearRampToValueAtTime(820,t+l);const f=filter(e,'bandpass',1300,3);o.connect(f);noise(gain(f,.9),t,l);o.start(t);o.stop(t+l)}
  skid(stop-.45,.45,.2);skid(when('jaht3')-.2,.5,.1);skid(when('klipp1')+1,.35,.16);boom(when('klipp1')+1.75,.5)
  for(let i=0;i<9;i++){const t=when('tuvid')+3.2+i*.06,e=gain(world,0);for(let k=0;k<6;k++){e.gain.setValueAtTime(.14,t+k*.085);e.gain.linearRampToValueAtTime(0,t+k*.085+.05)}noise(filter(e,'bandpass',900,1),t,.6)} // wings
  const hoof=when('hobune')+.7;for(let i=0;i<6;i++){const f=ctx.createOscillator(),g=gain(pan(world,.3),0),t=hoof+i*.13;f.frequency.value=i%2?160:190;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.06);f.connect(g);f.start(t);f.stop(t+.07)}
  const steam=bed(filter(world,'highpass',2600),end+.05,3,.26,.5);noise(steam,end,3.2)
  // ---- The spoken lines, the music lower under them.
  const say=async(id,t,g=1,from='/voice/')=>{const b=await ctx.decodeAudioData(await (await fetch(from+id+'.ogg')).arrayBuffer());let top=0;for(let c=0;c<b.numberOfChannels;c++)for(const v of b.getChannelData(c))top=max(top,Math.abs(v));const s=ctx.createBufferSource();s.buffer=b;const e=gain(talk,g*.62/top);s.connect(filter(e,'highpass',90));send(e,.1);s.start(t)
    for(const [n,low] of [[music,.36],[world,.4]]){const was=n===music?.9:.8;n.gain.setValueAtTime(was,max(0,t-.12));n.gain.linearRampToValueAtTime(was*low,t+.05);n.gain.setValueAtTime(was*low,t+b.duration-.1);n.gain.linearRampToValueAtTime(was,t+b.duration+.2)}return +b.duration.toFixed(2)}
  // B1988: the narrator (dev/trailer-voice): the cards of the beginning, what the hero, the pigeons and the sauna say, and the title.
  const tell=(n,t,g=1.1)=>say(n,t,g,'/__trailer/voice-')
  const said=[await tell('04',when('kangelane')+.45),await tell('01',when('riik')+.05),await tell('02',when('touks')+.02),await tell('05',when('tuvid')+.4),await tell('06',when('tuvid')+2.4),await tell('03',when('lukk')+.05),
    await tell('07',title+1.55),await tell('08',title+4.55),await tell('09',end+.2),await say('wmbo3d1jig',chase+.15,1.1),await say('1ctmwi8su6g',stop+.35),await say('t2h1bdaoha',when('vastus')+.9)]
  jobs.sort((a,b)=>a[0]-b[0]);let next=0;const make=to=>{while(next<jobs.length&&jobs[next][0]<to)jobs[next++][1]()}
  make(1.4);for(let t=1;t<secs;t++)ctx.suspend(t).then(()=>{make(t+1.4);ctx.resume()})
  const done=await ctx.startRendering(),n=Math.round(total*rate),pcm=new Int16Array(n*2);let peak=0
  const a=done.getChannelData(0),b=done.getChannelData(1);for(let i=0;i<n;i++)peak=max(peak,Math.abs(a[i]),Math.abs(b[i]))
  const k=.89/peak,fade=i=>min(1,(n-i)/(rate*.3));for(let i=0;i<n;i++){pcm[i*2]=a[i]*k*fade(i)*32767;pcm[i*2+1]=b[i]*k*fade(i)*32767}
  const head=new DataView(new ArrayBuffer(44)),text=(o,s)=>[...s].forEach((c,i)=>head.setUint8(o+i,c.charCodeAt(0)));text(0,'RIFF');head.setUint32(4,36+pcm.byteLength,true);text(8,'WAVEfmt ');head.setUint32(16,16,true);head.setUint16(20,1,true);head.setUint16(22,2,true);head.setUint32(24,rate,true);head.setUint32(28,rate*4,true);head.setUint16(32,4,true);head.setUint16(34,16,true);text(36,'data');head.setUint32(40,pcm.byteLength,true)
  const all=new Uint8Array(44+pcm.byteLength);all.set(new Uint8Array(head.buffer));all.set(new Uint8Array(pcm.buffer),44)
  for(let i=0;i<all.length;i+=3e6){let s='';const p=all.subarray(i,i+3e6);for(let j=0;j<p.length;j+=32768)s+=String.fromCharCode.apply(null,p.subarray(j,j+32768));await window.__frame(btoa(s))}
  return {secs:total,peak,said}
}
