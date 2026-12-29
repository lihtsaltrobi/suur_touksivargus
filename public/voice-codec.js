// B2205: a voice on its way through the game server: 16 000 samples a second, one channel, in frames of 40 ms, four bits
// a sample (IMA ADPCM). Pure: the page packs and unpacks with it, the server reads the head of a packet, node tests it.
// Why no Opus: WebCodecs has an Opus encoder in Chrome, Edge and newer Firefox, but Safari got its AudioEncoder only with
// version 26, and a listener without a decoder would need a second stream made for them or work on the server. This is
// one way for every browser, some lines long, the same to the bit everywhere, at 66 kbit/s a listener where the direct line
// (Opus) has 44, and only while somebody holds the key and has no direct line. The first byte says the format, so another can come later.
export const RATE=16000,FRAME=640,DATA=4+FRAME/2 // samples a second, samples a frame, bytes a frame
export const FORMAT=1,HEAD=8,most=8 // most: the listeners one packet may name
export const LAST=1 // flag: the key is up, nothing more comes

const steps=new Int16Array([7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,
  724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767])
const turn=new Int8Array([-1,-1,-1,-1,2,4,6,8])
const clamp=(v,a,b)=>v<a?a:v>b?b:v
// The coder's memory between two frames: the last value and the step it is at. A frame begins with both, so one that is lost
// (the server drops voice where a line is slow) spoils nothing after it.
export const coder=()=>({value:0,step:0})
// pcm: FRAME samples from -1 to 1; out: a Uint8Array; writes DATA bytes from `at`.
export function encode(c,pcm,out,at=0){
  let v=c.value,k=c.step
  out[at]=v&255;out[at+1]=v>>8&255;out[at+2]=k;out[at+3]=0
  for(let i=0,b=at+4;i<FRAME;i++){
    const x=pcm[i],s=clamp(Math.round((x===x?x:0)*32767),-32768,32767),step=steps[k]
    let d=s-v,n=0
    if(d<0){n=8;d=-d}
    let half=step,add=step>>3
    if(d>=half){n|=4;d-=half;add+=half}
    half>>=1;if(d>=half){n|=2;d-=half;add+=half}
    half>>=1;if(d>=half){n|=1;add+=half}
    v=clamp(n&8?v-add:v+add,-32768,32767);k=clamp(k+turn[n&7],0,88)
    if(i&1)out[b++]|=n<<4;else out[b]=n
  }
  c.value=v;c.step=k
}
// data: a Uint8Array with DATA bytes from `at`; out: a Float32Array for FRAME samples from -1 to 1.
export function decode(data,at,out){
  let v=(data[at]|data[at+1]<<8)<<16>>16,k=clamp(data[at+2],0,88)
  for(let i=0,b=at+4;i<FRAME;i++){
    const n=i&1?data[b++]>>4:data[b]&15,step=steps[k]
    let add=step>>3
    if(n&4)add+=step
    if(n&2)add+=step>>1
    if(n&1)add+=step>>2
    v=clamp(n&8?v-add:v+add,-32768,32767);k=clamp(k+turn[n&7],0,88)
    out[i]=v/32768
  }
}

// From the microphone's rate to RATE: a low-pass (a windowed sinc) read off a table at each new sample's place, so that what is
// over 8 kHz does not fold back into the voice. push(chunk, full): full(frame) for each FRAME samples; the frame is used again.
const TAPS=48,PHASES=64
export function slower(rate){
  const ratio=rate/RATE,cut=Math.min(1,1/ratio)*.9,table=new Float32Array(TAPS*(PHASES+1)),line=new Float32Array(TAPS*2),frame=new Float32Array(FRAME)
  for(let p=0;p<=PHASES;p++){
    let sum=0
    for(let i=0;i<TAPS;i++){
      const x=i-TAPS/2+1-p/PHASES,w=.5+.5*Math.cos(Math.PI*clamp(x/(TAPS/2),-1,1)),y=(x?Math.sin(Math.PI*x*cut)/(Math.PI*x):cut)*w
      table[p*TAPS+i]=y;sum+=y
    }
    for(let i=0;i<TAPS;i++)table[p*TAPS+i]/=sum
  }
  let at=0,next=0,n=0 // where the ring is written; how far the next sample is, in samples of the microphone; how much of the frame is there
  return {frame,reset(){line.fill(0);at=next=n=0},push(chunk,full){
    for(let i=0;i<chunk.length;i++){
      line[at]=line[at+TAPS]=chunk[i];at=(at+1)%TAPS
      while(next<1){
        const row=Math.round(next*PHASES)*TAPS;let y=0
        for(let j=0;j<TAPS;j++)y+=line[at+j]*table[row+j]
        frame[n++]=y;next+=ratio
        if(n===FRAME){n=0;full(frame)}
      }
      next--
    }
  }}
}
// How loud a frame is, 0 to 1 on a scale of 50 dB as an ear has it: a whisper about .3, plain speech .6 to .8.
export function loudness(pcm){
  let s=0;for(let i=0;i<pcm.length;i++)s+=pcm[i]*pcm[i]
  const db=10*Math.log10(s/pcm.length+1e-12)
  return clamp((db+55)/50,0,1)
}

// A packet. To the server: format, flags, how many listeners, the frame's number, 4 bytes free; the listeners' ids (4 bytes each);
// the frame. From the server: the same head with no listeners, and in the four bytes who talks. With LAST there is no frame.
export function pack(ids,flags,number,frame){
  const n=Math.min(ids.length,most),out=new Uint8Array(HEAD+4*n+(frame?frame.length:0)),v=new DataView(out.buffer)
  out[0]=FORMAT;out[1]=flags;out[2]=n;out[3]=number&255
  for(let i=0;i<n;i++)v.setUint32(HEAD+4*i,ids[i],true)
  if(frame)out.set(frame,HEAD+4*n)
  return out
}
// What a player sent, or null: {flags, number, ids, frame (a view into it) or null}.
export function unpack(b){
  if(!(b instanceof Uint8Array)||b.length<HEAD||b.length>HEAD+4*most+DATA||b[0]!==FORMAT||b[1]>LAST)return null
  const n=b[2],last=b[1]===LAST
  if(!n||n>most||b.length!==HEAD+4*n+(last?0:DATA))return null
  if(!last&&(b[HEAD+4*n+2]>88||b[HEAD+4*n+3]))return null
  const v=new DataView(b.buffer,b.byteOffset,b.length),ids=[]
  for(let i=0;i<n;i++){const id=v.getUint32(HEAD+4*i,true);if(!id||ids.includes(id))return null;ids.push(id)}
  return {flags:b[1],number:b[3],ids,frame:last?null:b.subarray(HEAD+4*n)}
}
// The one packet that goes to every listener of it.
export function passed(from,m){
  const out=new Uint8Array(HEAD+(m.frame?DATA:0))
  out[0]=FORMAT;out[1]=m.flags;out[3]=m.number;new DataView(out.buffer).setUint32(4,from,true)
  if(m.frame)out.set(m.frame,HEAD)
  return out
}
// What the server sent, as a page reads it: {from, last, number}, the frame at HEAD; or null.
export function heard(b){
  if(b.length<HEAD||b[0]!==FORMAT||b[1]>LAST||b.length!==HEAD+(b[1]===LAST?0:DATA))return null
  return {from:new DataView(b.buffer,b.byteOffset,b.length).getUint32(4,true),last:b[1]===LAST,number:b[3]}
}
