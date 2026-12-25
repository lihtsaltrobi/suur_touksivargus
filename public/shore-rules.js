// B1728: the sea's shore as a smooth line. Tallinn Bay comes as 2 m wide scan strips (tools/pack-coast.mjs, sea.js
// bay), so their union is a staircase. Here the strips' share of each texel of a fine grid is blurred a little and its
// half-way line is the shore: a signed distance in metres, under 0 in the water, over 0 on land, that the water's
// shader cuts its edge on and shades its shallows and surf by, the ground paints its sand by and inBay() tests
// against, so the water a player swims in is the water they see. Pure, a function of the strips alone.
//
// size: texels a side, the first and last on the tile's edges (as the ground's paint), so two tiles agree on their
// seam; blur: the Gaussian's sigma (metres) that rounds the strips' 1–2 m steps off and keeps a breakwater; water,
// land: how far (metres) the distance is kept out into the water and onto the land; margin: how far past its own
// edge a tile is sent its neighbours' strips (server/geo.mjs seaNear), enough for the blur and the water's reach.
export const SHORE={size:257,blur:1.5,water:20,land:8,margin:32}
const step=300/(SHORE.size-1)
// Texels past the tile's edge the field is worked out over, so its distances on the tile are those of the whole coast.
const pad=Math.ceil((SHORE.water+3*SHORE.blur)/step)+1

// The field of a tile whose west/north edge is x0,z0, from sea strips [x0,x1,z0,z1] in world metres (the tile's own
// and its neighbours'). Without the neighbours' (an older server) the tile's edge texels go on outwards. Returns
// {size,x0,z0,step,data}: data one byte a texel, the distance encoded as encode() has it, row j at z0 + j·step.
export function shoreField(rects,x0,z0,{near=true}={}){
  const N=SHORE.size,W=N+2*pad,s=step,ox=x0-pad*s,oz=z0-pad*s
  const cover=new Float32Array(W*W)
  // Each strip's exact share of each texel's square.
  for(const [a,b,c,d] of rects){
    const i0=Math.max(0,Math.floor((a-ox)/s+.5)),i1=Math.min(W-1,Math.ceil((b-ox)/s-.5))
    const j0=Math.max(0,Math.floor((c-oz)/s+.5)),j1=Math.min(W-1,Math.ceil((d-oz)/s-.5))
    for(let j=j0;j<=j1;j++){
      const zc=oz+j*s,dz=Math.min(d,zc+s/2)-Math.max(c,zc-s/2)
      if(dz<=0)continue
      for(let i=i0;i<=i1;i++){
        const xc=ox+i*s,dx=Math.min(b,xc+s/2)-Math.max(a,xc-s/2)
        if(dx>0)cover[j*W+i]+=dx*dz/(s*s)
      }
    }
  }
  if(!near)for(let j=0;j<W;j++)for(let i=0;i<W;i++){
    const ci=Math.min(pad+N-1,Math.max(pad,i)),cj=Math.min(pad+N-1,Math.max(pad,j))
    if(ci!==i||cj!==j)cover[j*W+i]=cover[cj*W+ci]
  }
  // B1728: only round the coast is there work. Past pad texels from every texel the strips cover in part or that
  // differs from a neighbour, the distance is beyond the kept range either way: all water or all land. The blur and
  // the distances run on a window round those texels alone, wide enough that their values there are those of the
  // whole grid, bit for bit.
  let i0=W,i1=-1,j0=W,j1=-1
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){
    const n=j*W+i,c=cover[n]
    if(c>1e-6&&c<1-1e-6||i+1<W&&(cover[n+1]>=.5)!==(c>=.5)||j+1<W&&(cover[n+W]>=.5)!==(c>=.5)){
      if(i<i0)i0=i;if(i>i1)i1=i;if(j<j0)j0=j;if(j>j1)j1=j
    }
  }
  const data=new Uint8Array(N*N),r=Math.ceil(3*SHORE.blur/s),core=pad+1,reach=pad+r+1
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)data[j*N+i]=cover[(j+pad)*W+i+pad]>=.5?0:255
  if(i1<0)return {size:N,x0,z0,step:s,data}
  const wx0=Math.max(0,i0-core-reach),wx1=Math.min(W-1,i1+core+reach),wz0=Math.max(0,j0-core-reach),wz1=Math.min(W-1,j1+core+reach)
  const w=wx1-wx0+1,h=wz1-wz0+1,part=new Float32Array(w*h)
  for(let j=0;j<h;j++)part.set(cover.subarray((j+wz0)*W+wx0,(j+wz0)*W+wx0+w),j*w)
  const f=blur(part,w,h,SHORE.blur/s)
  // Whole texels on either side of the half-way line, then the distance of every texel to the other side's.
  const wet=new Uint8Array(w*h)
  for(let n=0;n<w*h;n++)wet[n]=f[n]>=.5?1:0
  const toWater=edt(wet,w,h,1),toLand=edt(wet,w,h,0)
  const ci0=Math.max(0,i0-core-pad),ci1=Math.min(N-1,i1+core-pad),cj0=Math.max(0,j0-core-pad),cj1=Math.min(N-1,j1+core-pad)
  for(let j=cj0;j<=cj1;j++)for(let i=ci0;i<=ci1;i++){
    const n=(j+pad-wz0)*w+i+pad-wx0
    let dist=wet[n]?-(Math.sqrt(toLand[n])-.5)*s:(Math.sqrt(toWater[n])-.5)*s
    // Next to the line, where the texels' steps would show, the blurred share says where between two texels it runs.
    if(Math.abs(dist)<1.5*s){
      const gx=(f[n+1]-f[n-1])/(2*s),gz=(f[n+w]-f[n-w])/(2*s),g=Math.hypot(gx,gz)
      if(g>1e-3){
        const lin=Math.max(-2*s,Math.min(2*s,(.5-f[n])/g)),k=Math.min(1,Math.max(0,1.5-Math.abs(dist)/s))
        dist=dist+(lin-dist)*k
      }
    }
    data[j*N+i]=encode(dist)
  }
  return {size:N,x0,z0,step:s,data}
}
// A distance in metres as a byte, and back (the shader decodes it the same way: d = v·(water+land) − water).
export const encode=d=>Math.round(255*(Math.max(-SHORE.water,Math.min(SHORE.land,d))+SHORE.water)/(SHORE.water+SHORE.land))
export const decode=v=>v/255*(SHORE.water+SHORE.land)-SHORE.water
// The signed distance at world x,z, linear between texels as the GPU filters it; null off the field's square.
export function shoreAt(field,x,z){
  const u=(x-field.x0)/field.step,v=(z-field.z0)/field.step,N=field.size
  if(!(u>=0&&v>=0&&u<=N-1&&v<=N-1))return null
  const i=Math.min(N-2,Math.floor(u)),j=Math.min(N-2,Math.floor(v)),a=u-i,b=v-j,d=field.data,n=j*N+i
  return decode(d[n]*(1-a)*(1-b)+d[n+1]*a*(1-b)+d[n+N]*(1-a)*b+d[n+N+1]*a*b)
}
// The world rectangles of a tile's sea: its own strips (x from the tile's middle, z in the world) and those its
// neighbours lend it.
export const strips=t=>[...t.sea||[],...t.seaNear||[]].map(([a,b,c,d])=>[t.x+a,t.x+b,c,d])
// Of the strips of the tiles around tile i,j ({'i,j': [[a,b,c,d],...]}, x from each tile's middle), those within
// SHORE.margin of its square, cut to it and with x from its own middle.
export function nearStrips(coast,i,j){
  const out=[],m=SHORE.margin,lo=-150-m,hi=150+m,zlo=j*300-150-m,zhi=j*300+150+m
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
    if(!di&&!dj)continue
    for(const [a,b,c,d] of coast[(i+di)+','+(j+dj)]||[]){
      const l=Math.max(lo,a+di*300),r=Math.min(hi,b+di*300),u=Math.max(zlo,c),v=Math.min(zhi,d)
      if(l<r&&u<v)out.push([l,r,u,v])
    }
  }
  return out
}

