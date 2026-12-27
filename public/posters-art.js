// B1480: the election posters (posters-rules.js) painted once into one shared atlas: made-up candidates as simple flat
// busts in front of their party's colour, the party's own posters and the street banners. Drawn shapes and text only,
// no images and no real likeness. Every poster of every tile samples its cell of this one canvas.
import {late,finish} from './build-steps.js'
import {dry} from './paper.js'
import {designs,banners,sideOf,logos} from './posters-rules.js'
import {drawLogo} from './plugins/touksiliit/logo.js'

// Posters 256×341 px (A-series, 1:1.414) in 8 columns and 5 rows; under them four banners of 1024×171 px.
export const side=2048,cols=8,rows=5,cw=256,ch=341,bw=1024,bh=171,top=rows*ch+1
const pad=2
const uvOf=(x,y,w,h)=>[(x+pad)/side,1-(y+h-pad)/side,(x+w-pad)/side,1-(y+pad)/side]
// The cell of a poster as texture coordinates [u0,v0,u1,v1] (v up, the canvas is flipped).
export const cellUv=cell=>uvOf(cell%cols*cw,Math.floor(cell/cols)*ch,cw,ch)
export const bannerUv=id=>uvOf(id%2*bw,top+Math.floor(id/2)*bh,bw,bh)

