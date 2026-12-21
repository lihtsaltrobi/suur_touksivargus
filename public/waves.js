import {T} from './art.js'

// One periodic patch of short wind waves. Integer wave vectors make both the height and its derivatives
// continuous across the wrap. Store slopes, not unit normals, so the mip chain averages them towards flat.
export function waveMap(){
  const n=128,data=new Uint8ClampedArray(n*n*4),sine=new Float32Array(n)
  for(let i=0;i<n;i++)sine[i]=Math.sin(i*2*Math.PI/n)
  const modes=[]
  for(let i=0;i<48;i++){
    const angle=Math.sin(i*17.3)*.95,k=3+15*((i*.618)%1)**2
    const x=Math.round(k*Math.cos(angle)),z=Math.round(k*Math.sin(angle)),len=Math.hypot(x,z)
    modes.push({x,z,phase:(i*i*13+37*i)&127,dx:x/len,dz:z/len})
  }
  for(let z=0,j=0;z<n;z++)for(let x=0;x<n;x++){
    let h=0,u=0,v=0
    for(let i=0;i<modes.length;i++){
      const m=modes[i],p=x*m.x+z*m.z+m.phase,c=sine[(p+32)&127]
      h+=sine[p&127];u-=m.dx*c;v-=m.dz*c
    }
    // Steeper faces at the tops, rounded troughs.
    const steep=8+.35*h
    data[j++]=128+steep*u;data[j++]=128+steep*v;data[j++]=128+8*h;data[j++]=255
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