// How natural the shore is at x,z (0..1): a beach or a bank (1), or the quays of a harbour (0). The land cover cannot
// tell them apart (ETAK leaves both a beach and a quay without a class here and there), so the harbours are listed:
// [x0,z0,x1,z1] in world metres, the quays from Kalasadam past Linnahall to the Old Harbour, Noblessner with
// Lennusadam (tools/pack-harbour.mjs) and Pirita's yacht harbour with its quay down to the river; feather: metres over which a harbour's edge fades.
export const HARBOURS={feather:15,boxes:[[700,-1300,2500,-300],[-450,-1950,320,-1450],[4700,-3690,5010,-2950]]}
// B2006: a stretch inside a harbour's box that is no quay: the point east of Linnahall between its basin and the Old Harbour, a
// bank of boulders dumped along the water (Maa-amet's aerial photo), waste ground with scrub behind it. boulders.js lays the stones.
export const STONY=[[1150,-1290,1490,-1040]]
const inBox=([x0,z0,x1,z1],x,z)=>Math.min(1,Math.max(0,Math.min(x-x0,x1-x,z-z0,z1-z)/HARBOURS.feather+.5))
export function softAt(x,z){
  let hard=0
  for(const b of HARBOURS.boxes){
    hard=Math.max(hard,inBox(b,x,z))
  }
  for(const b of STONY)hard=Math.min(hard,1-inBox(b,x,z))
  return 1-hard
}
// The shader's second channel: for land, its own softness; for water, that of the nearest land, smoothed along the
// coast. One byte a texel, as shoreField's.
export function softField(field){
  const N=field.size,src=new Uint8Array(N*N),out=new Uint8Array(N*N),reach=SHORE.water+HARBOURS.feather+30
  const x1=field.x0+(N-1)*field.step,z1=field.z0+(N-1)*field.step
  // Most tiles are nowhere near a harbour: all beach.
  if(!HARBOURS.boxes.some(([a,b,c,d])=>a<x1+reach&&c>field.x0-reach&&b<z1+reach&&d>field.z0-reach))return out.fill(255)
  const land=new Uint8Array(N*N)
  for(let n=0;n<N*N;n++)land[n]=decode(field.data[n])>0?1:0
  const near=edt(land,N,N,1,true)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    let n=j*N+i
    if(!land[n]&&near.site[n]>=0)n=near.site[n]
    src[j*N+i]=Math.round(255*softAt(field.x0+(n%N)*field.step,field.z0+Math.floor(n/N)*field.step))
  }
  const b=blur(Float32Array.from(src),N,N,3)
  for(let n=0;n<N*N;n++)out[n]=Math.round(b[n])
  return out
}