const navy='#172537',paper='#f7f3ea'
const font=(px,weight=900)=>weight+' '+Math.round(px)+'px DM, Arial'
function circle(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function oval(c,x,y,rx,ry,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
function rect(c,x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
// A colour a share darker (k<0) or lighter (k>0).
function shade(hex,k){
  const n=parseInt(hex.slice(1,7),16),m=v=>Math.round(k<0?v*(1+k):v+(255-v)*k)
  return '#'+[n>>16,n>>8&255,n&255].map(m).map(v=>v.toString(16).padStart(2,'0')).join('')
}
const light=hex=>{const n=parseInt(hex.slice(1,7),16);return .299*(n>>16)+.587*(n>>8&255)+.114*(n&255)>150}
// Text in one line at most size px, smaller until it fits.
function fit(c,text,x,y,width,size,weight=900){
  c.font=font(size,weight)
  while(c.measureText(text).width>width&&size>8)c.font=font(size*=.93,weight)
  c.fillText(text,x,y)
}
// Words in at most `most` lines that fit the width.
function wrap(c,text,width,most=2){
  const words=text.split(' '),out=[]
  let line=''
  for(const word of words){
    const next=line?line+' '+word:word
    if(line&&c.measureText(next).width>width&&out.length<most-1){out.push(line);line=word}else line=next
  }
  out.push(line);return out
}

// The logo of a party in a square s at x,y.
const marks={
  scooter(c,x,y,s){drawLogo(c,x,y,s)},
  pig(c,x,y,s,col){
    const r=s/2,cx=x+r,cy=y+r
    for(const k of [-1,1]){c.fillStyle='#f48fb1';c.beginPath();c.moveTo(cx+k*r*.35,cy-r*.55);c.lineTo(cx+k*r*.9,cy-r*.95);c.lineTo(cx+k*r*.85,cy-r*.3);c.fill()}
    circle(c,cx,cy+r*.05,r*.78,'#f8bbd0');oval(c,cx,cy+r*.25,r*.36,r*.24,'#f06292')
    for(const k of [-1,1]){oval(c,cx+k*r*.13,cy+r*.25,r*.07,r*.1,'#880e4f');circle(c,cx+k*r*.33,cy-r*.2,r*.08,navy)}
  },
  cat(c,x,y,s,col){
    const r=s/2,cx=x+r,cy=y+r*1.08
    c.fillStyle=col;c.beginPath();c.moveTo(cx-r*.75,cy-r*.2);c.lineTo(cx-r*.7,cy-r*1);c.lineTo(cx-r*.25,cy-r*.62);c.lineTo(cx+r*.25,cy-r*.62);c.lineTo(cx+r*.7,cy-r*1);c.lineTo(cx+r*.75,cy-r*.2);c.fill()
    oval(c,cx,cy,r*.78,r*.66,col)
    for(const k of [-1,1])oval(c,cx+k*r*.3,cy-r*.08,r*.12,r*.17,'#fff59d')
    for(const k of [-1,1])oval(c,cx+k*r*.3,cy-r*.08,r*.04,r*.14,navy)
    c.fillStyle='#f48fb1';c.beginPath();c.moveTo(cx-r*.1,cy+r*.18);c.lineTo(cx+r*.1,cy+r*.18);c.lineTo(cx,cy+r*.3);c.fill()
  },
  wheel(c,x,y,s,col){
    const r=s/2,cx=x+r,cy=y+r
    c.strokeStyle=col;c.lineWidth=s*.12;c.beginPath();c.arc(cx,cy,r*.75,0,Math.PI*2);c.stroke()
    c.lineWidth=s*.04;for(let i=0;i<6;i++){const a=i*Math.PI/3;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*r*.7,cy+Math.sin(a)*r*.7);c.stroke()}
    circle(c,cx,cy,r*.15,col)
  },
  park(c,x,y,s){rect(c,x+s*.08,y+s*.08,s*.84,s*.84,s*.16,'#1565c0');c.fillStyle='#ffffff';c.textAlign='center';c.textBaseline='middle';c.font=font(s*.66);c.fillText('P',x+s/2,y+s*.54)},
  feet(c,x,y,s,col){
    for(const [u,v,k] of [[.32,.6,-1],[.66,.38,1]]){
      const fx=x+u*s,fy=y+v*s
      oval(c,fx,fy,s*.11,s*.18,col)
      for(let i=0;i<4;i++)circle(c,fx-s*.09+i*s*.06,fy-s*.22-(i===0||i===3?0:s*.02),s*.03,col)
    }
  },
  star(c,x,y,s,col){
    c.fillStyle=col;c.beginPath()
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?s*.2:s*.47;c.lineTo(x+s/2+Math.cos(a)*r,y+s/2+Math.sin(a)*r)}
    c.fill()
  }
}
export function mark(c,party,x,y,s){marks[logos[party]](c,x,y,s,sideOf(party).color)}

const skins=['#f6d2b6','#e8b48f','#c98e63','#8c5a3a','#f1c7a8']
// A made-up bust with its head at cx,cy (radius about 40 px): clothes, neck, hair, face.
function bust(c,cx,cy,q){
  const {skin,hair,tint,top,wear,glasses,beard,cat}=q.look,s=skins[skin],dark=shade(s,-.18)
  // Clothes from the shoulders down.
  const low=cy+97
  c.fillStyle=wear;c.beginPath();c.moveTo(cx-92,low);c.quadraticCurveTo(cx-88,cy+52,cx-32,cy+46);c.lineTo(cx+32,cy+46);c.quadraticCurveTo(cx+88,cy+52,cx+92,low);c.fill()
  if(top==='hoodie'){c.fillStyle=shade(wear,-.25);c.beginPath();c.ellipse(cx,cy+48,38,16,0,0,Math.PI*2);c.fill()
    c.strokeStyle='#ffffff';c.lineWidth=2.5;for(const k of [-1,1]){c.beginPath();c.moveTo(cx+k*9,cy+56);c.lineTo(cx+k*11,cy+80);c.stroke()}}
  if(!cat)rect(c,cx-12,cy+26,24,26,6,dark)
  else rect(c,cx-14,cy+24,28,26,8,shade(tint,-.15))
  if(top==='suit'){
    c.fillStyle='#ffffff';c.beginPath();c.moveTo(cx-17,cy+46);c.lineTo(cx+17,cy+46);c.lineTo(cx,cy+82);c.fill()
    c.fillStyle='#b5121b';c.beginPath();c.moveTo(cx-5,cy+50);c.lineTo(cx+5,cy+50);c.lineTo(cx+7,cy+80);c.lineTo(cx,cy+88);c.lineTo(cx-7,cy+80);c.fill()
    c.fillStyle=shade(wear,-.3);for(const k of [-1,1]){c.beginPath();c.moveTo(cx+k*17,cy+46);c.lineTo(cx+k*30,cy+48);c.lineTo(cx+k*4,cy+92);c.fill()}
  }else if(top==='shirt'){
    c.fillStyle=light(wear)?shade(wear,-.12):'#ffffff';for(const k of [-1,1]){c.beginPath();c.moveTo(cx,cy+50);c.lineTo(cx+k*20,cy+44);c.lineTo(cx+k*14,cy+60);c.fill()}
  }else if(top==='sweater'){c.strokeStyle=shade(wear,-.25);c.lineWidth=5;c.beginPath();c.arc(cx,cy+40,15,.15*Math.PI,.85*Math.PI);c.stroke()}
  if(cat)return kitty(c,cx,cy,q.look)
  // Hair that falls behind the head.
  if(hair==='long'){rect(c,cx-44,cy-36,88,98,30,tint)}
  if(hair==='bob'){rect(c,cx-46,cy-40,92,72,34,tint)}
  if(hair==='curly')for(let i=0;i<9;i++){const a=Math.PI*(.95+i*.14);circle(c,cx+Math.cos(a)*40,cy-4+Math.sin(a)*42,15,tint)}
  if(hair==='bun')circle(c,cx,cy-50,16,tint)
  // Ears and head.
  for(const k of [-1,1])oval(c,cx+k*36,cy+4,7,10,dark)
  oval(c,cx,cy,36,44,s)
  // Hair on top.
  c.fillStyle=tint
  if(hair==='short'||hair==='bob'||hair==='long'||hair==='bun'){c.beginPath();c.ellipse(cx,cy-20,38,27,0,Math.PI*1.02,Math.PI*1.98);c.quadraticCurveTo(cx+10,cy-26,cx-37,cy-14);c.fill()}
  if(hair==='curly')for(let i=0;i<7;i++)circle(c,cx-30+i*10,cy-36+Math.abs(i-3)*3,11,tint)
  if(hair==='bald'){for(const k of [-1,1])oval(c,cx+k*33,cy-8,6,13,tint);oval(c,cx-12,cy-28,9,5,'#ffffff55')}
  if(hair==='mohawk'){c.beginPath();c.moveTo(cx-10,cy-34);for(let i=0;i<5;i++){c.lineTo(cx-8+i*4,cy-64+(i%2)*10);c.lineTo(cx-6+i*4,cy-38)}c.lineTo(cx+12,cy-34);c.fill();for(const k of [-1,1])oval(c,cx+k*31,cy-10,5,11,shade(tint,.3))}
  if(hair==='cap'){c.beginPath();c.ellipse(cx,cy-20,39,28,0,Math.PI,0);c.fill();rect(c,cx-6,cy-22,62,9,4,shade(tint,-.25));circle(c,cx,cy-46,4,shade(tint,-.3))}
  if(hair==='helmet'){c.beginPath();c.ellipse(cx,cy-18,44,34,0,Math.PI,0);c.fill();rect(c,cx-44,cy-22,88,8,4,shade(tint,-.3))
    c.fillStyle=navy;for(const u of [-20,0,20])rect(c,cx+u-5,cy-44+Math.abs(u)*.3,10,14,4,navy)
    c.strokeStyle=navy;c.lineWidth=2.5;c.beginPath();c.moveTo(cx-38,cy-14);c.quadraticCurveTo(cx-30,cy+44,cx,cy+46);c.quadraticCurveTo(cx+30,cy+44,cx+38,cy-14);c.stroke()}
  // The face.
  const brows=hair==='bald'||hair==='helmet'||hair==='cap'?shade(s,-.5):shade(tint,-.2)
  c.strokeStyle=brows;c.lineWidth=3.5;c.lineCap='round'
  for(const k of [-1,1]){c.beginPath();c.moveTo(cx+k*8,cy-9);c.lineTo(cx+k*21,cy-11);c.stroke()}
  for(const k of [-1,1]){oval(c,cx+k*14,cy+1,4.5,5.5,'#ffffff');circle(c,cx+k*14,cy+2,3.2,'#2b1d12')}
  c.strokeStyle=shade(s,-.32);c.lineWidth=2.5;c.beginPath();c.moveTo(cx,cy+4);c.lineTo(cx-3,cy+15);c.lineTo(cx+2,cy+16);c.stroke()
  for(const k of [-1,1])circle(c,cx+k*20,cy+16,6,'#ff6f6f30')
  if(beard){c.fillStyle=tint;c.beginPath();c.arc(cx,cy+6,37,.08*Math.PI,.92*Math.PI);c.arc(cx,cy+18,19,.9*Math.PI,.1*Math.PI,true);c.fill()}
  c.strokeStyle='#7a2c22';c.lineWidth=3;c.beginPath();c.arc(cx,cy+16,11,.2*Math.PI,.8*Math.PI);c.stroke()
  c.fillStyle='#ffffff';c.beginPath();c.arc(cx,cy+17,8,.25*Math.PI,.75*Math.PI);c.fill()
  if(glasses){c.strokeStyle='#1d1d1d';c.lineWidth=3;for(const k of [-1,1]){c.beginPath();c.roundRect(cx+k*14-10,cy-6,20,15,5);c.stroke()};c.beginPath();c.moveTo(cx-4,cy);c.lineTo(cx+4,cy);c.stroke()}
}
// The cat candidates of Vanalinna Kasside Partei.
function kitty(c,cx,cy,{tint}){
  const fur=tint,deep=shade(tint,-.3)
  for(const k of [-1,1]){
    c.fillStyle=fur;c.beginPath();c.moveTo(cx+k*40,cy-8);c.lineTo(cx+k*36,cy-62);c.lineTo(cx+k*8,cy-36);c.fill()
    c.fillStyle='#f8bbd0';c.beginPath();c.moveTo(cx+k*34,cy-18);c.lineTo(cx+k*33,cy-50);c.lineTo(cx+k*16,cy-34);c.fill()
  }
  oval(c,cx,cy,46,40,fur)
  c.fillStyle=deep;for(const u of [-14,0,14])rect(c,cx+u-3,cy-38,6,16,3,deep)
  oval(c,cx,cy+16,20,14,shade(tint,.55))
  for(const k of [-1,1]){oval(c,cx+k*17,cy-4,9,10,'#9ccc65');oval(c,cx+k*17,cy-4,2.6,8,'#1d1d1d')}
  c.fillStyle='#f06292';c.beginPath();c.moveTo(cx-6,cy+8);c.lineTo(cx+6,cy+8);c.lineTo(cx,cy+15);c.fill()
  c.strokeStyle='#3e2723';c.lineWidth=2.5;c.beginPath();c.arc(cx-5,cy+16,5,.1*Math.PI,.9*Math.PI);c.arc(cx+5,cy+16,5,.1*Math.PI,.9*Math.PI);c.stroke()
  c.strokeStyle='#ffffff';c.lineWidth=1.8
  for(const k of [-1,1])for(const d of [-5,1,7]){c.beginPath();c.moveTo(cx+k*20,cy+12+d*.4);c.lineTo(cx+k*52,cy+6+d*1.4);c.stroke()}
}

// What someone scribbled on a poster: a moustache, devil's horns, or a torn corner showing the paper behind.
const vandals={
  moustache(c,cx,cy){
    c.strokeStyle='#111111';c.lineWidth=5;c.lineCap='round'
    for(const k of [-1,1]){c.beginPath();c.moveTo(cx,cy+12);c.quadraticCurveTo(cx+k*14,cy+6,cx+k*24,cy+14);c.quadraticCurveTo(cx+k*32,cy+18,cx+k*30,cy+8);c.stroke()}
    c.lineWidth=2;c.beginPath();c.moveTo(cx-3,cy+32);c.lineTo(cx-1,cy+40);c.moveTo(cx+2,cy+32);c.lineTo(cx+4,cy+40);c.stroke()
  },
  horns(c,cx,cy){
    c.fillStyle='#d32f2f';c.strokeStyle='#111111';c.lineWidth=2.5
    for(const k of [-1,1]){c.beginPath();c.moveTo(cx+k*14,cy-38);c.quadraticCurveTo(cx+k*30,cy-58,cx+k*26,cy-78);c.quadraticCurveTo(cx+k*40,cy-56,cx+k*30,cy-34);c.closePath();c.fill();c.stroke()}
    c.lineWidth=3;c.beginPath();c.moveTo(cx+58,cy+92);c.quadraticCurveTo(cx+80,cy+70,cx+70,cy+50);c.stroke()
    c.fillStyle='#111111';c.beginPath();c.moveTo(cx+70,cy+44);c.lineTo(cx+64,cy+56);c.lineTo(cx+77,cy+54);c.fill()
  },
  torn(c,cx,cy,w,h){
    c.fillStyle=paper;c.beginPath();c.moveTo(w,h);c.lineTo(w-118,h)
    const pts=[[-100,-14],[-92,-30],[-76,-38],[-70,-60],[-52,-66],[-44,-86],[-30,-92],[-20,-112],[0,-128]]
    for(const [u,v] of pts)c.lineTo(w+u,h+v)
    c.closePath();c.fill()
    c.strokeStyle='#00000033';c.lineWidth=3;c.beginPath();c.moveTo(w-118,h);for(const [u,v] of pts)c.lineTo(w+u,h+v);c.stroke()
    c.fillStyle='#cfc8b8';c.beginPath();c.moveTo(0,0);c.lineTo(30,0);c.lineTo(22,8);c.lineTo(14,6);c.lineTo(6,22);c.lineTo(0,26);c.fill()
  }
}

// One poster into the cell at x,y (cw×ch px). vandal: the scribble on its copy.
export function paintPoster(c,q,x,y,vandal){
  const w=cw,h=ch,party=sideOf(q.party),col=party.color,ink=light(col)?navy:'#ffffff'
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
  c.fillStyle=col;c.fillRect(0,0,w,h)
  // Rays behind the head and a darker band low on the poster.
  const g=c.createRadialGradient(w/2,130,10,w/2,130,170);g.addColorStop(0,'#ffffff88');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,36,w,190)
  c.globalAlpha=.12;c.fillStyle=navy;for(let i=-4;i<10;i++){c.beginPath();c.moveTo(i*34,226);c.lineTo(i*34+16,226);c.lineTo(i*34+76,36);c.lineTo(i*34+60,36);c.fill()}
  c.globalAlpha=1
  // The party's band: logo and name.
  c.fillStyle=navy;c.fillRect(0,0,w,36)
  mark(c,q.party,6,4,28)
  c.fillStyle=col;c.textAlign='left';c.textBaseline='middle';fit(c,party.name,40,19,w-48,17,900)
  const cx=w/2,cy=128
  if(q.kind==='candidate'){
    bust(c,cx-14,cy,q)
    // The list number in a badge.
    circle(c,w-38,76,31,'#ffffff');c.strokeStyle=navy;c.lineWidth=4;c.beginPath();c.arc(w-38,76,31,0,Math.PI*2);c.stroke()
    c.fillStyle=navy;c.textAlign='center';c.font=font(12,800);c.fillText('nr',w-38,60);c.font=font(25);c.fillText(String(q.nr),w-38,82)
    rect(c,0,226,w,46,0,paper)
    c.fillStyle=navy;c.textAlign='center';c.font=font(17,900)
    const said=wrap(c,q.line,w-16)
    if(said.some(s=>c.measureText(s).width>w-16))c.font=font(14,900)
    said.forEach((s,i)=>c.fillText(s,w/2,said.length>1?239+i*20:249,w-12))
    c.fillStyle=navy;c.fillRect(0,272,w,h-272)
    const [first,...rest]=q.name.split(' ')
    c.fillStyle=col;fit(c,first,w/2,290,w-20,20,800)
    c.fillStyle='#ffffff';fit(c,rest.join(' ').toUpperCase(),w/2,318,w-16,30,900)
    if(vandal)vandals[vandal](c,cx-14,cy,w,h)
  }else{
    circle(c,cx,cy,74,'#ffffff');mark(c,q.party,cx-52,cy-52,104)
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';fit(c,'VALI!',cx,214,w-20,22,900)
    rect(c,0,226,w,54,0,paper)
    c.fillStyle=navy;c.font=font(19,900)
    const said=wrap(c,q.line,w-16)
    said.forEach((s,i)=>c.fillText(s,w/2,said.length>1?242+i*22:253,w-12))
    c.fillStyle=navy;c.fillRect(0,280,w,h-280)
    c.fillStyle='#ffffff';c.font=font(13,700)
    wrap(c,q.small,w-20,3).forEach((s,i)=>c.fillText(s,w/2,296+i*16,w-16))
  }
  c.restore()
}
// A street banner: the party's name and call between two logos.
export function paintBanner(c,q,x,y){
  const col=sideOf(q.party).color
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,bw,bh);c.clip()
  c.fillStyle=col;c.fillRect(0,0,bw,bh);c.fillStyle=navy;c.fillRect(0,0,bw,12);c.fillRect(0,bh-12,bw,12)
  for(const u of [86,bw-86]){circle(c,u,bh/2,64,'#ffffff');mark(c,q.party,u-46,bh/2-46,92)}
  c.fillStyle=navy;c.textAlign='center';c.textBaseline='middle'
  fit(c,q.name.toUpperCase(),bw/2,62,bw-340,58,1000)
  fit(c,q.line,bw/2,124,bw-340,36,800)
  c.restore()
}
// B1706: painted at three quarters of the layout's pixels (1536², 12 MB with mipmaps instead of 21), still about
// 300 px a metre on a poster; the texture coordinates are fractions of the layout.
export const scale=.75
export const paintPosters=canvas=>finish(postersPainting(canvas))
export function* postersPainting(canvas){ // B1982: a picture or a few a step
  canvas.width=canvas.height=side*scale
  const c=canvas.getContext('2d');c.scale(scale,scale)
  c.fillStyle='#2b3442';c.fillRect(0,0,side,side)
  for(const q of designs){
    paintPoster(c,q,q.id%cols*cw,Math.floor(q.id/cols)*ch)
    dry(c);if(late())yield
    if(q.vandal)paintPoster(c,q,q.vandalCell%cols*cw,Math.floor(q.vandalCell/cols)*ch,q.vandal)
  }
  for(const q of banners){paintBanner(c,q,q.id%2*bw,top+Math.floor(q.id/2)*bh);dry(c);if(late())yield}
  return canvas
}
