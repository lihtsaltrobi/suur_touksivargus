// B2205: the two ends of a voice in the browser's sound thread (voice-sound.js loads it). Imports nothing, for not every
// browser allows that here; tests/voice-sound.test.mjs runs both classes in node.

// The microphone: what comes in goes to the page in pieces of about 20 ms.
class VoiceIn extends AudioWorkletProcessor{
  constructor(){super();this.on=true;this.n=0;this.box=new Float32Array(1024);this.port.onmessage=()=>{this.on=false}}
  process([input]){
    const x=input?.[0]
    if(x){
      if(this.n+x.length>1024){const full=this.box.slice(0,this.n);this.port.postMessage(full,[full.buffer]);this.n=0}
      this.box.set(x,this.n);this.n+=x.length
    }
    return this.on
  }
}

// A voice that comes in frames through a line that is never quite even: kept in a ring until there is enough to last
// (`wait`), then played at this computer's rate. Run dry, it is silent and waits a little longer the next time; when much
// has gathered (the line stood still and gave it all at once), the oldest is left out, so that nobody lags behind for good.
const SIZE=1<<15,FROM=16000,MIN=1600,MAX=4800,EXTRA=3200,HOLD=640 // samples at 16 000 a second: 100 ms, 300, 200, 40
class VoiceOut extends AudioWorkletProcessor{
  constructor(){
    super()
    this.ring=new Float32Array(SIZE);this.put=0;this.got=0;this.part=0;this.wait=MIN;this.playing=false;this.last=false;this.on=true;this.loud=0;this.dry=0;this.left=0
    this.port.onmessage=({data})=>this.take(data)
  }
  take(data){
    if(data===null){this.on=false;return}
    if(data==='last'){this.last=true;return}
    if(data==='state'){this.port.postMessage({wait:this.wait/16,held:(this.put-this.got)/16,dry:this.dry,left:this.left});return}
    // A new press after a silence: the line has been quiet, so what it needed then is halfway forgotten.
    if(this.last&&!this.playing)this.wait=Math.max(MIN,this.wait-HOLD)
    this.last=false
    for(let i=0;i<data.length;i++)this.ring[this.put+i&SIZE-1]=data[i]
    this.put+=data.length
    if(this.put-this.got>this.wait+EXTRA){const to=this.put-this.wait;this.left+=to-this.got;this.got=to}
  }
  process(_,[out]){
    const x=out[0],step=FROM/sampleRate,r=this.ring
    for(let i=0;i<x.length;i++){
      const held=this.put-this.got
      if(!this.playing&&(held>=this.wait||this.last&&held>4))this.playing=true
      if(this.playing&&held<4){this.playing=false;if(!this.last){this.dry++;this.wait=Math.min(MAX,this.wait+HOLD)}else this.got=this.put}
      this.loud+=((this.playing?1:0)-this.loud)*.02 // a few ms: no click
      if(!this.playing){x[i]=x[i-1]*.98||0;continue}
      // Between four samples (Catmull-Rom); what that leaves over 8 kHz a filter after this takes away.
      const g=this.got,a=r[g&SIZE-1],b=r[g+1&SIZE-1],c=r[g+2&SIZE-1],d=r[g+3&SIZE-1],t=this.part
      x[i]=this.loud*(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))))
      this.part+=step
      while(this.part>=1){this.part--;this.got++}
    }
    for(let k=1;k<out.length;k++)out[k].set(x)
    return this.on
  }
}
registerProcessor('voice-in',VoiceIn)
registerProcessor('voice-out',VoiceOut)
