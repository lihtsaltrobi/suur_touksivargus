// B2083, B2084: the pictures the casino's rooms share, drawn on one canvas: the layouts of the tables, the wheel, the machines' screens with the
// game's own themes, cards, signs, carpets and stone. at(name) gives the place [u0,v0,u1,v1]. painting() draws it a thing a step.
import {paper} from '../../paper.js'
import {T} from '../../art.js'
import {order as wheelOrder,reds,cloth as C} from '../../roulette-rules.js'

const S=2048,places={roulette:[0,0,1024,512],wheel:[1024,0,512,512],jack:[0,512,1024,640],fortune:[1536,0,512,512],scooter:[1024,512,256,384],sprat:[1280,512,256,384],tram:[1536,512,256,384],song:[1792,512,256,384],
  top0:[1024,896,256,128],top1:[1280,896,256,128],top2:[1536,896,256,128],top3:[1792,896,256,128],cards:[0,1152,512,180],numbers:[1024,1024,256,512],plate:[1280,1024,768,192],plate2:[1280,1216,768,192],plate3:[1280,1408,768,128],
  white:[522,1162,60,60],age:[620,1156,172,172],carpet:[0,1340,256,256],green:[256,1340,256,256],marble:[512,1340,256,256],slate:[768,1340,256,256],medal:[0,1600,444,444],poker:[448,1600,570,285],
  ...Object.fromEntries(['GARDEROOB','TUALETID','POKKER','LIFT','VIP','PRIVAATSAAL','TÖÖTAJATELE','AVAME PEAGI'].map((n,i)=>[n,[1024+(i%2)*512,1540+(i>>1)*96,512,96]])),soon:[1024,1924,512,120],rules:[1536,1924,512,120],last:[448,1890,570,154]}
export const at=name=>{const [x,y,w,h]=places[name],e=1.5;return [(x+e)/S,1-(y+h-e)/S,(x+w-e)/S,1-(y+e)/S]}
export {wheelOrder,reds}
const F='Fredoka, Nunito, sans-serif'

