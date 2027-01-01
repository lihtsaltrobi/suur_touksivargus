// B2223: number plates as in Estonia: three digits and three letters on white with a blue band, made up from the car's id, so that a car has the
// same one for everybody and keeps it when it is driven off. Pure, for the node tests and the server.
import {carKey} from './stickers-rules.js'

export const letters='ABCDEFGHJKLMNPRSTUVXYZ' // none that reads as a digit; no Q, W
// Words nobody wants on a bumper, in Estonian, English and Russian ones written so.
const rude=new Set('ASS BAD CUM DYK FAG FUC FUK FUX GAY GEY HEL HUJ HUY JEB KKK KUS KUR LIT LUT MUN NAZ NGR NSB PED PEE PER PDR PUT PUP RAP RSP SEX SLT SSR SSS SUK TIS TUS TUR VIT VAG XXX HJV HTL HTR ADH USS HAM NUS NUK LUL KLU PEX SUR SRM TAP VEN ZZZ KGB FSB GRU'.split(' '))
export const clean=l=>!rude.has(l)&&!/SS/.test(l)
const hash=s=>{let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193);h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return (h^h>>>16)>>>0}
const L=letters.length,known=new Map()
export const wordOf=n=>letters[Math.floor(n/L/L)%L]+letters[Math.floor(n/L)%L]+letters[n%L]
// The plate of the car with this id: {n: 1 to 999, l: three letters}. over: numbers the server gave to a car instead ({id: n}).
export function plateOf(id,over=null){
  const key=carKey(id);let q=known.get(key)
  if(!q){
    if(known.size>4000)known.clear()
    let l;for(let i=0;;i++){l=wordOf(hash('b2223:'+i+key)%(L*L*L));if(clean(l))break}
    known.set(key,q={n:1+hash('number:'+key)%999,l})
  }
  const n=over?.[key];return n?{n,l:q.l}:q
}
export const three=n=>String(n).padStart(3,'0')
export const textOf=q=>three(q.n)+' '+q.l

// ---- The picture: 5 x 8 cells of one size: the ten digits, the letters, the blue band and an empty one.
export const atlas={cols:8,rows:5,cell:[48,80]},band=10+L,blank=band+1
export const cellOf=c=>c>='0'&&c<='9'?+c:10+letters.indexOf(c)
// A plate from left to right, in metres: the band, three digits, a gap, three letters. Each: [from, to, which of the seven it is].
export const size=[.52,.113]
const wide=.066,gap=.022,start=.046,edge=(size[0]-start-6*wide-gap)/2
export const slots=[[0,start,0],[start,start+edge,7]]
for(let i=0;i<6;i++){const x=start+edge+i*wide+(i>2?gap:0);if(i===3)slots.push([x-gap,x,7]);slots.push([x,x+wide,i+1])}
slots.push([slots.at(-1)[1],size[0],7])
// B2362: a motorcycle's, nearly square: the digits over the letters. The same ten strips in the same order, each: [from, to, lower edge, upper edge].
export const small=new Set(['Moto','Sidecar']),smallSize=[.18,.118]
const row=smallSize[1]/2,own=.039,first=.036,side=(smallSize[0]-3*own)/2
export const smallSlots=slots.map(([,,which],i)=>{
  const top=which<4||i===5,x=which===0?[0,first]:which<4?[first+(which-1)*own,first+which*own]:which<7?[side+(which-4)*own,side+(which-3)*own]:i===1?[0,side]:i===5?[first+3*own,smallSize[0]]:[smallSize[0]-side,smallSize[0]]
  return [...x,top?row:0,top?2*row:row]
})
// As wide as a long plate whose letters are as large: for whoever asks how well it is read.
export const smallReads=size[0]*row/size[1]
// A trailer has a number of its own, made from the lorry's id.
export const trailerId=id=>carKey(id)+'+h',lorryOf=id=>id.replace(/\+h$/,'')
// The seven cells of a plate as two numbers for the shader: digits (1000 more: in two rows), letters.
export const packed=(q,two=false)=>[q.n+(two?1000:0),cellOf(q.l[0])*4096+cellOf(q.l[1])*64+cellOf(q.l[2])]