// A separable Gaussian of sigma texels over a w×h grid, the edges held.
function blur(src,w,h,sigma){
  const r=Math.ceil(3*sigma),k=[]
  let sum=0
  for(let o=-r;o<=r;o++){const v=Math.exp(-o*o/(2*sigma*sigma));k.push(v);sum+=v}
  for(let o=0;o<k.length;o++)k[o]/=sum
  const tmp=new Float32Array(w*h),out=new Float32Array(w*h),cx=i=>i<0?0:i>=w?w-1:i,cz=j=>j<0?0:j>=h?h-1:j
  for(let j=0;j<h;j++){
    const row=j*w
    for(let i=0;i<w;i++){
      let v=0
      if(i>=r&&i<w-r)for(let o=-r;o<=r;o++)v+=k[o+r]*src[row+i+o]
      else for(let o=-r;o<=r;o++)v+=k[o+r]*src[row+cx(i+o)]
      tmp[row+i]=v
    }
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    let v=0
    if(j>=r&&j<h-r)for(let o=-r;o<=r;o++)v+=k[o+r]*tmp[(j+o)*w+i]
    else for(let o=-r;o<=r;o++)v+=k[o+r]*tmp[cz(j+o)*w+i]
    out[j*w+i]=v
  }
  return out
}
// Squared distance (texels) of every texel of a w×h grid to the nearest whose mask is `value` (Felzenszwalb and
// Huttenlocher: lower envelopes of parabolas, a column pass and a row pass); with `sites`, also which texel that is.
function edt(mask,w,h,value,sites=false){
  const INF=1e20,M=Math.max(w,h),col=new Float64Array(w*h),row=sites?new Int32Array(w*h):null
  const f=new Float64Array(M),d=new Float64Array(M),arg=new Int32Array(M),v=new Int32Array(M),z=new Float64Array(M+1)
  const pass=n=>{
    let k=0;v[0]=0;z[0]=-INF;z[1]=INF
    for(let q=1;q<n;q++){
      const fq=f[q]+q*q
      let s=0
      for(;;){const p=v[k];s=(fq-(f[p]+p*p))/(2*q-2*p);if(s<=z[k]&&k>0)k--;else break}
      if(s<=z[k]){v[0]=q;z[0]=-INF;z[1]=INF;continue}
      k++;v[k]=q;z[k]=s;z[k+1]=INF
    }
    k=0
    for(let q=0;q<n;q++){while(z[k+1]<q)k++;const p=v[k];d[q]=(q-p)*(q-p)+f[p];arg[q]=p}
  }
  // A line with no site at all (most of a tile is all land or all sea) is all INF, with no pass.
  for(let i=0;i<w;i++){
    let any=false
    for(let j=0;j<h;j++){const site=mask[j*w+i]===value;f[j]=site?0:INF;any||=site}
    if(!any){for(let j=0;j<h;j++)col[j*w+i]=INF;continue}
    pass(h)
    for(let j=0;j<h;j++){col[j*w+i]=d[j];if(row)row[j*w+i]=arg[j]}
  }
  const out=new Float64Array(w*h),site=sites?new Int32Array(w*h):null
  for(let j=0;j<h;j++){
    let any=false
    for(let i=0;i<w;i++){f[i]=col[j*w+i];any||=f[i]<INF}
    if(!any){for(let i=0;i<w;i++){out[j*w+i]=INF;if(site)site[j*w+i]=-1}continue}
    pass(w)
    for(let i=0;i<w;i++){
      out[j*w+i]=d[i]
      if(site)site[j*w+i]=d[i]>=INF/2?-1:row[j*w+arg[i]]*w+arg[i]
    }
  }
  if(sites)out.site=site
  return out
}