function text(g,s,x,y,size,fill,{a=0,font=F,weight=700,align='center',space=0}={}){g.save();g.translate(x,y);g.rotate(a);g.font=`${weight} ${size}px ${font}`;g.fillStyle=fill;g.textAlign=align;g.textBaseline='middle';if(space&&'letterSpacing' in g)g.letterSpacing=space+'px';g.fillText(s,0,0);g.restore()}
function scooter(g,x,y,s,c='#0ae08b'){g.save();g.translate(x,y);g.scale(s,s);g.lineCap='round';g.lineJoin='round';g.strokeStyle='#141820';g.lineWidth=17;const p=()=>{g.beginPath();g.moveTo(-34,30);g.lineTo(22,30);g.lineTo(34,-42);g.lineTo(18,-46);g.moveTo(34,-42);g.lineTo(46,-38);g.stroke()};p();g.strokeStyle=c;g.lineWidth=9;p();for(const u of [-36,34]){g.fillStyle='#141820';g.beginPath();g.arc(u,36,13,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(u,36,5,0,7);g.fill()}g.restore()}
function sprat(g,x,y,s,a=0){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);const q=g.createLinearGradient(0,-16,0,16);q.addColorStop(0,'#2f6f8c');q.addColorStop(.45,'#dff1f6');q.addColorStop(1,'#9fb9c6');g.fillStyle=q;g.beginPath();g.moveTo(-46,0);g.quadraticCurveTo(-8,-24,34,0);g.lineTo(54,-15);g.lineTo(49,0);g.lineTo(54,15);g.lineTo(34,0);g.quadraticCurveTo(-8,24,-46,0);g.fill();g.fillStyle='#10202a';g.beginPath();g.arc(-32,-3,3.6,0,7);g.fill();g.restore()}
function tram(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle='#e8e2d0';g.lineWidth=4;g.beginPath();g.moveTo(-14,-40);g.lineTo(0,-54);g.lineTo(14,-40);g.stroke();g.fillStyle='#f2c14e';g.beginPath();g.roundRect(-38,-40,76,70,14);g.fill();g.fillStyle='#2f6fd0';g.fillRect(-38,2,76,16);g.fillStyle='#bfe6f2';g.beginPath();g.roundRect(-30,-31,60,28,6);g.fill();g.fillStyle='#fff';for(const u of [-24,24]){g.beginPath();g.arc(u,10,5,0,7);g.fill()}g.fillStyle='#23262d';g.fillRect(-32,30,64,7);g.restore()}
function arch(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#fff3d0';g.beginPath();g.moveTo(-52,30);g.quadraticCurveTo(-46,-46,30,-46);g.quadraticCurveTo(52,-40,54,30);g.lineTo(40,30);g.quadraticCurveTo(24,-18,-52,30);g.fill();g.strokeStyle='#c4483a';g.lineWidth=4;for(let i=0;i<5;i++){g.beginPath();g.moveTo(-36+i*17,22-i*5);g.lineTo(-16+i*13,-36-i*2);g.stroke()}g.fillStyle='#ffd04a';for(let i=0;i<7;i++){g.beginPath();g.arc(-36+i*12,40-(i%2)*7,5,0,7);g.fill()}g.restore()}
function seven(g,x,y,s){text(g,'7',x+2,y+4,92*s,'#5a0f14');text(g,'7',x,y,92*s,'#ff4438')}
function amber(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);const q=g.createRadialGradient(-10,-14,4,0,0,40);q.addColorStop(0,'#fff0a8');q.addColorStop(.5,'#ffab2e');q.addColorStop(1,'#b2520c');g.fillStyle=q;g.beginPath();g.ellipse(0,0,30,38,.3,0,7);g.fill();g.fillStyle='#4a230a';g.beginPath();g.ellipse(4,6,5,9,.6,0,7);g.fill();g.restore()}
function oak(g,x,y,s,c='#ffd36a',a=0){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);g.fillStyle=c;g.beginPath();g.moveTo(0,50);for(const [r,h] of [[10,34],[26,26],[15,14],[32,2],[17,-8],[27,-24],[11,-30],[0,-50]])g.quadraticCurveTo(r+7,h+5,r,h);for(const [r,h] of [[11,-30],[27,-24],[17,-8],[32,2],[15,14],[26,26],[10,34],[0,50]])g.quadraticCurveTo(-r-7,h-5,-r,h);g.fill();g.restore()}
const icons=[scooter,sprat,tram,arch]
function machine(g,name,i,bg,fg,title){
  const [x,y,w,h]=places[name],q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,bg[0]);q.addColorStop(1,bg[1]);g.fillStyle=q;g.fillRect(x,y,w,h)
  text(g,title,x+w/2,y+34,36,fg);const X=x+14,W=(w-28)/3
  g.fillStyle='#fff8e6';g.beginPath();g.roundRect(X-4,y+62,w-20,236,12);g.fill()
  for(let c=0;c<3;c++){
    const r=g.createLinearGradient(0,y+66,0,y+294);r.addColorStop(0,'#a99f8a');r.addColorStop(.22,'#fffdf4');r.addColorStop(.78,'#fffdf4');r.addColorStop(1,'#a99f8a');g.fillStyle=r;g.fillRect(X+c*W+2,y+66,W-4,228)
    for(let k=0;k<3;k++){const u=X+c*W+W/2,v=y+104+k*76,n=k===1?0:1+(c*2+k+i)%3;[()=>icons[i](g,u,v,i===1?.66:.7),()=>seven(g,u,v+4,.72),()=>amber(g,u,v,.72),()=>icons[(i+1)%4](g,u,v,i===0?.58:.66)][n]()}
  }
  g.strokeStyle='#ff4438';g.lineWidth=5;g.strokeRect(X-2,y+143,w-24,76)
  g.fillStyle='#0a0d14';g.beginPath();g.roundRect(x+14,y+312,w-28,56,10);g.fill();text(g,'KREDIIT',x+26,y+328,15,'#9fb0c4',{align:'left'});text(g,['480','1250','90','760'][i],x+w-26,y+342,34,'#ffd36a',{align:'right'})
}
// The cloth of roulette, 1024 × 512 for 3 × 1.5 m (roulette-rules.js cloth); also drawn sharper for who sits at it (rulett/table.js).
export function cloth(g,felt,line){
  g.fillStyle=felt;g.fillRect(0,0,1024,512);g.strokeStyle=line;g.lineWidth=5;g.lineJoin='round'
  const {x:X,y:Y,w:W,h:H}=C,cell=(x,y,w,h,fill)=>{if(fill){g.fillStyle=fill;g.fillRect(x+4,y+4,w-8,h-8)}g.strokeRect(x,y,w,h)}
  g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X-70,Y+20,X-70,Y+H*1.5);g.quadraticCurveTo(X-70,Y+H*3-20,X,Y+H*3);g.closePath();g.fillStyle='#17824c';g.fill();g.stroke();text(g,'0',X-34,Y+H*1.5,54,'#fff',{a:-Math.PI/2})
  for(let i=0;i<12;i++)for(let r=0;r<3;r++){const n=i*3+3-r;cell(X+i*W,Y+r*H,W,H,reds.has(n)?'#c4242c':'#15171c');text(g,String(n),X+i*W+W/2,Y+r*H+H/2+2,38,'#fff',{a:-Math.PI/2})}
  for(let r=0;r<3;r++){cell(X+12*W,Y+r*H,W+10,H);text(g,'2 : 1',X+12*W+W/2+5,Y+r*H+H/2,24,line,{a:-Math.PI/2})}
  for(let i=0;i<3;i++){cell(X+i*4*W,Y+3*H,W*4,58);text(g,(i+1)+'. TOSIN',X+i*4*W+W*2,Y+3*H+31,30,line,{space:3})}
  ;['1–18','PAAR','','','PAARITU','19–36'].forEach((s,i)=>{cell(X+i*2*W,Y+3*H+58,W*2,58,i===2?'#c4242c':i===3?'#15171c':null);if(s)text(g,s,X+i*2*W+W,Y+3*H+89,26,line)})
  
}
export function sheet(print,size=1){const job=painting(print,size);for(;;){const r=job.next();if(r.done)return r.value}}
export function* painting({felt,line,plate,plateInk,name,motto},size=1){
  const c=paper(S*size,S*size),g=c.getContext('2d');g.scale(size,size) // painted by the processor: it goes to the card in strips (paper.js sending)
  // ---- Roulette with one zero: 1024 × 512 for 3 × 1.5 m.
  cloth(g,felt,line)
  yield
  // ---- The wheel from above and the wheel of fortune.
  {
    const x=1280,y=256,n=37;g.fillStyle='#2a1810';g.fillRect(1024,0,512,512)
    for(let i=0;i<n;i++){const a=(i-.5)/n*Math.PI*2-Math.PI/2,b=(i+.5)/n*Math.PI*2-Math.PI/2,v=wheelOrder[i];g.fillStyle=v===0?'#17824c':reds.has(v)?'#c4242c':'#15171c';g.beginPath();g.arc(x,y,246,a,b);g.arc(x,y,120,b,a,true);g.fill();text(g,String(v),x+Math.cos((a+b)/2)*218,y+Math.sin((a+b)/2)*218,25,'#fff',{a:(a+b)/2+Math.PI/2});g.strokeStyle='#e8c878';g.lineWidth=3;g.beginPath();g.moveTo(x+Math.cos(a)*120,y+Math.sin(a)*120);g.lineTo(x+Math.cos(a)*246,y+Math.sin(a)*246);g.stroke()}
    g.lineWidth=6;for(const r of [120,186,248]){g.beginPath();g.arc(x,y,r,0,7);g.stroke()}const q=g.createRadialGradient(x-30,y-40,8,x,y,120);q.addColorStop(0,'#b8783e');q.addColorStop(1,'#4a2815');g.fillStyle=q;g.beginPath();g.arc(x,y,118,0,7);g.fill()
  }
  {
    const x=1792,y=256,n=16,k=['#d43a34','#f5b93a','#1f7a5a','#2f6fd0','#8a4bc4','#f0ece0','#e2772a','#15171c'];g.fillStyle='#1a120c';g.fillRect(1536,0,512,512)
    for(let i=0;i<n;i++){const a=(i-.5)/n*Math.PI*2-Math.PI/2,b=(i+.5)/n*Math.PI*2-Math.PI/2,m=(a+b)/2;g.fillStyle=k[i*3%8];g.beginPath();g.moveTo(x,y);g.arc(x,y,248,a,b);g.fill();g.strokeStyle='#ffe2a0';g.lineWidth=4;g.stroke();g.save();g.translate(x+Math.cos(m)*178,y+Math.sin(m)*178);g.rotate(m+Math.PI/2);i%4===0?icons[i/4|0](g,0,0,.62):text(g,['€50','€200','×2','€500','RIIE','€100','€1000','AUTO'][i%8],0,0,i%8===7?34:30,k[i*3%8]==='#f0ece0'||k[i*3%8]==='#f5b93a'?'#2a1810':'#fff');g.restore()}
    g.fillStyle='#e8c878';g.beginPath();g.arc(x,y,44,0,7);g.fill()
  }
  yield
  // ---- Blackjack: 1024 × 640 for a half-moon 2.8 × 1.75 m; the dealer's side is the top.
  {
    const [x,y,w,h]=places.jack;g.fillStyle=felt;g.fillRect(x,y,w,h);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.textAlign='center';g.textBaseline='middle'
    const bend=(s,r,size,fill,space)=>{g.font=`700 ${size}px ${F}`;g.fillStyle=fill;const W=[...s].map(ch=>g.measureText(ch).width+space),all=W.reduce((p,q)=>p+q,0);let a=all/r/2;[...s].forEach((ch,i)=>{const m=a-W[i]/r/2;a-=W[i]/r;g.save();g.translate(x+w/2-Math.sin(m)*r,y+20+Math.cos(m)*r);g.rotate(m);g.fillText(ch,0,0);g.restore()})}
    // Read from the players' side: the letters stand on the curve towards the dealer.
    bend([...'BLACKJACK MAKSAB 3 : 2'].join(''),228,38,line,5);bend('DIILER VÕTAB 16 PEAL, SEISAB 17 PEAL',270,19,line,3) // B2081: the cards lie between this and the circles
    g.strokeStyle=line;g.lineWidth=4;for(const r of [198,291]){g.beginPath();g.arc(x+w/2,y+20,r,.32,Math.PI-.32);g.stroke()}
    for(let i=0;i<5;i++){const a=Math.PI*(.14+.18*i),u=x+w/2+Math.cos(a)*452,v=y+20+Math.sin(a)*452;g.save();g.translate(u,v);g.rotate(a-Math.PI/2);g.lineWidth=5;g.beginPath();g.arc(0,0,46,0,7);g.stroke();g.lineWidth=2;g.beginPath();g.arc(0,0,38,0,7);g.stroke();g.restore()}
    g.restore()
  }
  yield
  machine(g,'scooter',0,['#0a4f3c','#04201c'],'#5dffb8','TÕUKSIRALLI');yield;machine(g,'sprat',1,['#0e4a78','#061d38'],'#bff1ff','KULDKILU');yield;machine(g,'tram',2,['#7a1f2a','#2c0a12'],'#ffd36a','VIIMANE TRAMM');yield;machine(g,'song',3,['#5a2a86','#200c38'],'#ffc9f0','LAULUPIDU');yield
  ;[['#0ae08b','#06382a',scooter],['#36c0f0','#062a48',sprat],['#ffb52e','#4a1210',tram],['#e26bff','#2a0c46',arch]].forEach(([a,b,f],i)=>{const [x,y,w,h]=places['top'+i];const q=g.createRadialGradient(x+w/2,y+h/2,8,x+w/2,y+h/2,150);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(x,y,w,h);g.save();g.globalAlpha=.3;g.fillStyle='#fff';for(let k=0;k<12;k++){g.beginPath();g.moveTo(x+w/2,y+h/2);const t=k/12*Math.PI*2;g.lineTo(x+w/2+Math.cos(t)*200,y+h/2+Math.sin(t)*200);g.lineTo(x+w/2+Math.cos(t+.24)*200,y+h/2+Math.sin(t+.24)*200);g.fill()}g.restore();f(g,x+w/2,y+h/2+4,1.02)})
  // Four cards.
  {const [x,y]=places.cards;[['A','♠'],['K','♥'],['10','♦'],['7','♣']].forEach(([n,s],i)=>{g.fillStyle='#fffdf6';g.fillRect(x+i*128,y,128,180);const f=i===1||i===2?'#c4242c':'#15171c';text(g,n,x+i*128+34,y+34,44,f);text(g,s,x+i*128+70,y+112,86,f,{font:'sans-serif'})})}
  // The board of the last numbers.
  {const [x,y,w,h]=places.numbers;g.fillStyle='#0b0e14';g.fillRect(x,y,w,h);[17,32,0,8,21,36].forEach((n,i)=>{g.fillStyle=n===0?'#17824c':reds.has(n)?'#c4242c':'#262a33';g.beginPath();g.roundRect(x+(i?64:28),y+(i?96+i*66:22),i?128:200,i?58:120,12);g.fill();text(g,String(n),x+128,y+(i?126+i*66:86),i?44:104,'#fff')})}
  const words=(p,s,size,o)=>{const [x,y,w,h]=places[p];g.fillStyle=plate;g.fillRect(x,y,w,h);text(g,s,x+w/2,y+h/2+4,size,plateInk,o)}
  words('plate',name,name.length>9?86:104,{space:10});words('plate2','KASSA',120,{space:26});words('plate3',motto,44,{space:3,weight:600})
  yield
  // ---- B2084: a white spot, the sign of the grown-ups' door, carpets and stone that repeat, the foyer's star, signs.
  {const [x,y,w,h]=places.white;g.fillStyle='#fff';g.fillRect(x-6,y-6,w+12,h+12)}
  {const [x,y,w,h]=places.age;g.fillStyle=plate;g.fillRect(x,y,w,h);g.strokeStyle=plateInk;g.lineWidth=7;g.beginPath();g.arc(x+w/2,y+h/2,70,0,7);g.stroke();text(g,'21+',x+w/2,y+h/2+4,68,plateInk)}
  const cut=(n,f)=>{const [x,y,w,h]=places[n];g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);f(w,h);g.restore()}
  for(const [n,base,a,b] of [['carpet','#5a1420','#7c2430','#a0642c'],['green','#12402f','#1f5a42','#2a6b4d']]){cut(n,(w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(const [q,s] of [[0,1.1]])oak(g,(i+(j%2?.5:0))*w/2,j*h/2,s,(i%2+j)%2?a:b,j%2?.5:-.4)});yield}
  let seed=7;const r=()=>(seed=seed*16807%2147483647)/2147483647
  for(const [n,base,dark,light] of [['marble','#efe3c9','150,116,70','255,252,240'],['slate','#12402f','8,30,22','70,130,100']]){cut(n,(w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<9;i++){g.strokeStyle=`rgba(${i%2?dark:light},${.14+r()*.18})`;g.lineWidth=2+r()*7;g.beginPath();let x=r()*w,y=-20;g.moveTo(x,y);while(y<h+20){x+=(r()-.45)*70;y+=30+r()*30;g.lineTo(x,y)}g.stroke()}g.strokeStyle='rgba(90,66,36,.45)';g.lineWidth=4;g.strokeRect(0,0,w,h)});yield}
  cut('medal',(w,h)=>{g.fillStyle='#efe3c9';g.fillRect(0,0,w,h);g.translate(w/2,h/2);const ring=(q,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,q,0,7);g.fill()};ring(216,'#d9a441');ring(210,'#12402f');ring(186,'#d9a441');ring(182,'#efe3c9')
    for(let i=0;i<32;i++){const a=i/32*Math.PI*2,b=Math.PI/32,q=i%2?150:180;g.fillStyle=i%2?'#7a4a24':'#12402f';g.beginPath();g.moveTo(Math.cos(a-b)*84,Math.sin(a-b)*84);g.lineTo(Math.cos(a)*q,Math.sin(a)*q);g.lineTo(Math.cos(a+b)*84,Math.sin(a+b)*84);g.fill();g.strokeStyle='#d9a441';g.lineWidth=2;g.stroke()}
    ring(92,'#d9a441');ring(87,'#12402f');for(let i=0;i<4;i++){g.save();g.rotate(i*Math.PI/2);oak(g,0,-42,.72,'#d9a441');g.restore()}})
  yield
  cut('poker',(w,h)=>{g.fillStyle=felt;g.fillRect(0,0,w,h);g.strokeStyle=line;g.lineWidth=4;g.beginPath();g.roundRect(70,52,w-140,h-104,90);g.stroke();for(let i=0;i<5;i++)g.strokeRect(w/2-154+i*64,h/2-44,52,76);text(g,name,w/2,h-78,24,line,{space:6})})
  const board=(n,s,q,o)=>{const [x,y,w,h]=places[n];g.fillStyle=plate;g.fillRect(x,y,w,h);g.strokeStyle='#d9a441';g.lineWidth=4;g.strokeRect(x+7,y+7,w-14,h-14);text(g,s,x+w/2,y+h/2+3,q,plateInk,o)}
  for(const n of ['GARDEROOB','TUALETID','POKKER','LIFT','VIP','PRIVAATSAAL'])board(n,n,52,{space:n==='VIP'?30:8});board('TÖÖTAJATELE','AINULT TÖÖTAJATELE',36,{space:2});board('AVAME PEAGI','AVAME PEAGI',52,{space:4})
  board('soon','VIP · AVAME PEAGI',42,{space:2});board('rules','AINULT TÄISKASVANUTELE',33,{space:1});yield
  cut('last',(w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#2a0a04');q.addColorStop(1,'#ff9a2a');g.fillStyle=q;g.fillRect(0,0,w,h);for(let i=0;i<34;i++){const x=(i+.5)*w/34,t=.45+.5*Math.abs(Math.sin(i*2.3)),e=g.createLinearGradient(0,h,0,h*(1-t));e.addColorStop(0,'#ffe08a');e.addColorStop(.5,'#ff8a1e');e.addColorStop(1,'rgba(255,60,0,0)');g.fillStyle=e;g.beginPath();g.moveTo(x-16,h);g.quadraticCurveTo(x-8,h*(1-t*.5),x+Math.sin(i)*8,h*(1-t));g.quadraticCurveTo(x+9,h*(1-t*.5),x+16,h);g.fill()}})
  yield
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t
}
// Shared small pictures: a soft round glow, and a studio seen in polished things.
export function glow(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=10;i++){const t=i/10;q.addColorStop(t,`rgba(255,255,255,${((1-t)**2.2).toFixed(3)})`)}g.fillStyle=q;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
// low, mid, high: the greys of what a polished thing mirrors below, beside and above; streaks: its lamps.
export function studio(paint){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');paint(g);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
export {oak,scooter,sprat,tram,arch,text}
