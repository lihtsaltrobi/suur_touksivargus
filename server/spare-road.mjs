// B2448: one road must not be laid twice. The archives do not cut the ways alike: server/cities.bin and belt.bin have a way whole, kilometres of it,
// where server/rural.bin has it in pieces of 100 m, and the map of the country (server/country.json.gz) has the highways in lines of its own.
// Where two of them meet, a tile got the same road from both, a hand to some metres apart: the asphalt grew and shrank by metres and the line
// down its middle was gone, for the page took it for a fork. What another road already lies along is left out here.

// The stretches [from, to] in metres along a line on which no piece of the other ways runs along it nearer than `off`. inside(x, z): where it
// is asked; out of it all is covered when `beyond` says so and free when it does not. A free stretch shorter than `least` is none, and
// neither is a covered one shorter than `cross`: that is a street that only crosses it.
export function spare(line,others,{off,along=.94,least=0,cross=0,inside=()=>true,beyond=false}){
  const pieces=[];let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(const [x,z] of line){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
  for(const {line:l} of others)for(let k=1;k<l.length;k++){
    const [a,b]=l[k-1],[c,d]=l[k];if(Math.max(a,c)<x0-off||Math.min(a,c)>x1+off||Math.max(b,d)<z0-off||Math.min(b,d)>z1+off)continue
    const L=Math.hypot(c-a,d-b);if(L>.05)pieces.push([a,b,(c-a)/L,(d-b)/L,L])
  }
  const runs=[];let s=0
  for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],L=Math.hypot(line[k][0]-a,line[k][1]-b);if(L<1e-6)continue
    const dx=(line[k][0]-a)/L,dz=(line[k][1]-b)/L,n=Math.ceil(L/5)
    for(let i=0;i<n;i++){
      const x=a+dx*L*(i+.5)/n,z=b+dz*L*(i+.5)/n
      const had=inside(x,z)?pieces.some(([p,q,u,v,l])=>{if(Math.abs(u*dx+v*dz)<along)return false;const t=(x-p)*u+(z-q)*v,o=t<0?t:t>l?t-l:0;return Math.hypot((x-p)*v-(z-q)*u,o)<off}):beyond
      const last=runs.at(-1);if(last&&last[2]===had)last[1]=s+L*(i+1)/n;else runs.push([s+L*i/n,s+L*(i+1)/n,had])
    }
    s+=L
  }
  const join=()=>{for(let k=runs.length-1;k>0;k--)if(runs[k][2]===runs[k-1][2]){runs[k-1][1]=runs[k][1];runs.splice(k,1)}}
  for(const r of runs)if(r[2]&&r[1]-r[0]<cross)r[2]=false
  join()
  return runs.filter(r=>!r[2]&&(r[1]-r[0]>=least||runs.length===1)).map(r=>[r[0],r[1]])
}
// The stretch from..to (metres) of a way, with all that is counted along it. An end less than half a metre from a node is that node.
export function stretch(way,from,to){
  const {line}=way,out=[];let s=0,all=0;for(let k=1;k<line.length;k++)all+=Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1])
  if(from<.5)from=0;if(to>all-.5)to=all
  if(!from&&to===all)return way
  for(let k=0;k<line.length;k++){
    const p=line[k],q=line[k+1],L=q?Math.hypot(q[0]-p[0],q[1]-p[1]):0
    if(s>=from-.5&&s<=to+.5)out.push(p)
    if(q)for(const m of [from,to])if(m>s+.5&&m<s+L-.5){const f=(m-s)/L;out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}
    s+=L
  }
  const w={...way,line:out}
  for(const k of ['limits','park','rural'])if(w[k]){w[k]=w[k].flatMap(([a,b,...r])=>{const u=Math.max(a,from)-from,v=Math.min(b,to)-from;return v-u>.5?[[Math.round(u),Math.round(v),...r]]:[]});if(!w[k].length)delete w[k]}
  if(w.turns){const [f,b]=w.turns,t=[to<all?0:f,from?0:b];if(t[0]||t[1])w.turns=t;else delete w.turns} // the arrows before its end, and before its start the other way
  return w
}
