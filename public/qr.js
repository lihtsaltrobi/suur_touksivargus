// B2008: a small QR code generator of our own (ISO/IEC 18004), as much as a link needs: bytes, error correction M (about
// 15 % of the picture may be unreadable), versions 1 to 10 (up to 213 characters). qr(text) gives rows of true (dark) and
// false; paint() draws them black on white with the quiet zone, whatever the page round it looks like.
// Checked against an independent decoder: tests/qr.test.mjs says how.

// Per version: check bytes a block, then [blocks, data bytes] groups.
const layout=[null,[10,[1,16]],[16,[1,28]],[26,[1,44]],[18,[2,32]],[24,[2,43]],[16,[4,27]],[18,[4,31]],[22,[2,38],[2,39]],[22,[3,36],[2,37]],[26,[4,43],[1,44]]]
const aligned=[null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]]
export const most=213
const room=v=>layout[v].slice(1).reduce((n,[b,d])=>n+b*d,0)
const lengthBits=v=>v<10?8:16

// GF(256) with x^8+x^4+x^3+x^2+1.
const exp=new Uint8Array(512),log=new Uint8Array(256)
for(let i=0,x=1;i<255;i++){exp[i]=exp[i+255]=x;log[x]=i;x=x<<1^(x&128?0x11d:0)}
const times=(a,b)=>a&&b?exp[log[a]+log[b]]:0
export function checks(data,n){
  let g=[1]
  for(let i=0;i<n;i++){const next=Array(g.length+1).fill(0);g.forEach((c,j)=>{next[j]^=c;next[j+1]^=times(c,exp[i])});g=next}
  const rest=[...data,...Array(n).fill(0)]
  for(let i=0;i<data.length;i++){const f=rest[i];if(f)g.forEach((c,j)=>{rest[i+j]^=times(c,f)})}
  return rest.slice(data.length)
}
// The bytes as they are laid out: length, text, padding, then the blocks' data and check bytes in turns.
function codewords(bytes,v){
  const bits=[],put=(n,len)=>{for(let i=len-1;i>=0;i--)bits.push(n>>i&1)}
  put(4,4);put(bytes.length,lengthBits(v));for(const b of bytes)put(b,8)
  const all=room(v)*8
  put(0,Math.min(4,all-bits.length));while(bits.length%8)bits.push(0)
  const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(''),2))
  for(let i=0;data.length<room(v);i++)data.push(i%2?0x11:0xec)
  const [ec,...groups]=layout[v],blocks=[];let at=0
  for(const [n,len] of groups)for(let i=0;i<n;i++){const d=data.slice(at,at+=len);blocks.push({d,e:checks(d,ec)})}
  const out=[]
  for(let i=0;i<Math.max(...blocks.map(b=>b.d.length));i++)for(const b of blocks)if(i<b.d.length)out.push(b.d[i])
  for(let i=0;i<ec;i++)for(const b of blocks)out.push(b.e[i])
  return out
}
const masks=[(r,c)=>(r+c)%2===0,r=>r%2===0,(r,c)=>c%3===0,(r,c)=>(r+c)%3===0,(r,c)=>((r>>1)+Math.floor(c/3))%2===0,
  (r,c)=>r*c%2+r*c%3===0,(r,c)=>(r*c%2+r*c%3)%2===0,(r,c)=>((r+c)%2+r*c%3)%2===0]
const remainder=(n,poly,bits)=>{let r=n<<bits;for(let i=31;i>=bits;i--)if(r>>>i&1)r^=poly<<i-bits;return r}
export const format=mask=>(mask<<10|remainder(mask,0x537,10))^0x5412 // level M is 00
export const versionInfo=v=>v<<12|remainder(v,0x1f25,12)
// How hard a mask is to read: long runs, 2×2 blocks, things like a corner square, and more dark than light.
function penalty(m){
  const n=m.length;let p=0,dark=0
  const line=get=>{
    let run=1,row=''
    for(let i=0;i<n;i++){
      row+=get(i)?1:0
      if(i&&get(i)===get(i-1)){run++;if(run===5)p+=3;else if(run>5)p++}else run=1
    }
    for(const s of ['10111010000','00001011101'])for(let i=row.indexOf(s);i>=0;i=row.indexOf(s,i+1))p+=40
  }
  for(let k=0;k<n;k++){line(i=>m[k][i]);line(i=>m[i][k])}
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){
    if(m[r][c])dark++
    if(r&&c&&m[r][c]===m[r-1][c]&&m[r][c]===m[r][c-1]&&m[r][c]===m[r-1][c-1])p+=3
  }
  return p+Math.floor(Math.abs(dark*20/(n*n)-10))*10
}
export function qr(text){
  const bytes=new TextEncoder().encode(text)
  let v=1;while(v<=10&&room(v)*8<4+lengthBits(v)+bytes.length*8)v++
  if(v>10)throw Error('qr: too long')
  const n=17+4*v,m=Array.from({length:n},()=>Array(n).fill(false)),fixed=Array.from({length:n},()=>Array(n).fill(false))
  const set=(r,c,on)=>{if(r<0||c<0||r>=n||c>=n)return;m[r][c]=!!on;fixed[r][c]=true}
  for(const [r,c] of [[3,3],[3,n-4],[n-4,3]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(r+y,c+x,d!==2&&d!==4)}
  for(let i=8;i<n-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  const spots=aligned[v],end=spots.at(-1)
  for(const r of spots)for(const c of spots){
    if(r===6&&(c===6||c===end)||c===6&&r===end)continue
    for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(r+y,c+x,Math.max(Math.abs(x),Math.abs(y))!==1)
  }
  const marks=mask=>{
    const f=format(mask),bit=i=>f>>i&1
    for(let i=0;i<=5;i++){set(i,8,bit(i));set(8,i,bit(14-i))}
    set(7,8,bit(6));set(8,8,bit(7));set(8,7,bit(8))
    for(let i=0;i<8;i++)set(8,n-1-i,bit(i))
    for(let i=8;i<15;i++)set(n-15+i,8,bit(i))
    set(n-8,8,true)
  }
  marks(0)
  if(v>=7){const f=versionInfo(v);for(let i=0;i<18;i++){const a=Math.floor(i/3),b=n-11+i%3;set(a,b,f>>i&1);set(b,a,f>>i&1)}}
  // The data goes up and down in columns of two from the right, round what is fixed.
  const words=codewords(bytes,v),free=[]
  for(let right=n-1,up=true;right>0;right-=2,up=!up){
    if(right===6)right--
    for(let k=0;k<n;k++)for(const c of [right,right-1]){const r=up?n-1-k:k;if(!fixed[r][c])free.push([r,c])}
  }
  let best=null
  for(let mask=0;mask<8;mask++){
    free.forEach(([r,c],i)=>{m[r][c]=!!((words[i>>3]??0)>>7-i%8&1)!==masks[mask](r,c)})
    marks(mask)
    const p=penalty(m)
    if(!best||p<best.p)best={p,m:m.map(row=>[...row])}
  }
  return best.m
}
export const quiet=4 // light squares round the code
// Draws the code on a canvas, a whole number of its pixels a square, about size wide.
export function paint(canvas,text,size=720){
  const m=qr(text),n=m.length+2*quiet,k=Math.max(1,Math.floor(size/n)),q=canvas.getContext('2d')
  canvas.width=canvas.height=n*k
  q.fillStyle='#fff';q.fillRect(0,0,n*k,n*k);q.fillStyle='#000'
  m.forEach((row,r)=>row.forEach((on,c)=>{if(on)q.fillRect((c+quiet)*k,(r+quiet)*k,k,k)}))
}