// ---- Where a car's plates are: the models have them as empty white sheets of about half a metre by ten centimetres at either end.
// pos, color: of the baked shape; index: or none. Gives [{x, y, z, w, h, way: -1 the front, 1 the rear, lean: how far z goes with a metre up}].
const white=[1,.947,.807] // 0xfff9e9 in linear light
// two: a motorcycle's small one is looked for, which it has at the rear only.
export function platesIn(pos,color,index=null,two=false){
  const n=index?index.length:pos.length/3,end=two?.8:1,at=index?i=>index[i]:i=>i,up=[],key=new Map(),tris=[]
  const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
  const id=v=>{const k=Math.round(pos[v*3]*500)+','+Math.round(pos[v*3+1]*500)+','+Math.round(pos[v*3+2]*500);let i=key.get(k);if(i===undefined){key.set(k,i=up.length);up.push(i)}return i}
  for(let i=0;i<n;i+=3){
    const a=at(i),b=at(i+1),c=at(i+2),za=pos[a*3+2]
    if(za>-end&&za<end||Math.abs(color[a*3+1]-white[1])>.02||Math.abs(color[a*3+2]-white[2])>.02)continue
    const r=color[a*3];if(Math.abs(r-2*Math.floor(r*.5)-white[0])>.02&&Math.abs(r-white[0])>.02)continue
    // Facing the front or the rear.
    const ux=pos[b*3]-pos[a*3],uy=pos[b*3+1]-pos[a*3+1],uz=pos[b*3+2]-za,vx=pos[c*3]-pos[a*3],vy=pos[c*3+1]-pos[a*3+1],vz=pos[c*3+2]-za
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nz*za<=0||nz*nz<.35*(nx*nx+ny*ny+nz*nz))continue
    const i0=root(id(a)),i1=root(id(b));up[i1]=i0;up[root(id(c))]=root(i0);tris.push(a,b,c)
  }
  const boxes=new Map()
  for(const v of tris){
    const r=root(id(v)),x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2];let b=boxes.get(r);if(!b)boxes.set(r,b={x0:9,x1:-9,y0:99,y1:-99,list:[]})
    b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);b.y0=Math.min(b.y0,y);b.y1=Math.max(b.y1,y);b.list.push(y,z)
  }
  const out=[]
  for(const b of boxes.values()){
    const w=b.x1-b.x0,h=b.y1-b.y0;if(two?w<.15||w>.24||h<.08||h>.16||b.list[1]<0:w<.42||w>.6||h<.075||h>.14)continue
    // z over y, a straight line through its corners; then forward until no corner stands before it.
    const m=b.list.length/2,way=b.list[1]<0?-1:1;let sy=0,sz=0,yy=0,yz=0
    for(let i=0;i<b.list.length;i+=2){sy+=b.list[i];sz+=b.list[i+1]}sy/=m;sz/=m
    for(let i=0;i<b.list.length;i+=2){const y=b.list[i]-sy;yy+=y*y;yz+=y*(b.list[i+1]-sz)}
    const lean=yy>1e-9?Math.max(-.6,Math.min(.6,yz/yy)):0,y=(b.y0+b.y1)/2;let z=-Infinity
    for(let i=0;i<b.list.length;i+=2)z=Math.max(z,(b.list[i+1]-(b.list[i]-y)*lean)*way)
    out.push({x:(b.x0+b.x1)/2,y,z:z*way,w,h,way,lean})
  }
  // One at each end, the widest.
  return [-1,1].map(way=>out.filter(q=>q.way===way).sort((a,b)=>b.w-a.w)[0]).filter(Boolean)
}
