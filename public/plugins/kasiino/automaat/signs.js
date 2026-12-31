// B2082: the pictures of the machines, drawn by code: six on the reels of each of the four (slots-rules.js themes: a to e, x the bonus), what their bonus
// rounds need besides, and a whole screen as it stands when nobody plays. For the hall's sheet (sheet.js) and the atlas of the machines in play (screen.js).
// A sign is drawn about 0,0 and is about 100 wide and high.
import {themes,seen,signed} from '../../../slots-rules.js'

const F='Fredoka, Nunito, sans-serif',INK='#1b2230',TAU=Math.PI*2
export function text(g,s,x,y,size,fill,{a=0,font=F,weight=700,align='center',space=0}={}){g.save();g.translate(x,y);g.rotate(a);g.font=`${weight} ${size}px ${font}`;g.fillStyle=fill;g.textAlign=align;g.textBaseline='middle';if(space&&'letterSpacing' in g)g.letterSpacing=space+'px';g.fillText(s,0,0);g.restore()}
export function scooter(g,x,y,s,c='#0ae08b'){g.save();g.translate(x,y);g.scale(s,s);g.lineCap='round';g.lineJoin='round';g.strokeStyle='#141820';g.lineWidth=17;const p=()=>{g.beginPath();g.moveTo(-34,30);g.lineTo(22,30);g.lineTo(34,-42);g.lineTo(18,-46);g.moveTo(34,-42);g.lineTo(46,-38);g.stroke()};p();g.strokeStyle=c;g.lineWidth=9;p();for(const u of [-36,34]){g.fillStyle='#141820';g.beginPath();g.arc(u,36,13,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(u,36,5,0,7);g.fill()}g.restore()}
export function sprat(g,x,y,s,a=0,[top,mid,low]=['#2f6f8c','#dff1f6','#9fb9c6']){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);const q=g.createLinearGradient(0,-16,0,16);q.addColorStop(0,top);q.addColorStop(.45,mid);q.addColorStop(1,low);g.fillStyle=q;g.beginPath();g.moveTo(-46,0);g.quadraticCurveTo(-8,-24,34,0);g.lineTo(54,-15);g.lineTo(49,0);g.lineTo(54,15);g.lineTo(34,0);g.quadraticCurveTo(-8,24,-46,0);g.fill();g.fillStyle='#10202a';g.beginPath();g.arc(-32,-3,3.6,0,7);g.fill();g.restore()}
export function tram(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle='#e8e2d0';g.lineWidth=4;g.beginPath();g.moveTo(-14,-40);g.lineTo(0,-54);g.lineTo(14,-40);g.stroke();g.fillStyle='#f2c14e';g.beginPath();g.roundRect(-38,-40,76,70,14);g.fill();g.fillStyle='#2f6fd0';g.fillRect(-38,2,76,16);g.fillStyle='#bfe6f2';g.beginPath();g.roundRect(-30,-31,60,28,6);g.fill();g.fillStyle='#fff';for(const u of [-24,24]){g.beginPath();g.arc(u,10,5,0,7);g.fill()}g.fillStyle='#23262d';g.fillRect(-32,30,64,7);g.restore()}
export function arch(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#fff3d0';g.beginPath();g.moveTo(-52,30);g.quadraticCurveTo(-46,-46,30,-46);g.quadraticCurveTo(52,-40,54,30);g.lineTo(40,30);g.quadraticCurveTo(24,-18,-52,30);g.fill();g.strokeStyle='#c4483a';g.lineWidth=4;for(let i=0;i<5;i++){g.beginPath();g.moveTo(-36+i*17,22-i*5);g.lineTo(-16+i*13,-36-i*2);g.stroke()}g.fillStyle='#ffd04a';for(let i=0;i<7;i++){g.beginPath();g.arc(-36+i*12,40-(i%2)*7,5,0,7);g.fill()}g.restore()}

const path=(g,l,fill,line=INK,w=5)=>{g.beginPath();l.forEach((p,i)=>p.length===2?g[i?'lineTo':'moveTo'](...p):p.length===4?g.quadraticCurveTo(...p):g.bezierCurveTo(...p));if(fill){g.closePath();g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=w;g.stroke()}}
const disc=(g,x,y,r,fill,line=INK,w=5)=>{g.beginPath();g.arc(x,y,r,0,7);if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=w;g.stroke()}}
const slab=(g,x,y,w,h,r,fill,line=INK,l=5)=>{g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(line){g.strokeStyle=line;g.lineWidth=l;g.stroke()}}
const all=[{
  a:g=>scooter(g,-4,4,.98),
  b:g=>{path(g,[[-42,18],[-46,-40,4,-42],[46,-38,42,18]],'#ff5a3c');path(g,[[-42,18],[-20,26,8,18],[10,-4,42,-2],[42,18]],'#bfe6f2');path(g,[[-30,-14],[-12,-32,14,-30]],null,'#ffd9c8',6);path(g,[[-42,18],[42,18]],null);slab(g,-44,18,30,12,5,'#2c3444')},
  c:g=>{slab(g,-22,-48,44,96,14,'#2c3444');[['#ff4438',-28],['#ffc42e',0],['#22d07a',28]].forEach(([c,y])=>disc(g,0,y,11.5,c,INK,3))},
  d:g=>{slab(g,-8,-50,16,14,3,'#8a94a6');disc(g,0,6,38,'#f6f4ec',INK,7);for(let i=0;i<12;i++){const a=i/12*TAU;path(g,[[Math.sin(a)*25,6-Math.cos(a)*25],[Math.sin(a)*31,6-Math.cos(a)*31]],null,INK,i%3?2:5)}path(g,[[0,6],[16,-14]],null,'#e0322c',6);disc(g,0,6,5,INK,null)},
  e:g=>{disc(g,0,0,44,'#20242e',INK);disc(g,0,0,29,'#dfe5ee',INK,4);for(let i=0;i<5;i++){const a=i/5*TAU;path(g,[[0,0],[Math.sin(a)*28,-Math.cos(a)*28]],null,'#7c8798',8)}disc(g,0,0,9,'#0ae08b',INK,4)},
  x:g=>{path(g,[[-34,-48],[-34,50]],null,'#7a4a24',8);const w=16;for(let i=0;i<5;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#fff':'#15171c';g.fillRect(-32+i*w,-44+j*w+Math.sin(i*1.3)*4,w+.5,w+.5)}path(g,[[-32,-44],[-32,20],[8,30,48,16],[48,-44],[8,-34,-32,-44]],null,'#ffca28',5)}
},{
  a:g=>{sprat(g,0,12,.98,-.12,['#b2660c','#fff0a8','#ffb52e']);path(g,[[-30,-14],[-34,-44],[-19,-30],[-8,-48],[3,-30],[18,-44],[14,-14]],'#ffd04a',INK,4);disc(g,-8,-22,4,'#e0322c',null)},
  b:g=>sprat(g,0,0,.98,-.3),
  c:g=>{path(g,[[0,-46],[34,-40,34,8],[34,44,0,44],[-34,44,-34,8],[-34,-40,0,-46]],'#fffdf6',INK,5);disc(g,0,12,18,'#ffb52e','#e08a14',4);disc(g,-6,6,5,'#ffe08a',null)},
  d:g=>{path(g,[[-44,34],[-44,-10],[-52,-38,-14,-36],[0,-44,14,-36],[52,-38,44,-10],[44,34]],'#5a3420',INK,5);path(g,[[-34,26],[-34,-10],[-38,-26,-10,-26],[0,-32,10,-26],[38,-26,34,-10],[34,26]],'#8a5530',null);g.fillStyle='#e8c890';for(const [x,y] of [[-18,-8],[6,-14],[22,2],[-4,8],[-24,14],[14,18]]){g.beginPath();g.ellipse(x,y,4,2.4,.6,0,7);g.fill()}},
  e:g=>{path(g,[[0,-44],[8,-18,34,-8],[50,26,0,42],[-50,26,-34,-8],[-8,-18,0,-44]],'#a63c78',INK,5);path(g,[[0,-20],[22,0,12,34]],null,'#e6a2c8',4);path(g,[[0,-20],[-22,0,-12,34]],null,'#e6a2c8',4);path(g,[[0,-24],[0,36]],null,'#e6a2c8',4)},
  x:g=>{slab(g,-46,-22,92,56,12,'#c79a45');slab(g,-46,-34,92,44,16,'#ffd36a');sprat(g,0,-13,.6,0,['#1c4c66','#2f6f8c','#1c4c66']);disc(g,34,-28,8,null,'#8a94a6',4);path(g,[[-46,16],[46,16]],null,'#8a5a14',3)}
},{
  a:g=>tram(g,0,4,1.02),
  b:g=>{path(g,[[-38,26],[-24,14,-26,-10],[-24,-38,0,-38],[24,-38,26,-10],[24,14,38,26]],'#ffc42e',INK,5);disc(g,0,-42,6,'#ffc42e',INK,4);disc(g,0,34,8,'#b2660c',INK,4);path(g,[[-14,-14],[-12,-26,0,-28]],null,'#fff0a8',5)},
  c:g=>{path(g,[[0,48],[0,-6]],null,INK,11);path(g,[[-18,48],[18,48]],null,INK,9);path(g,[[-22,-36],[22,-36],[14,2],[-14,2]],'#ffe89a',INK,5);path(g,[[-26,-36],[0,-52],[26,-36]],'#2c3444',INK,5);disc(g,0,-16,7,'#fff',null)},
  d:g=>{g.save();g.rotate(-.2);path(g,[[-46,-24],[46,-24],[46,-8],[34,0,46,8],[46,24],[-46,24],[-46,8],[-34,0,-46,-8]],'#f7ead0',INK,5);slab(g,-28,-14,40,8,2,'#2f6fd0',null);slab(g,-28,1,28,6,2,'#8a94a6',null);path(g,[[22,-20],[22,20]],null,'#b9a27c',3);g.restore()},
  e:g=>{path(g,[[0,50],[0,0]],null,'#8a94a6',9);disc(g,0,-14,33,'#2f6fd0',INK,5);disc(g,0,-14,25,'#fff',null);text(g,'T',0,-12,38,'#2f6fd0')},
  x:g=>{disc(g,0,0,46,'#1c2c5e',INK,4);path(g,[[10,-32],[-26,-24,-22,8],[-14,36,18,28],[-6,18,-6,-4],[-6,-22,10,-32]],'#ffe89a',null);for(const [x,y,r] of [[22,-12,7],[28,14,4],[8,4,4]]){g.fillStyle='#fff';g.beginPath();for(let i=0;i<8;i++){const a=i/8*TAU,q=i%2?r*.4:r;g.lineTo(x+Math.sin(a)*q,y-Math.cos(a)*q)}g.fill()}}
},{
  a:g=>arch(g,-1,3,.9),
  b:g=>{path(g,[[-48,30],[-36,-10],[30,-38],[48,-18],[48,30]],'#c98a4a',INK,5);disc(g,-4,14,7,'#5a3420',null);for(let i=0;i<6;i++)path(g,[[-30+i*14,24],[-22+i*13,-10-i*4]],null,'#fff3d0',2.5);path(g,[[-38,25],[42,25]],null,'#5a3420',4)},
  c:g=>{g.strokeStyle='#2c7a44';g.lineWidth=12;g.beginPath();g.arc(0,0,32,0,7);g.stroke();for(let i=0;i<8;i++){const a=i/8*TAU,x=Math.sin(a)*32,y=-Math.cos(a)*32,c=i%2?'#ffd04a':'#3b6fe0';for(let k=0;k<5;k++)disc(g,x+Math.sin(k/5*TAU)*7,y-Math.cos(k/5*TAU)*7,5.4,c,null);disc(g,x,y,4,i%2?'#c4483a':'#fff',null)}},
  d:g=>{path(g,[[-38,-48],[-38,50]],null,'#7a4a24',8);const wave=(y,c)=>path(g,[[-34,y],[-4,y-12,14,y],[32,y+10,48,y-2],[48,y+19],[32,y+31,14,y+21],[-4,y+9,-34,y+21]],c,null);wave(-42,'#2f7fe0');wave(-21,'#15171c');wave(0,'#ffffff');path(g,[[-34,-42],[-4,-54,14,-42],[32,-32,48,-44],[48,19],[32,31,14,21],[-4,9,-34,21]],null,INK,4);path(g,[[-34,-42],[-34,21]],null,INK,4)},
  e:g=>{path(g,[[-14,30],[-14,-36],[34,-46],[34,20]],null,INK,8);path(g,[[-14,-34],[34,-44]],null,INK,14);for(const [x,y] of [[-25,31],[23,21]]){g.fillStyle='#e0469a';g.beginPath();g.ellipse(x,y,15,11,-.4,0,7);g.fill();g.strokeStyle=INK;g.lineWidth=4;g.stroke()}},
  x:g=>{disc(g,-6,-28,17,'#ffc28d',INK,4);path(g,[[-23,-30],[-22,-50,-4,-47],[14,-48,11,-28],[4,-38,-8,-37],[-18,-36,-23,-30]],'#5a3420',null);path(g,[[-36,48],[-34,-4,-6,-6],[22,-4,24,48]],'#2a1a48',INK,5);path(g,[[-12,-4],[-6,16],[0,-4]],'#fff',null);path(g,[[18,8],[34,-4],[38,-22]],null,'#2a1a48',11);path(g,[[36,-20],[49,-48]],null,'#fff3d0',5);disc(g,38,-19,6,'#ffc28d',null)}
}]
export function sign(g,theme,key,x,y,sx,sy=sx){g.save();g.translate(x,y);g.scale(sx,sy);g.lineCap='round';g.lineJoin='round';all[theme][key](g);g.restore()}
// What the bonus rounds show besides the signs.
export const extras={
  // A scooter and its rider from behind; a hole in the road; a tin shut, a tin open; the cat; a singer (white: takes any colour); a tram from the side, its lights from behind.
  rider:g=>{slab(g,-5,18,10,30,5,'#20242e');path(g,[[-26,-8],[26,-8]],null,INK,8);path(g,[[-15,26],[-19,-12,0,-14],[19,-12,15,26]],'#0ae08b',INK,5);disc(g,0,-28,16,'#ff5a3c',INK,5);slab(g,-6,6,12,16,3,'#0a4f3c',null)},
  hole:g=>{g.fillStyle='#0c0e13';g.beginPath();g.ellipse(0,0,44,26,0,0,7);g.fill();g.strokeStyle='#7c8798';g.lineWidth=5;g.stroke();path(g,[[-22,-8],[-4,-14,16,-10]],null,'#3c4352',4)},
  tin:g=>{slab(g,-46,-30,92,66,14,'#c79a45');slab(g,-46,-40,92,60,18,'#ffd36a');sprat(g,0,-11,.68,0,['#1c4c66','#2f6f8c','#1c4c66']);disc(g,34,-32,8,null,'#8a94a6',4)},
  open:g=>{slab(g,-46,-30,92,66,14,'#8a94a6');slab(g,-46,-40,92,60,18,'#dfe5ee');slab(g,-38,-33,76,46,13,'#1c3448',null)},
  cat:g=>{path(g,[[-34,-12],[-32,-46],[-12,-32],[12,-32],[32,-46],[34,-12],[36,34,0,38],[-36,34,-34,-12]],'#e2772a',INK,5);for(const s of [-1,1]){disc(g,s*14,-6,6,'#d8f27a',INK,3);path(g,[[s*12,12],[s*40,6]],null,INK,3);path(g,[[s*12,16],[s*40,20]],null,INK,3)}path(g,[[-6,8],[6,8],[0,14]],'#e58fb0',INK,3)},
  singer:g=>{disc(g,0,-24,19,'#fff',null);path(g,[[-32,50],[-34,0,0,-2],[34,0,32,50]],'#fff',null);g.fillStyle='rgba(20,16,30,.75)';for(const s of [-1,1]){g.beginPath();g.arc(s*7,-28,2.6,0,7);g.fill()}g.beginPath();g.ellipse(0,-16,5,7,0,0,7);g.fill()},
  side:g=>{slab(g,-49,-26,98,56,9,'#f2c14e');g.fillStyle='#2f6fd0';g.fillRect(-46,8,92,14);for(let i=0;i<4;i++)if(i!==2)slab(g,-42+i*22,-18,17,20,3,'#ffe89a',null);slab(g,2,-19,18,46,3,'#fff6d0',INK,3);path(g,[[-10,-28],[0,-46],[10,-28]],null,'#8a94a6',4);for(const x of [-30,30])disc(g,x,33,8,'#23262d',INK,3)},
  tail:g=>{slab(g,-30,-34,60,62,10,'#8a6a2a');slab(g,-22,-26,44,24,5,'#3a4a6a',null);for(const s of [-1,1])disc(g,s*20,14,6,'#ff3b30',null)},
  glow:g=>{const q=g.createRadialGradient(0,0,0,0,0,50);for(let i=0;i<=8;i++)q.addColorStop(i/8,'rgba(255,255,255,'+((1-i/8)**2).toFixed(3)+')');g.fillStyle=q;g.fillRect(-50,-50,100,100)},
  rays:g=>{g.fillStyle='#fff';for(let i=0;i<10;i++){const a=i/10*TAU;g.beginPath();g.moveTo(0,0);g.lineTo(Math.sin(a-.13)*49,-Math.cos(a-.13)*49);g.lineTo(Math.sin(a+.13)*49,-Math.cos(a+.13)*49);g.fill()}},
  arrow:g=>path(g,[[0,-34],[34,4],[13,4],[13,34],[-13,34],[-13,4],[-34,4]],'#fff',INK,5)
}
export const drawExtra=(g,name,x,y,sx,sy=sx)=>{g.save();g.translate(x,y);g.scale(sx,sy);g.lineCap='round';g.lineJoin='round';extras[name](g);g.restore()}

// ---- The screen, 256 × 384 for .62 × .8 m: the name, the reels' window, what comes back in the long run, the amounts below.
export const SCREEN={w:256,h:384,W:.62,H:.8},SQUEEZE=SCREEN.H/SCREEN.h/(SCREEN.W/SCREEN.w) // a round thing is drawn this much narrower
export const WIN={x:14,y:60,w:228,h:234,cell:78,col:76}
export const look=[{bg:['#0a4f3c','#04201c'],ink:'#5dffb8'},{bg:['#0e4a78','#061d38'],ink:'#bff1ff'},{bg:['#7a1f2a','#2c0a12'],ink:'#ffd36a'},{bg:['#5a2a86','#200c38'],ink:'#ffc9f0'}]
// The screen without its pictures: the machines in play lay those over it (screen.js).
export function face(g,theme,x,y){
  const {bg,ink}=look[theme],{w,h}=SCREEN,q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,bg[0]);q.addColorStop(1,bg[1]);g.fillStyle=q;g.fillRect(x,y,w,h)
  text(g,themes[theme].name.toUpperCase(),x+w/2,y+32,theme===2?31:35,ink)
  g.fillStyle='#fff8e6';g.beginPath();g.roundRect(x+WIN.x-4,y+WIN.y-4,WIN.w+8,WIN.h+8,10);g.fill()
  for(let c=0;c<3;c++){const r=g.createLinearGradient(0,y+WIN.y,0,y+WIN.y+WIN.h);r.addColorStop(0,'#a99f8a');r.addColorStop(.16,'#fffdf4');r.addColorStop(.84,'#fffdf4');r.addColorStop(1,'#a99f8a');g.fillStyle=r;g.fillRect(x+WIN.x+c*WIN.col+2,y+WIN.y,WIN.col-4,WIN.h)}
  text(g,signed(theme),x+w/2,y+314,18,'#fff')
  g.fillStyle='#0a0d14';g.beginPath();g.roundRect(x+12,y+328,w-24,46,9);g.fill()
}
export function idle(g,theme,x,y,stops,bets='1–50'){
  face(g,theme,x,y);for(let c=0;c<3;c++)seen(theme,c,stops[c]).forEach((k,i)=>sign(g,theme,k,x+WIN.x+(c+.5)*WIN.col,y+WIN.y+(i+.5)*WIN.cell,.66*SQUEEZE,.66))
  text(g,'PANUS '+bets+' €',x+SCREEN.w/2,y+352,23,'#ffd36a')
}
