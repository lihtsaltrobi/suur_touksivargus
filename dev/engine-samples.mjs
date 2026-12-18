// B1611: listen to the engine voices without a browser. The same model as sound.js (engine-voices-rules.js: the
// cycle wave, the body resonance, the layers by revs and load; engine-rules.js: rasp, lope, loudness) rendered
// offline into WAV files: idle 3 s, rev up 3 s at full throttle, lift off
// (a sporty exhaust pops) and cruise 3 s. Prints each sample's spectral peak and
// centroid by part and the firing pitch, so the kinds can be told apart by numbers too.
// node dev/engine-samples.mjs [out dir, default .samples] [type ...]   (types of engine-voices-rules.js)
import {writeFileSync,mkdirSync} from 'node:fs'
import {voiceOf,wave,layers} from '../public/engine-voices-rules.js'
import {rasp,lope,brightness,backfires} from '../public/engine-rules.js'

const RATE=44100
const args=process.argv.slice(2),out=args[0]&&!/^[A-Z]/.test(args[0])?args.shift():'.samples'
const samples=args.length?args.map(t=>[t,t]):[['v8','Sport'],['i4','Car'],['diesel','SUV'],['diesel-truck','Truck'],['tractor','Tractor'],
  ['single','Quad'],['twostroke','Moto'],['electric','Electric'],['e-scooter','Bolt']]

