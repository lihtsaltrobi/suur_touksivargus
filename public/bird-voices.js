// B2101: what each watched bird says, made from plain tones and noise like the other calls (ambience-voices.js): no recordings. Every
// function takes the audio context, where to play, noise, the start and a random source, and returns when it ends. A bird book's reader
// finds a corncrake or a nightingale by ear long before by eye. `every`: seconds between two calls of one flock, about; far: metres to hear it; loud: brings
// up the ones made of knocks, 1 when left out.
import {tone,tap,songs,gull,crow,owl,woodpecker} from './ambience-voices.js'

function through(ctx,out,hz,q,type='bandpass'){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(out);return f}
// n notes [from, to, seconds, gap after], r of them a little off each time.
const notes=(ctx,out,t,r,list,v=.4,type='sine',attack=.012)=>{let at=t;for(const [a,b,d,gap=0] of list){const k=.98+r()*.04;tone(ctx,out,at,d,a*k,b*k,v,type,Math.min(attack,d/3));at+=d+gap}return at}
const honk=(ctx,out,t,r,lo,hi,d,n,gap,hz=1000)=>{const f=through(ctx,out,hz,1.4);let at=t;for(let i=0;i<n;i++){const k=.95+r()*.1;tone(ctx,f,at,d,lo*k,hi*k,.7,'sawtooth',.03);at+=d+gap*(.8+r()*.4)}return at}
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i))
export const voices={
  vares:{every:14,far:120,play:(c,o,n,t,r)=>crow(c,o,t,r)},
  harakas:{every:13,far:110,loud:1.8,play:(c,o,n,t,r)=>{const f=through(c,o,2300,2);let at=t;for(let i=0,m=6+Math.floor(r()*6);i<m;i++){tap(c,f,n,at,.05,2300,2,1);tone(c,f,at,.05,1500,1200,.5,'sawtooth');at+=.095}return at}},
  tuvi:{every:15,far:40,play:(c,o,n,t,r)=>notes(c,o,t,r,[[270,330,.22,.05],[330,290,.3,.07],[290,340,.16,.03],[330,270,.42]],.35,'sine',.05)},
  kajakas:{every:12,far:160,play:(c,o,n,t,r)=>gull(c,o,t,r)},
  part:{every:14,far:90,play:(c,o,n,t,r)=>honk(c,o,t,r,430,330,.13,3+Math.floor(r()*4),.09,1100)},
  luik:{every:30,far:60,loud:1.5,play:(c,o,n,t,r)=>{const f=through(c,o,700,1.2);tap(c,f,n,t,.5,600,1,.8);tone(c,f,t+.1,.4,210,170,.4,'sawtooth',.1);return t+.6}},
  toonekurg:{every:24,far:140,loud:4,play:(c,o,n,t,r)=>{let at=t;for(let i=0;i<26;i++){tap(c,o,n,at,.03,1500-Math.abs(13-i)*18,5,.9);at+=.085-Math.min(.03,i*.003)}return at}},
  kurg:{every:18,far:300,play:(c,o,n,t,r)=>{const f=through(c,o,1100,1.1);let at=t;for(let i=0;i<2+r()*2;i++){tone(c,f,at,.5,680,900,.55,'sawtooth',.03);tone(c,f,at+.08,.42,1010,1340,.3,'square',.05);at+=.72}return at}},
  merikotkas:{every:26,far:260,play:(c,o,n,t,r)=>notes(c,through(c,o,1500,.8),t,r,times(7,i=>[1500-i*50,1050-i*30,.12,.07]),.5,'triangle')},
  leevike:{every:11,far:50,play:(c,o,n,t,r)=>notes(c,o,t,r,[[2250,1950,.26,.5],[2250,1950,.26]],.3,'sine',.05)},
  kakk:{every:20,far:260,play:(c,o,n,t,r)=>{const at=notes(c,o,t,r,[[320,300,.34,.9]],.5,'sine',.07);return notes(c,o,at,r,[[330,320,.16,.09],[340,325,.18,.12],[330,285,.5]],.5,'sine',.05)}},
  suitsupaasuke:{every:7,far:60,play:(c,o,n,t,r)=>{let at=notes(c,o,t,r,times(9+Math.floor(r()*6),()=>{const f=3400+r()*2400;return [f,f*(.8+r()*.45),.05+r()*.04,.02]}),.22);for(let i=0;i<8;i++){tap(c,o,n,at,.02,3800,8,.3);at+=.028}return at}},
  kaljukotkas:{every:30,far:260,play:(c,o,n,t,r)=>notes(c,o,t,r,[[2100,1500,.3,.25],[2000,1450,.28,.3],[1950,1400,.3]],.3,'triangle',.03)},
  jaalind:{every:12,far:90,play:(c,o,n,t,r)=>notes(c,o,t,r,[[7200,6400,.13,.09],[7000,6300,.12,.12],[7100,6300,.14]],.3)},
  // "Crex crex", like a comb drawn over a matchbox, on and on through the night.
  rukkiraak:{every:3,far:220,loud:3.2,play:(c,o,n,t,r)=>{let at=t;for(let k=0;k<2;k++){for(let i=0;i<13;i++)tap(c,o,n,at+i*.014,.012,3600,3,1);at+=.42}return at}},
  rasvatihane:{every:8,far:70,play:(c,o,n,t,r)=>songs.tit(c,o,t,r)},
  koduvarblane:{every:5,far:45,play:(c,o,n,t,r)=>songs.sparrow(c,o,t,r)},
  // A starling: a whistle sliding down, clicks, and somebody else's tune.
  kuldnokk:{every:9,far:80,play:(c,o,n,t,r)=>{let at=notes(c,o,t,r,[[4200,1900,.5,.1]],.28);for(let i=0;i<9;i++){tap(c,o,n,at,.02,2600+r()*1500,9,.5);at+=.05}return r()<.4?notes(c,o,at+.05,r,[[1900,2500,.12,.06],[1900,2500,.12,.06],[2500,1700,.3]],.25):notes(c,o,at,r,times(6,()=>{const f=2000+r()*2600;return [f,f*.8,.07,.03]}),.2)}},
  mustrastas:{every:9,far:120,play:(c,o,n,t,r)=>songs.blackbird(c,o,t,r)},
  kirjurahn:{every:12,far:200,loud:3,play:(c,o,n,t,r)=>r()<.65?woodpecker(c,o,n,t,r):notes(c,through(c,o,2400,2),t,r,[[2700,2100,.05]],.3,'sawtooth')},
  hallhaigur:{every:28,far:140,play:(c,o,n,t,r)=>{const f=through(c,o,850,1.8);tone(c,f,t,.34,420,300,.9,'sawtooth',.02);tap(c,f,n,t,.3,900,1.5,.6);return t+.4}},
  laululuik:{every:11,far:300,play:(c,o,n,t,r)=>{const f=through(c,o,900,.9);let at=t;for(let i=0;i<2+Math.floor(r()*3);i++){const a=520+r()*60;tone(c,f,at,.24,a,a*1.04,.6,'square',.03);tone(c,f,at+.2,.3,a*1.22,a*1.2,.5,'square',.03);at+=.62}return at}},
  // "A-auli", the bird saying its own name.
  aul:{every:7,far:220,play:(c,o,n,t,r)=>{const f=through(c,o,1100,1);let at=notes(c,f,t,r,[[560,560,.11,.05],[600,860,.3,.02],[860,620,.24,.2]],.6,'square',.02);return r()<.5?notes(c,f,at,r,[[560,560,.11,.05],[600,860,.3,.02],[860,620,.24]],.5,'square',.02):at}},
  kiivitaja:{every:9,far:160,play:(c,o,n,t,r)=>notes(c,o,t,r,[[1500,1350,.22,.03],[1700,3100,.2,.2],[1500,1400,.16,.02],[1700,3300,.22]],.35,'triangle',.02)},
  // The capercaillie's quiet clicks run together, a cork pops, then the grinding.
  metsis:{every:12,far:70,loud:1.6,play:(c,o,n,t,r)=>{let at=t,g=.42;for(let i=0;i<13;i++){tap(c,o,n,at,.03,1700,7,.8);tap(c,o,n,at+.045,.02,2300,7,.5);at+=g;g=Math.max(.07,g*.82)}tone(c,o,at,.05,500,1500,.7);at+=.1;for(let i=0;i<16;i++){tap(c,o,n,at,.05,3500+r()*1200,3,.35);at+=.075}return at}},
  // Black grouse: a bubbling far over the bog, and a hiss.
  teder:{every:8,far:320,play:(c,o,n,t,r)=>{const at=notes(c,o,t,r,times(16,i=>{const f=[430,520,470,600][i%4];return [f,f*1.12,.085,.03]}),.42,'sine',.02);if(r()<.4){tap(c,o,n,at+.2,.6,2400,1,.6);return at+.8}return at}},
  kassikakk:{every:14,far:420,loud:0.6,play:(c,o,n,t,r)=>notes(c,o,t,r,[[285,225,.55]],.75,'sine',.09)},
  siidisaba:{every:5,far:60,play:(c,o,n,t,r)=>{const f=6300+r()*400;let at=t;for(let i=0;i<14;i++){tone(c,o,at,.03,f,f*.985,.2);at+=.034}return at}},
  valgeposklagle:{every:4,far:260,play:(c,o,n,t,r)=>honk(c,o,t,r,560,430,.09,4+Math.floor(r()*5),.11,1400)},
  // The thrush nightingale: a few slow whistles, then the knocking and the rattle.
  oobik:{every:6,far:240,play:(c,o,n,t,r)=>{let at=notes(c,o,t,r,times(3+Math.floor(r()*2),()=>[1900,2350,.16,.13]),.42,'sine',.03);const f=1400+r()*900,m=5+Math.floor(r()*4);at=notes(c,o,at+.05,r,times(m,i=>i%2?[f*1.5,f*1.35,.07,.04]:[f,f*.8,.09,.05]),.5);for(let i=0;i<12;i++){tap(c,o,n,at,.025,2600,5,.8);tone(c,o,at,.025,2700,2200,.25);at+=.042}return notes(c,o,at,r,[[3300,2900,.1]],.35)}}
}
