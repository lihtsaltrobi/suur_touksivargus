// B2232: what a sick car sounds like: eight sounds made of a few tones and noise, one to a kind (repair-lines.js sounds), over an engine that idles.
// play(k): k of sounds, 'vaikus': only the engine, as it should be. An electric car hums instead. Nothing is loaded and nothing is left behind.
import {audio} from './sound.js'
const LONG=2.6
let noise=null,until=0
function hiss(ctx){
  if(noise?.sampleRate===ctx.sampleRate)return noise
  const n=ctx.sampleRate,b=noise=ctx.createBuffer(1,n,n),d=b.getChannelData(0);let s=7;for(let i=0;i<n;i++){s=Math.imul(s,1103515245)+12345|0;d[i]=((s>>>16)&32767)/16384-1}return b
}
export function play(k,ev=false){
  const a=audio();if(!a||performance.now()<until)return false
  until=performance.now()+LONG*1000
  try{
    const {ctx,master}=a,t=ctx.currentTime+.03,out=ctx.createGain();out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(.5,t+.15);out.gain.setValueAtTime(.5,t+LONG-.4);out.gain.linearRampToValueAtTime(0,t+LONG);out.connect(master)
    const tone=(type,f,g,from=0,long=LONG)=>{const o=ctx.createOscillator(),v=ctx.createGain();o.type=type;o.frequency.value=f;v.gain.value=g;o.connect(v);v.connect(out);o.start(t+from);o.stop(t+from+long);return {o,v:v.gain,f:o.frequency}}
    const rush=(type,f,q,g)=>{const s=ctx.createBufferSource(),l=ctx.createBiquadFilter(),v=ctx.createGain();s.buffer=hiss(ctx);s.loop=true;l.type=type;l.frequency.value=f;l.Q.value=q;v.gain.value=g;s.connect(l);l.connect(v);v.connect(out);s.start(t);s.stop(t+LONG);return {v:v.gain,f:l.frequency}}
    const knock=(v,at,g,long)=>{v.setValueAtTime(g,t+at);v.exponentialRampToValueAtTime(.0008,t+at+long)}
    if(ev)tone('sine',118,.1);else{const e=tone('sawtooth',34,.13),l=tone('triangle',68,.12);for(let i=0;i<LONG*12;i++){e.v.setValueAtTime(i%2?.13:.09,t+i/12);l.v.setValueAtTime(i%2?.08:.12,t+i/12)}}
    if(k==='kriuks'){const s=tone('sawtooth',1750,0),u=tone('sine',3480,0);for(let i=0;i<3;i++){const at=.35+i*.72;for(const [q,g] of [[s,.07],[u,.05]]){q.v.setValueAtTime(0,t+at);q.v.linearRampToValueAtTime(g,t+at+.08);q.v.linearRampToValueAtTime(0,t+at+.45)}s.f.setValueAtTime(1600,t+at);s.f.linearRampToValueAtTime(2150,t+at+.4)}}
    if(k==='umin'){const s=tone('triangle',150,.2);s.f.linearRampToValueAtTime(235,t+LONG);const u=tone('sine',302,.12);u.f.linearRampToValueAtTime(466,t+LONG)}
    if(k==='kolks')for(let i=0;i<4;i++){const s=tone('sine',150,0,0,LONG);knock(s.v,.3+i*.55+(i%2)*.09,.7,.16);s.f.setValueAtTime(170,t+.3+i*.55);s.f.exponentialRampToValueAtTime(60,t+.5+i*.55)}
    if(k==='porin'){const s=rush('lowpass',190,3,0),u=tone('square',46,.06);for(let i=0;i<LONG*23;i++)s.v.setValueAtTime(i%2?.7:.15,t+i/23);u.f.setValueAtTime(43,t)}
    if(k==='koha'){const s=rush('bandpass',420,1.2,0);for(const at of [.3,.52,1.25,1.45,1.62])knock(s.v,at,.9,.15)}
    if(k==='tiks'){const s=rush('highpass',2600,1,0);for(let i=0;i<12;i++)knock(s.v,.25+i*.18,.45,.028)}
    if(k==='krabin'){const s=rush('bandpass',3100,2,0);for(let i=0;i<38;i++)s.v.setValueAtTime(((i*37)%11)/11>.45?.28:.02,t+.2+i*.06)}
    if(k==='mulin')for(let i=0;i<9;i++){const at=.2+i*.25+((i*7)%4)*.03,s=tone('sine',260,0);s.v.setValueAtTime(0,t+at);s.v.linearRampToValueAtTime(.24,t+at+.03);s.v.linearRampToValueAtTime(0,t+at+.13);s.f.setValueAtTime(240+(i*53)%160,t+at);s.f.exponentialRampToValueAtTime(620+(i*53)%160,t+at+.12)}
  }catch{return false}
  return true
}