// A table of one period from a Fourier series, peak-normalised as WebAudio's createPeriodicWave does.
function table({real,imag},size=4096){
  const t=new Float64Array(size)
  for(let k=1;k<real.length;k++)if(real[k]||imag[k])for(let n=0;n<size;n++){const ph=2*Math.PI*k*n/size;t[n]+=real[k]*Math.cos(ph)+imag[k]*Math.sin(ph)}
  let peak=0;for(const x of t)peak=Math.max(peak,Math.abs(x))
  if(peak)for(let n=0;n<size;n++)t[n]/=peak
  return t
}
const read=(t,ph)=>{const x=ph*t.length,i=Math.floor(x),f=x-i;return t[i%t.length]*(1-f)+t[(i+1)%t.length]*f}
// RBJ biquads, as BiquadFilterNode.
function biquad(){
  let b0=1,b1=0,b2=0,a1=0,a2=0,x1=0,x2=0,y1=0,y2=0
  const set=(type,f,q,db=0)=>{
    const w=2*Math.PI*Math.min(f,RATE*.45)/RATE,c=Math.cos(w),s=Math.sin(w),al=s/(2*Math.max(q,.0001)),A=10**(db/40)
    let n0,n1,n2,d0,d1,d2
    if(type==='lowpass'){n0=(1-c)/2;n1=1-c;n2=(1-c)/2;d0=1+al;d1=-2*c;d2=1-al}
    else if(type==='bandpass'){n0=al;n1=0;n2=-al;d0=1+al;d1=-2*c;d2=1-al}
    else if(type==='peaking'){n0=1+al*A;n1=-2*c;n2=1-al*A;d0=1+al/A;d1=-2*c;d2=1-al/A}
    else{// highshelf, slope 1
      const sq=2*Math.sqrt(A)*Math.sin(w)/2*Math.SQRT2
      n0=A*((A+1)+(A-1)*c+sq);n1=-2*A*((A-1)+(A+1)*c);n2=A*((A+1)+(A-1)*c-sq);d0=(A+1)-(A-1)*c+sq;d1=2*((A-1)-(A+1)*c);d2=(A+1)-(A-1)*c-sq}
    b0=n0/d0;b1=n1/d0;b2=n2/d0;a1=d1/d0;a2=d2/d0
  }
  const run=x=>{const y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;return y}
  return {set,run}
}
// The plan: revs and load over time.
function plan(t,v){
  if(t<3)return v.electric?{revs:.05,load:.2}:{revs:0,load:0}
  if(t<6)return {revs:(t-3)/3,load:1}
  if(t<6.4)return {revs:.5,load:0}
  return {revs:.5,load:.35}
}
export function render(type,seconds=9){
  const v=voiceOf(type),n=Math.round(seconds*RATE),y=new Float32Array(n)
  const tone=table(wave(type)),knock=v.electric?null:table(wave(type,'knock')),whine=table(wave('Bolt'))
  let knockMean=0;if(knock){for(const x of knock)knockMean+=x;knockMean/=knock.length}
  const lp=biquad(),body=biquad(),edge=biquad(),intake=biquad(),clat=biquad(),shelf=biquad()
  shelf.set('highshelf',4000,.707,-5)
  let ph=0,ph2=0,phR=0,phT=0,phW=0,phI=0,phL=0,phK=0,r=0,l=0,L=null,g=0,popAt=-1,pops=[]
  const k=1-Math.exp(-1/(RATE*.06))
  for(let i=0;i<n;i++){
    const t=i/RATE
    if(i%64===0){
      const want=plan(t,v)
      const before=l
      r+=(want.revs-r)*(1-Math.exp(-64/(RATE*.08)));l+=(want.load-l)*(1-Math.exp(-64/(RATE*.05)))
      L=layers(v,r,l)
      const target=v.electric?(.25+.75*r)*(.85+.15*l):(.3+.7*r)*(.7+.3*l)
      g=target
      if(!v.electric){
        lp.set('lowpass',brightness(v,r,l),1.6);body.set('peaking',L.body.hz,L.body.q,L.body.db)
        edge.set('bandpass',brightness(v,r,l)*1.5,1.2);intake.set('bandpass',L.intake.hz,1)
      }
      clat.set('bandpass',L.clatter.hz,1.2)
      // Lifting off at high revs pops in a sporty exhaust (sound.js backfire).
      if(backfires(type,r,before,l)&&popAt<0){popAt=t;pops=[0,.09,.2].map(d=>t+.05+d)}
    }
    let s=0
    if(!v.electric){
      const cyc=L.cycle
      ph=(ph+cyc/RATE)%1;ph2=(ph2+cyc*1.003/RATE)%1
      let x=read(tone,ph)+.35*read(tone,ph2)
      x=body.run(lp.run(x))*L.tone
      phR=(phR+L.firing*2/RATE)%1
      const saw=2*phR-1,ra=rasp(v,r,l)
      x+=edge.run(saw)*(ra+L.mech)
      x+=intake.run(Math.random()*2-1)*L.intake.level
      if(L.clatter.level){phK=(phK+cyc/RATE)%1;x+=clat.run(Math.random()*2-1)*(read(knock,phK)-knockMean)*L.clatter.level}
      if(L.turbo.level){phT=(phT+L.turbo.hz/RATE)%1;x+=Math.sin(2*Math.PI*phT)*L.turbo.level}
      // The lope: a wobble at the cycle rate, deeper at idle.
      const depth=lope(v,r)*v.lope
      phL=(phL+Math.max(4,cyc)/RATE)%1;x*=1+depth*Math.sin(2*Math.PI*phL)
      s=x
    }else{
      phW=(phW+L.whine.hz/RATE)%1;phI=(phI+L.inverter.hz/RATE)%1
      s=read(whine,phW)*L.whine.level+Math.sin(2*Math.PI*phI)*L.inverter.level
      if(L.clatter.level){phK=(phK+L.clatter.rate/RATE)%1;s+=clat.run(Math.random()*2-1)*(phK<.08?1:0)*L.clatter.level}
    }
    for(const at of pops)if(t>=at&&t<at+.05)s+=(Math.random()*2-1)*.8*Math.exp(-(t-at)/.012)
    y[i]=shelf.run(s*g)
  }
  // Fade in and out, then peak-normalise to -1 dBFS.
  let peak=0
  for(let i=0;i<n;i++){const f=Math.min(1,i/(RATE*.05),(n-i)/(RATE*.05));y[i]*=f;peak=Math.max(peak,Math.abs(y[i]))}
  if(peak)for(let i=0;i<n;i++)y[i]*=.89/peak
  return y
}
function wav(y){
  const b=Buffer.alloc(44+y.length*2)
  b.write('RIFF',0);b.writeUInt32LE(36+y.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22)
  b.writeUInt32LE(RATE,24);b.writeUInt32LE(RATE*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(y.length*2,40)
  for(let i=0;i<y.length;i++)b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,y[i]))*32767),44+i*2)
  return b
}
// Magnitude spectrum of 2^15 samples from `start` (Hann window): the peak (20 Hz to 5 kHz) and the centroid.
function spectrum(y,start){
  const N=1<<15,re=new Float64Array(N),im=new Float64Array(N)
  for(let i=0;i<N;i++)re[i]=(y[start+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/(N-1)))
  for(let i=1,j=0;i<N;i++){let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
  for(let len=2;len<=N;len<<=1){
    const a=-2*Math.PI/len
    for(let i=0;i<N;i+=len)for(let j=0;j<len/2;j++){
      const c=Math.cos(a*j),s=Math.sin(a*j),u=i+j,v=u+len/2,tr=re[v]*c-im[v]*s,ti=re[v]*s+im[v]*c
      re[v]=re[u]-tr;im[v]=im[u]-ti;re[u]+=tr;im[u]+=ti
    }
  }
  let best=0,at=0,sum=0,w=0
  for(let k=1;k<N/2;k++){
    const f=k*RATE/N,m=Math.hypot(re[k],im[k])
    if(f>=20&&f<=5000&&m>best){best=m;at=f}
    if(f>=20&&f<=10000){sum+=m;w+=m*f}
  }
  return {peak:Math.round(at),centroid:Math.round(w/sum)}
}
mkdirSync(out,{recursive:true})
console.log('sample'.padEnd(14),'type'.padEnd(9),'kind'.padEnd(10),'idle: firing  peak centroid'.padEnd(30),'| top firing | cruise: firing  peak centroid')
for(const [name,type] of samples){
  const y=render(type),v=voiceOf(type),file=out+'/'+name+'.wav'
  writeFileSync(file,wav(y))
  const idle=layers(v,v.electric?.05:0,v.electric?.2:0),top=layers(v,1,1),cruise=layers(v,.5,.35)
  const a=spectrum(y,Math.round(1.2*RATE)),b=spectrum(y,Math.round(6.8*RATE))
  const hz=L=>(L.firing||L.whine.hz).toFixed(1)
  console.log(name.padEnd(14),type.padEnd(9),v.kind.padEnd(10),
    `${hz(idle).padStart(13)} ${String(a.peak).padStart(5)} ${String(a.centroid).padStart(8)}`.padEnd(30),'|',hz(top).padStart(10),'|',
    `${hz(cruise).padStart(14)} ${String(b.peak).padStart(5)} ${String(b.centroid).padStart(8)}`,' ',file)
}
console.log('firing: the firing pitch (Hz) from the rules; an electric motor has none, its whine pitch is shown instead.')
