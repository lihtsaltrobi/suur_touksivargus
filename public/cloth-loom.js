// B2386: what stands between the flags and the core's cloth (tuum/src/cloth.rs, docs/cloth.md): cloths are made, put on another grid and stepped, and
// their points come back as places and normals. Where there is no core, or an older one, Sines does the same with the waves the flags had before.
import {fromNative,fromWasm} from './tuum.js'

export const ROW=24 // as in cloth.rs: number, steps, place x3, up x3, side x3, wind x3, pull x3, wet, frost, roughness, first point, seconds
export class Loom{
  constructor(core){
    this.core=core;this.calls=core.calls;this.at=core.calls.cloth_new();this.kind=core.kind
    this.io=null;this.ioAt=-1;this.out=null;this.outAt=-1;this.all=0
  }
  // The window on the numbers to send; made anew only when the memory has moved.
  room(n){
    const at=this.calls.cloth_io(this.at,n)
    if(!this.io||this.io.length<n||at!==this.ioAt){this.io=this.core.floats(at,Math.max(n,ROW*64));this.ioAt=at}
    return this.io
  }
  order(what,list){this.room(ROW*64).set(list);return this.calls.cloth_order(this.at,what,list.length)}
  // A flag: hung by its two corners on the mast, or sewn round it.
  make({nu,nv},{size:[long,high],mast,weight,seed},sleeve){
    const pins=sleeve?[]:[0,0,mast+.03,0,0, 0,1,mast+.03,-high,0]
    return this.order(0,[nu,nv,long,high,1,weight,1,mast,sleeve?3:1,seed,pins.length/5,0,0,0,...pins])
  }
  drop(id){this.order(1,[id])}
  regrid(id,{nu,nv}){this.order(2,[id,nu,nv])}
  // Laid out in the wind, as it is when one comes upon it.
  lay(id,ux,uy,uz,sx,sy,sz,wx,wy,wz){this.order(4,[id,ux,uy,uz,sx,sy,sz,wx,wy,wz])}
  ask(id,what){return this.order(3,[id,what])}
  // rows: how many are in room(). Answers the places of all points, and after points*3 of them the normals: {out, all}.
  run(rows,points,dt){
    const all=this.calls.cloth_run(this.at,rows,points,dt),at=this.calls.cloth_out(this.at)
    if(!this.out||!this.out.length||at!==this.outAt||all!==this.all){this.out=this.core.floats(at,all*6);this.outAt=at;this.all=all}
    return this
  }
}
// The same face without a core: each flag a few sines that run down it, and hanging where the wind is weak.
export class Sines{
  constructor(){this.kind='sines';this.io=new Float32Array(ROW*64);this.out=new Float32Array(0);this.all=0;this.list=[]}
  room(n){if(this.io.length<n)this.io=new Float32Array(n);return this.io}
  make({nu,nv},{size,mast,seed}){const c={nu,nv,size,mast,t:seed*40,full:.5,x:1,z:0};let i=this.list.findIndex(c=>!c);if(i<0)i=this.list.length;this.list[i]=c;return i}
  drop(id){this.list[id]=null}
  regrid(id,{nu,nv}){const c=this.list[id];c.nu=nu;c.nv=nv}
  lay(id,ux,uy,uz,sx,sy,sz,wx,wy,wz){const c=this.list[id],l=Math.hypot(wx,wz);if(l>.3){c.x=wx/l;c.z=wz/l}c.full=Math.min(1.5,l/6)}
  ask(){return 0}
  run(rows,points,dt){
    if(this.all<points){const was=this.out,old=this.all;this.all=points;this.out=new Float32Array(points*6);this.out.set(was.subarray(0,old*3));this.out.set(was.subarray(old*3),points*3)}
    for(let r=0;r<rows;r++){
      const q=r*ROW,{io,out}=this,c=this.list[io[q]];if(!c)continue
      const ux=io[q+5],uy=io[q+6],uz=io[q+7],wx=io[q+11],wz=io[q+13],h=io[q+21]||dt,l=Math.hypot(wx,wz)
      if(io[q+1]>0){
        c.full+=(Math.min(1.5,l/6)-c.full)*(1-Math.exp(-h*1.6));c.t+=h*(1.6+4.2*c.full)
        if(l>.2){const k=1-Math.exp(-h*2);c.x+=(wx/l-c.x)*k;c.z+=(wz/l-c.z)*k}
      }
      if(io[q+20]<0)continue
      const {nu,nv,size:[long,high]}=c,limp=Math.max(0,1-c.full/.75),s=Math.hypot(c.x,c.z)||1,ox=c.x/s,oz=c.z/s
      for(let i=0,n=io[q+20];i<=nu;i++)for(let j=0;j<=nv;j++,n++){
        const u=i/nu,v=j/nv*high,a=u*7-c.t+v*.3,k=u*(.024+.065*c.full)*long,w=Math.sin(a)*k
        const d=c.mast+.02+u*long*(.97-.02*Math.sin(a))*(1-.55*limp*u),y=-u*u*long*(.05+.47*limp)
        out[n*3]=io[q+2]-ux*v+ox*d-oz*w;out[n*3+1]=io[q+3]-uy*v+y;out[n*3+2]=io[q+4]-uz*v+oz*d+ox*w
        const slope=Math.cos(a)*7/long*k,g=1/Math.hypot(1,slope),m=(this.all+n)*3
        // (Seen with the mast on the left it is the front.)
        out[m]=(-oz-ox*slope)*g;out[m+1]=0;out[m+2]=(ox-oz*slope)*g
      }
    }
    return this
  }
}
export const usable=core=>core?.calls.cloth_new?core:null
// A core of its own in WebAssembly, as tuum-join.js has: when its memory grows, nobody else's windows are lost.
export async function weave(){
  try{
    if(globalThis.__tuum){const core=usable(fromNative(globalThis.__tuum));return core?new Loom(core):new Sines()}
    if(typeof WebAssembly!=='object')return new Sines()
    const r=await fetch(new URL('./tuum/tuum.wasm',import.meta.url)),core=r.ok?usable(await fromWasm(await r.arrayBuffer())):null
    return core?new Loom(core):new Sines()
  }catch(e){console.warn('cloth:',e.message||e);return new Sines()}
}
