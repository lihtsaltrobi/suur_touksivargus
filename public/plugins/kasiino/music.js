// B2084: the casino's own sound, on the server's clock: a slow record for the hall, four songs for the stage (bar-music.js song()), and the hum of a
// full room with chips and machines now and then. Nothing is loaded; it all goes through the music's or the effects' loudness.
import {song} from '../../bar-music.js'
import {audio} from '../../sound.js'

const on=(s,...l)=>l.includes(s)
export const songs={
  saal:song(84,'C Am Dm G Em Am F G','-:8 e4:2 g4:2 b4:4 a4:12 -:4 -:4 f4:4 a4:4 c5:4 b4:12 -:4 -:8 g4:2 b4:2 d5:4 c5:12 -:4 a4:4 c5:4 a4:4 g4:4 f4:4 d4:12',{v:'keys',g:.05,every:2,beat:(s,c,bar)=>[...on(s,0,8)?[{v:'bass',n:(s?c.r+7:c.r)-(c.r>45?12:0),d:4,g:.13}]:[],...on(s,4,12)?[{v:'hat',g:.035}]:[],...on(s,6,14)?[{v:'hat',g:.02}]:[],...on(s,3,10)&&bar%2?[{v:'keys',n:c.n,g:.028}]:[],...s===0?[{v:'pad',n:c.n,d:16,g:.022}]:[]]}),
  toru:song(88,'F Dm G C F Am G C','a4:4 c5:4 f5:6 e5:2 d5:12 -:4 g4:4 b4:4 d5:6 c5:2 e5:12 -:4 a4:4 c5:4 f5:4 a5:4 g5:8 e5:8 d5:4 b4:4 g4:4 b4:4 c5:12 -:4',{g:.11,beat:(s,c)=>[...on(s,0,8)?[{v:'bass',n:c.r-(c.r>45?12:0),d:4,g:.15}]:[],...on(s,4,12)?[{v:'keys',n:c.n,g:.05},{v:'hat',g:.04}]:[],...on(s,7,15)?[{v:'keys',n:c.n[1],g:.03}]:[]]}),
  valss:song(126,'C C G G Am Am F G','e5:8 g5:4 e5:4 c5:12 -:4 d5:8 b4:4 g4:4 b4:12 -:4 c5:8 e5:4 c5:4 a4:12 -:4 a4:4 c5:4 b4:4 a4:4 g4:12 -:4',{g:.1,beat:(s,c)=>[...on(s,0)?[{v:'bass',n:c.r-(c.r>45?12:0),d:5,g:.17}]:[],...on(s,5,10)?[{v:'keys',n:c.n,g:.05}]:[]]}),
  kuld:song(72,'Am F C G Dm Am E Am','a4:6 b4:2 c5:4 e5:4 d5:4 c5:4 a4:8 g4:6 a4:2 c5:4 e5:4 d5:12 -:4 f5:6 e5:2 d5:4 a4:4 c5:8 e5:8 b4:6 c5:2 b4:4 g#4:4 a4:12 -:4',{g:.12,beat:(s,c)=>[...s%4===0?[{v:'keys',n:s%8?c.n:c.r,g:.055}]:[],...s===0?[{v:'pad',n:c.n,d:16,g:.03},{v:'bass',n:c.r-(c.r>45?12:0),d:8,g:.14}]:[]]}),
  viimane:song(104,'G Em C D G Em Am D','d5:2 b4:2 g4:4 b4:4 d5:4 e5:8 g5:4 e5:4 c5:2 e5:2 g5:4 e5:4 c5:4 d5:12 -:4 d5:2 b4:2 g4:4 b4:4 d5:4 g5:8 e5:8 c5:4 a4:4 e5:4 c5:4 a4:6 b4:2 d5:4 -:4',{g:.1,beat:(s,c)=>[...on(s,0,8)?[{v:'bass',n:(s?c.r+7:c.r)-(c.r>45?12:0),d:3,g:.17}]:[],...on(s,4,12)?[{v:'keys',n:c.n,g:.055},{v:'snare',g:.04}]:[],...s%4===2?[{v:'hat',g:.045}]:[]]})
}
export const setSongs=['toru','valss','kuld','viimane']
const q={song:null,key:'',step:0,from:0,events:null}
// The track for stageBus.play: the record starts anew every hour, a song with its set.
export function trackOf(key,from){const s=songs[key];if(q.song!==s||q.from!==from){q.song=s;q.key='kasiino-'+key+from;q.step=s.step;q.from=from;q.events=s.events}return q}

// ---- The hum of the hall: two bands of noise that swell, the size of a crowd; chips and the machines' little tunes by the clock.
let hum=null,last=-1
export function room(level,t){
  const a=audio();if(!a||level<=0)return hush()
  const {ctx,master}=a;if(hum&&hum.ctx!==ctx)hum=null
  if(!hum)try{
    const len=ctx.sampleRate*4,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);let b=0;for(let i=0;i<len;i++){b=b*.97+(Math.random()*2-1)*.03;d[i]=b*5*(.65+.35*Math.sin(i/len*Math.PI*2*7)*Math.sin(i/len*Math.PI*2*3))}
    const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buf;src.loop=true;f.type='bandpass';f.frequency.value=430;f.Q.value=.6;g.gain.value=0;src.connect(f);f.connect(g);g.connect(master);src.start();hum={ctx,src,g,f,master}
  }catch{return}
  hum.g.gain.setTargetAtTime(.075*level,ctx.currentTime,.4)
  const n=Math.floor(t*2.5);if(n===last)return;last=n;const r=(n*7919%1009)/1009
  const note=(type,hz,at,long,v)=>{const o=ctx.createOscillator(),g=ctx.createGain(),T=ctx.currentTime+at;o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(v*level,T);g.gain.exponentialRampToValueAtTime(.0001,T+long);o.connect(g);g.connect(hum.master);o.start(T);o.stop(T+long+.02);o.onended=()=>g.disconnect()}
  if(r<.34)for(let i=0;i<2+n%3;i++)note('triangle',2900+((n*37+i*211)%900),i*.055,.045,.012)
  else if(r>.93)for(const [i,k] of [0,4,7,12].entries())note('square',[523,587,659,698][n%4]*2**(k/12),i*.09,.1,.0035)
}
export function hush(){if(!hum)return;const h=hum;hum=null;try{h.g.gain.setTargetAtTime(0,h.ctx.currentTime,.1);h.src.stop(h.ctx.currentTime+.6);h.src.onended=()=>h.g.disconnect()}catch{}}
