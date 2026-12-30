// B2103: what each watched mammal says, made like the birds' calls (bird-voices.js) from tones and noise: no recordings. In the seasons
// without snow this is what leads one to it. every: seconds between two calls about a place; far: metres to hear it; loud: brings up the
// ones made of noise; alarm: what one says that runs off.
import {tone,tap} from './ambience-voices.js'

function through(ctx,out,hz,q,type='bandpass'){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(out);return f}
// n grunts: low, rough, a breath in each.
const grunts=(c,o,n,t,r,lo,hi,d,many,gap,hz=420)=>{const f=through(c,o,hz,1.1);let at=t;for(let i=0;i<many;i++){const k=.92+r()*.16;tone(c,f,at,d,hi*k,lo*k,.85,'sawtooth',.02);tap(c,f,n,at,d,hz*1.4,1.2,.4);at+=d+gap*(.7+r()*.6)}return at}
const barks=(c,o,n,t,r,hz,base,d,many,gap)=>{const f=through(c,o,hz,1.4);let at=t;for(let i=0;i<many;i++){const k=.95+r()*.1;tone(c,f,at,d,base*1.5*k,base*k,.95,'sawtooth',.01);tap(c,f,n,at,d*.8,hz*1.3,1.6,.5);at+=d+gap*(.8+r()*.4)}return at}
const rustle=(c,o,n,t,r,many,hz=2600,gap=.12)=>{let at=t;for(let i=0;i<many;i++){tap(c,o,n,at,.05+r()*.07,hz*(.7+r()*.7),1.2,.35+r()*.35);at+=gap*(.5+r()*1.2)}return at}
const whistle=(c,o,t,r,list,v=.35)=>{let at=t;for(const [a,b,d,gap=.05] of list){const k=.98+r()*.04;tone(c,o,at,d,a*k,b*k,v,'sine',.02);at+=d+gap}return at}
const howl=(c,o,t,f,d,v=.5)=>{const g=through(c,o,900,.6,'lowpass');tone(c,g,t,d*.22,f*.62,f,v,'triangle',.1);tone(c,g,t+d*.20,d*.5,f,f*1.04,v,'triangle',.05);tone(c,g,t+d*.68,d*.34,f*1.04,f*.66,v*.8,'triangle',.05);return t+d}
const splash=(c,o,n,t,v=1)=>{tap(c,o,n,t,.05,420,1,v);tap(c,o,n,t+.02,.5,1500,.6,v*.7);return t+.6}
export const voices={
  // An elk: a nasal moan, low.
  poder:{every:16,far:220,loud:2,play:(c,o,n,t,r)=>{const f=through(c,o,520,1.6);tone(c,f,t,.75,190,250,.9,'sawtooth',.12);tone(c,f,t+.7,.55,250,170,.8,'sawtooth',.05);return t+1.3},alarm:(c,o,n,t,r)=>grunts(c,o,n,t,r,90,150,.16,3,.12)},
  metskits:{every:17,far:220,loud:1.6,play:(c,o,n,t,r)=>barks(c,o,n,t,r,820,330,.2,1+Math.floor(r()*3),.75),alarm:(c,o,n,t,r)=>barks(c,o,n,t,r,860,350,.18,4,.35)},
  // A stag's roar; a short cough of alarm.
  punahirv:{every:15,far:300,loud:2,play:(c,o,n,t,r)=>{const f=through(c,o,480,1.1);tone(c,f,t,1.5,130,175,.95,'sawtooth',.2);tap(c,f,n,t,1.4,500,.8,.35);tone(c,f,t+1.7,.45,170,120,.8,'sawtooth',.03);tone(c,f,t+2.3,.35,160,115,.7,'sawtooth',.03);return t+2.7},alarm:(c,o,n,t,r)=>barks(c,o,n,t,r,600,220,.22,2,.5)},
  metssiga:{every:9,far:130,loud:2.2,play:(c,o,n,t,r)=>grunts(c,o,n,t,r,75,125,.13,3+Math.floor(r()*4),.13),alarm:(c,o,n,t,r)=>{const f=through(c,o,1500,1);tone(c,f,t,.5,700,1200,.6,'sawtooth',.03);return grunts(c,o,n,t+.5,r,80,140,.1,3,.07)}},
  karu:{every:15,far:180,loud:2.6,play:(c,o,n,t,r)=>{const f=through(c,o,340,.9);tone(c,f,t,1.1,72,95,.95,'sawtooth',.2);tap(c,f,n,t,1,300,.7,.7);return rustle(c,o,n,t+1.3,r,5,900,.18)},alarm:(c,o,n,t,r)=>grunts(c,o,n,t,r,60,95,.3,3,.12,320)},
  hunt:{every:24,far:300,loud:1.8,play:(c,o,n,t,r)=>{const f=330+r()*60;howl(c,o,t,f,3.2,.55);howl(c,o,t+1.1,f*1.27,2.8,.4);return howl(c,o,t+2.2,f*.84,3,.35)},alarm:(c,o,n,t,r)=>barks(c,o,n,t,r,620,210,.12,2,.3)},
  // A fox's thin hoarse bark, three in a row.
  rebane:{every:14,far:200,loud:1.8,play:(c,o,n,t,r)=>barks(c,o,n,t,r,1500,620,.13,3,.2),alarm:(c,o,n,t,r)=>barks(c,o,n,t,r,1700,800,.2,1,.1)},
  kahrik:{every:11,far:90,loud:2,play:(c,o,n,t,r)=>r()<.5?whistle(c,o,t,r,[[900,700,.4,.12],[950,680,.45]],.3):grunts(c,o,n,t,r,150,220,.1,4,.09,700)},
  ilves:{every:18,far:220,loud:1.8,play:(c,o,n,t,r)=>{const f=through(c,o,980,1.6);let at=t;for(let i=0;i<3;i++){tone(c,f,at,.4,420,640,.9,'sawtooth',.06);tone(c,f,at+.36,.3,640,360,.7,'sawtooth',.03);at+=1.05}return at},alarm:(c,o,n,t,r)=>{tap(c,o,n,t,.6,2600,.8,.9);return t+.6}},
  mager:{every:10,far:80,loud:2.4,play:(c,o,n,t,r)=>{const at=grunts(c,o,n,t,r,85,130,.09,5,.06,380);return rustle(c,o,n,at+.2,r,7,1600,.13)}},
  nugis:{every:13,far:80,loud:2,play:(c,o,n,t,r)=>{const f=through(c,o,1900,1.8);let at=t;for(let i=0;i<5;i++){tone(c,f,at,.06,1100,800,.8,'sawtooth');at+=.13}return rustle(c,o,n,at+.1,r,4,3000)}},
  // A beaver gnaws; it slaps the water when it goes.
  kobras:{every:8,far:90,loud:3,play:(c,o,n,t,r)=>{let at=t;for(let i=0;i<14;i++){tap(c,o,n,at,.035,1700+r()*500,5,.8);at+=.085}return at},alarm:(c,o,n,t)=>{tap(c,o,n,t,.09,230,.8,1);return splash(c,o,n,t+.01,1)}},
  saarmas:{every:10,far:120,loud:1.4,play:(c,o,n,t,r)=>whistle(c,o,t,r,[[3300,3700,.24,.4],[3300,3750,.26]],.35),alarm:(c,o,n,t)=>splash(c,o,n,t,.7)},
  orav:{every:8,far:70,loud:2.4,play:(c,o,n,t,r)=>{const f=through(c,o,2400,1.6);let at=t;for(let i=0,m=5+Math.floor(r()*5);i<m;i++){tone(c,f,at,.045,2100,1500,.8,'sawtooth',.004);tap(c,f,n,at,.03,2600,3,.6);at+=.12+r()*.05}return at},alarm:(c,o,n,t,r)=>rustle(c,o,n,t,r,8,3200,.05)},
  // A hare says next to nothing: it drums with its hind feet and the grass rustles.
  halljanes:{every:9,far:60,loud:4,play:(c,o,n,t,r)=>{let at=t;for(let i=0;i<4;i++){tap(c,o,n,at,.07,130,1.2,1);at+=.14}return rustle(c,o,n,at+.1,r,6,3000,.1)}},
  valgejanes:{every:9,far:60,loud:4,play:(c,o,n,t,r)=>{let at=t;for(let i=0;i<3;i++){tap(c,o,n,at,.07,150,1.2,1);at+=.16}return rustle(c,o,n,at+.1,r,6,2700,.1)}},
  siil:{every:6,far:32,loud:3,play:(c,o,n,t,r)=>{let at=t;for(let i=0;i<6;i++){tap(c,o,n,at,.09,1100+(i%2)*350,1.6,.8);at+=.15+r()*.06}return rustle(c,o,n,at,r,7,3400,.09)},alarm:(c,o,n,t)=>{tap(c,o,n,t,.22,1500,1,1);return t+.25}},
  lendorav:{every:8,far:60,loud:1.2,play:(c,o,n,t,r)=>whistle(c,o,t,r,[[4600,5400,.12,.2],[4700,5500,.12,.3],[4600,5300,.16]],.3)},
  // A grey seal sings, long and sad.
  hallhuljes:{every:14,far:260,loud:1.5,play:(c,o,n,t,r)=>{const f=through(c,o,620,.9);tone(c,f,t,1.3,260,390,.6,'triangle',.25);tone(c,f,t+1.2,1.2,390,240,.6,'triangle',.1);return t+2.5},alarm:(c,o,n,t)=>splash(c,o,n,t,1)},
  viiger:{every:12,far:180,loud:1.8,play:(c,o,n,t,r)=>grunts(c,o,n,t,r,170,300,.18,2+Math.floor(r()*2),.22,650),alarm:(c,o,n,t)=>splash(c,o,n,t,.8)},
  // Its clicks are too high for an ear; these are as a bat box makes them.
  lendlane:{every:4,far:45,loud:3,play:(c,o,n,t,r)=>{let at=t;for(let i=0;i<14;i++){tap(c,o,n,at,.012,5200-i*60,6,.9);at+=Math.max(.018,.085-i*.005)}return at}}
}
