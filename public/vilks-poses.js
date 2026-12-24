// B1798: how a figure stands in a Vilks clip: twenty numbers, the same ones a player's own clip keeps of each moment
// (vilks-tape-rules.js), so that a pose of the scripts and one that was really struck go through one hand (vilks-art.js).
// Pure, and nothing here makes garbage: a pose writes into the numbers it is given.
// bx by bz: the trunk (+x leans back); dy: the whole figure up; hx hy: the head (+x looks up); the arms forward (x) and
// out to the side (o), left and right; the elbows (f, fo); the thighs forward (l) and apart (lo); the knees (s, back is -).
export const names=['bx','by','bz','dy','hx','hy','aL','oL','aR','oR','fL','fR','foL','foR','lL','lR','sL','sR','loL','loR']
export const size=names.length
const at=Object.fromEntries(names.map((n,i)=>[n,i]))
const base=o=>{const v=new Float32Array(size);v[at.oL]=v[at.oR]=.13;v[at.loL]=v[at.loR]=.05;v[at.sL]=v[at.sR]=-.05;for(const k in o)v[at[k]]=o[k];return v}
const {sin,cos,min,max,abs,PI}=Math
const {bx,by,bz,dy,hx,hy,aL,oL,aR,oR,fL,fR,lL,lR,sL,sR}=at
// name: [the still pose, what moves in it at t seconds]
const steps=(v,t,k,much)=>{const s=sin(t*k),c=cos(t*k);v[lL]=.1+much*s;v[lR]=.1-much*s;v[sL]=-1.3*much*max(0,c);v[sR]=-1.3*much*max(0,-c);v[aL]=-much*s;v[aR]=much*s;v[by]=.1*s;v[dy]=.02*cos(2*t*k)}
const list={
  stand:[base({}),(v,t)=>{v[bx]=.015*sin(t*1.7)}],
  walk:[base({}),(v,t)=>steps(v,t,8.5,.5)],
  run:[base({bx:-.22,fL:1.4,fR:1.4}),(v,t)=>steps(v,t,13,.95)],
  sneak:[base({bx:-.35,aL:.9,aR:.9,fL:1.1,fR:1.1,dy:-.06}),(v,t)=>{const s=sin(t*4);v[lL]=.35+.4*s;v[lR]=.35-.4*s;v[sL]=-.6-.3*s;v[sR]=-.6+.3*s;v[hy]=.5*sin(t*2)}],
  wave:[base({oR:2.5,fR:.2}),(v,t)=>{v[oR]=2.55+.3*sin(t*9);v[bz]=.03*sin(t*2)}],
  point:[base({aR:1.4,oR:.55,hy:-.4}),(v,t)=>{v[aR]=1.4+.06*sin(t*5)}],
  show:[base({aR:1.1,oR:.8,aL:.5,fL:.9,hy:-.3}),(v,t)=>{v[oR]=.8+.15*sin(t*2.2);v[hy]=-.3+.25*sin(t*1.1)}],
  talk:[base({aL:.5,aR:.6,fL:1.2,fR:1.2}),(v,t)=>{v[aR]=.6+.25*sin(t*5);v[aL]=.5+.2*sin(t*4+1);v[hx]=.06*sin(t*6);v[hy]=.15*sin(t*1.7)}],
  cheer:[base({oL:2.7,oR:2.7,fL:.2,fR:.2}),(v,t)=>{const u=abs(sin(t*7));v[dy]=.12*u;v[oL]=2.7+.2*sin(t*7);v[oR]=2.7-.2*sin(t*7)}],
  dance:[base({aL:1,aR:1,fL:1.5,fR:1.5,loL:.14,loR:.14}),(v,t)=>{const s=sin(t*7);v[bz]=.16*s;v[by]=.3*sin(t*3.5);v[aL]=1+.6*s;v[aR]=1-.6*s;v[dy]=-.04+.05*abs(s);v[sL]=-.3*max(0,s)-.1;v[sR]=-.3*max(0,-s)-.1;v[lL]=.25*max(0,s)+.05;v[lR]=.25*max(0,-s)+.05;v[hx]=.1*s}],
  disco:[base({loL:.2,loR:.2}),(v,t)=>{const up=max(0,min(1,.5+2*sin(t*4.4))),s=sin(t*8.8);v[oR]=.5+2*up;v[aR]=.9-.6*up;v[oL]=.75;v[aL]=-.35;v[fL]=1.3;v[bz]=.14-.28*up;v[dy]=-.03+.03*abs(s);v[hy]=.3-.8*up;v[sL]=v[sR]=-.12-.12*abs(s);v[lL]=v[lR]=.1+.08*abs(s)}],
  sit:[base({dy:-.46,lL:1.5,lR:1.5,sL:-1.5,sR:-1.5,aL:.55,aR:.55,fL:.5,fR:.5}),(v,t)=>{v[hy]=.1*sin(t)}],
  sitwave:[base({dy:-.46,lL:1.5,lR:1.5,sL:-1.2,sR:-1.2,aL:.55,fL:.5,oR:2.5}),(v,t)=>{v[oR]=2.5+.3*sin(t*9)}],
  squat:[base({dy:-.42,bx:-.45,lL:1.75,lR:1.75,sL:-2.1,sR:-2.1,aL:1.1,aR:1.1,fL:.4,fR:.4}),()=>{}],
  hold:[base({aL:1.05,aR:1.05,fL:.75,fR:.75,oL:-.05,oR:-.05}),(v,t)=>{v[bx]=.015*sin(t*1.7)}],
  offer:[base({aR:1.35,oR:.05,fR:.15,hx:-.05}),(v,t)=>{v[aR]=1.35+.05*sin(t*3)}],
  eat:[base({aR:.95,oR:-.2,fR:2}),(v,t)=>{const s=max(0,sin(t*4));v[fR]=1.75+.45*s;v[hx]=-.08*s}],
  shrug:[base({aL:.45,aR:.45,oL:.55,oR:.55,fL:1.35,fR:1.35,hx:.05}),(v,t)=>{v[dy]=.02*max(0,sin(t*3));v[bz]=.05*sin(t*1.5)}],
  facepalm:[base({aR:1.25,oR:-.35,fR:2.05,hx:-.4,bx:-.1}),(v,t)=>{v[hy]=.12*sin(t*3)}],
  crossed:[base({aL:.75,aR:.8,oL:-.3,oR:-.3,fL:1.5,fR:1.55,hx:-.05}),(v,t)=>{v[lR]=.12*max(0,sin(t*9))}],
  hips:[base({aL:-.35,aR:-.35,oL:.75,oR:.75,fL:1.4,fR:1.4}),(v,t)=>{v[by]=.12*sin(t*1.4)}],
  phone:[base({aR:.75,oR:-.1,fR:1.35,hx:-.42}),(v,t)=>{v[fR]=1.35+.03*sin(t*8)}],
  shiver:[base({aL:.8,aR:.8,oL:-.25,oR:-.25,fL:1.7,fR:1.7,bx:-.12}),(v,t)=>{v[bz]=.05*sin(t*38);v[hy]=.06*sin(t*41)}],
  ride:[base({aL:1.15,aR:1.15,oL:.05,oR:.05,fL:.15,fR:.15,lL:.12,lR:-.12,sL:-.12,sR:-.05}),(v,t)=>{v[bz]=.02*sin(t*3)}],
  flail:[base({loL:.4,loR:.4}),(v,t)=>{v[oL]=1.7+.9*sin(t*17);v[oR]=1.7+.9*cos(t*15);v[lL]=.5*sin(t*13);v[lR]=-.5*sin(t*12);v[sL]=v[sR]=-.6}],
  flat:[base({oL:1.2,oR:1.35,loL:.3,loR:.35,aL:.1,aR:.05}),(v,t)=>{v[hx]=.03*sin(t*2)}],
  kick:[base({oL:.6,oR:.6,loL:.15,loR:.15}),(v,t)=>{const s=sin(t*9);v[lL]=.5*s;v[lR]=-.5*s;v[sL]=v[sR]=-.35}],
  lift:[base({oL:2.75,oR:2.75,loL:.18,loR:.18}),(v,t)=>{v[bz]=.03*sin(t*11);v[sL]=v[sR]=-.12;v[lL]=v[lR]=.1}],
  strain:[base({bx:-.75,aL:1.05,aR:1.05,oL:.25,oR:.25,loL:.2,loR:.2,lL:.5,lR:.5,sL:-.75,sR:-.75,dy:-.09}),(v,t)=>{v[bz]=.03*sin(t*31);v[hx]=.35}],
  pull:[base({bx:.3,aL:1.2,aR:1.2,oL:-.05,oR:-.05,fL:.5,fR:.5,lL:.35,lR:-.1,sL:-.2,sR:-.2}),(v,t)=>{v[bx]=.3+.12*sin(t*6);v[fL]=v[fR]=.5+.35*max(0,sin(t*6))}],
  dragged:[base({bx:.35,aL:1.5,aR:1.5,oL:-.1,oR:-.1,lL:.55,lR:.45,sL:-.1,sR:-.1}),(v,t)=>{v[bz]=.07*sin(t*12)}],
  nod:[base({}),(v,t)=>{v[hx]=-.3*max(0,sin(t*3.2))}],
  bow:[base({bx:-.8,aL:.3,aR:1,oR:-.2,fR:1.3,hx:-.2}),()=>{}],
  scared:[base({aL:1.5,aR:1.5,oL:.35,oR:.35,fL:1.2,fR:1.2,bx:.2}),(v,t)=>{v[bz]=.03*sin(t*30)}],
  handsup:[base({oL:2.6,oR:2.6,fL:.35,fR:.35}),(v,t)=>{v[dy]=.01*sin(t*25)}],
  slip:[base({bx:.35,oL:1.3,oR:1.5}),(v,t)=>{const s=sin(t*15);v[lL]=.7*s;v[lR]=-.7*s;v[sL]=v[sR]=-.2;v[oL]=1.3+.6*sin(t*11);v[oR]=1.4-.6*sin(t*12)}],
  sing:[base({aL:.55,aR:1,oL:.7,fR:1.5,oR:-.2,hx:.25}),(v,t)=>{v[bz]=.1*sin(t*2.2);v[oL]=.8+.4*sin(t*2.2);v[hx]=.2+.1*sin(t*6)}],
  sweep:[base({bx:-.2,aL:.9,aR:.7,fL:.6,fR:.5}),(v,t)=>{v[by]=.35*sin(t*5)}],
  flip:[base({aR:.9,fR:.5}),(v,t)=>{v[aR]=.9+.35*max(0,sin(t*2.1))}]
}
export const poses=Object.keys(list)
export const isPose=n=>Object.hasOwn(list,n)
export function pose(name,t,out){
  const p=list[name]||list.stand;out.set(p[0]);p[1](out,t);return out
}
export const mix=(a,b,k,out)=>{for(let i=0;i<size;i++)out[i]=a[i]+(b[i]-a[i])*k;return out}
