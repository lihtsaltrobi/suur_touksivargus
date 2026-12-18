// B1457: the outdoor adverts (ads-rules.js) drawn once into one shared atlas: text and simple shapes, no images.
// Every board of every tile samples its square of this one canvas, so the adverts cost one texture in all.
import {ads} from './ads-rules.js'

export const cols=5,rows=12,side=2048,cw=Math.floor(side/cols),ch=Math.floor(side/rows)
const pad=4
// The square of an advert in the atlas as texture coordinates [u0,v0,u1,v1] (v up, the canvas is flipped).
export function cellUv(id){
  const x=id%cols*cw,y=Math.floor(id/cols)*ch
  return [(x+pad)/side,1-(y+ch-pad)/side,(x+cw-pad)/side,1-(y+pad)/side]
}
const font=(px,weight=900)=>weight+' '+Math.round(px)+'px DM, Arial'
function circle(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function rect(c,x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
// The picture of an advert in a badge of radius r: ink is the letter colour, back the background, hot the accent.
const motifs={
  burger(c,x,y,r,ink,back,hot){
    c.fillStyle='#e0a040';c.beginPath();c.ellipse(x,y-r*.18,r*.62,r*.42,0,Math.PI,0);c.fill()
    rect(c,x-r*.66,y-r*.1,r*1.32,r*.14,r*.07,'#4caf50')
    rect(c,x-r*.62,y+r*.04,r*1.24,r*.2,r*.1,'#6d3b1f')
    rect(c,x-r*.6,y+r*.24,r*1.2,r*.24,r*.12,'#e0a040')
    for(let i=0;i<5;i++)circle(c,x-r*.36+i*r*.18,y-r*.38+(i%2)*r*.08,r*.03,'#fff4d0')
  },
  pie(c,x,y,r){
    c.fillStyle='#d9a441';c.beginPath();c.arc(x,y+r*.2,r*.62,Math.PI,0);c.closePath();c.fill()
    c.strokeStyle='#a86d1f';c.lineWidth=r*.06
    for(let i=0;i<7;i++){const a=Math.PI+i/6*Math.PI;c.beginPath();c.moveTo(x+Math.cos(a)*r*.5,y+r*.2+Math.sin(a)*r*.5);c.lineTo(x+Math.cos(a)*r*.62,y+r*.2+Math.sin(a)*r*.62);c.stroke()}
  },
  kringel(c,x,y,r){
    c.strokeStyle='#b5651d';c.lineWidth=r*.2;c.lineCap='round'
    c.beginPath();c.arc(x-r*.24,y-r*.05,r*.3,0,Math.PI*2);c.stroke()
    c.beginPath();c.arc(x+r*.24,y-r*.05,r*.3,0,Math.PI*2);c.stroke()
    c.beginPath();c.moveTo(x-r*.5,y+r*.45);c.quadraticCurveTo(x,y-r*.1,x+r*.5,y+r*.45);c.stroke()
  },
  fish(c,x,y,r,ink){
    c.fillStyle='#b0bec5';c.beginPath();c.ellipse(x-r*.08,y,r*.5,r*.26,0,0,Math.PI*2);c.fill()
    c.beginPath();c.moveTo(x+r*.35,y);c.lineTo(x+r*.68,y-r*.26);c.lineTo(x+r*.68,y+r*.26);c.fill()
    circle(c,x-r*.36,y-r*.05,r*.06,'#172537')
  },
  donut(c,x,y,r,ink,back,hot){
    circle(c,x,y,r*.6,'#d9a441');circle(c,x,y,r*.5,'#ff6fa5')
    for(let i=0;i<10;i++){const a=i*.63;rect(c,x+Math.cos(a)*r*.36-r*.04,y+Math.sin(a)*r*.36-r*.015,r*.09,r*.035,r*.02,['#fff','#4fc3f7','#ffeb3b'][i%3])}
    circle(c,x,y,r*.18,back)
  },
  pizza(c,x,y,r){
    c.fillStyle='#f2c14e';c.beginPath();c.moveTo(x,y+r*.6);c.lineTo(x-r*.5,y-r*.45);c.quadraticCurveTo(x,y-r*.7,x+r*.5,y-r*.45);c.closePath();c.fill()
    for(const [u,v] of [[-.15,-.25],[.18,-.3],[0,.05],[-.05,-.45]])circle(c,x+u*r,y+v*r,r*.09,'#c62828')
  },
  bowl(c,x,y,r,ink,back,hot){
    c.fillStyle='#fafafa';c.beginPath();c.arc(x,y-r*.05,r*.6,0,Math.PI);c.fill()
    c.fillStyle=hot;c.fillRect(x-r*.6,y-r*.12,r*1.2,r*.1)
    c.strokeStyle='#ffffffaa';c.lineWidth=r*.06
    for(const u of [-.25,0,.25]){c.beginPath();c.moveTo(x+u*r,y-r*.25);c.bezierCurveTo(x+u*r-r*.12,y-r*.4,x+u*r+r*.12,y-r*.5,x+u*r,y-r*.65);c.stroke()}
  },
  bar(c,x,y,r,ink,back,hot){
    c.save();c.translate(x,y);c.rotate(-.5)
    rect(c,-r*.6,-r*.2,r*1.2,r*.4,r*.08,'#4e342e');rect(c,-r*.6,-r*.2,r*.55,r*.4,r*.08,hot)
    c.restore()
  },
  bottle(c,x,y,r,ink,back,hot){
    rect(c,x-r*.2,y-r*.15,r*.4,r*.75,r*.08,'#2e7d32cc')
    c.fillStyle='#2e7d32cc';c.beginPath();c.moveTo(x-r*.2,y-r*.13);c.lineTo(x-r*.07,y-r*.45);c.lineTo(x+r*.07,y-r*.45);c.lineTo(x+r*.2,y-r*.13);c.fill()
    rect(c,x-r*.07,y-r*.7,r*.14,r*.27,r*.03,'#2e7d32')
    rect(c,x-r*.2,y+r*.05,r*.4,r*.28,0,hot)
  },
  can(c,x,y,r,ink,back,hot){
    rect(c,x-r*.25,y-r*.55,r*.5,r*1.1,r*.1,'#cfd8dc');rect(c,x-r*.25,y-r*.35,r*.5,r*.7,0,hot)
    c.fillStyle=back;c.font=font(r*.3);c.textAlign='center';c.textBaseline='middle';c.fillText('⚡',x,y)
  },
  beer(c,x,y,r){
    rect(c,x-r*.3,y-r*.35,r*.55,r*.9,r*.06,'#f2a900')
    c.fillStyle='#fffde7';for(const [u,v,s] of [[-.22,-.4,.16],[-.02,-.45,.18],[.17,-.39,.15]])circle(c,x+u*r,y+v*r,s*r,'#fffde7')
    c.strokeStyle='#f2a900';c.lineWidth=r*.09;c.beginPath();c.arc(x+r*.3,y+r*.05,r*.17,-Math.PI/2,Math.PI/2);c.stroke()
  },
  wine(c,x,y,r){
    c.fillStyle='#8e1b3a';c.beginPath();c.moveTo(x-r*.3,y-r*.5);c.lineTo(x+r*.3,y-r*.5);c.quadraticCurveTo(x+r*.3,y+r*.05,x,y+r*.08);c.quadraticCurveTo(x-r*.3,y+r*.05,x-r*.3,y-r*.5);c.fill()
    rect(c,x-r*.03,y+r*.05,r*.06,r*.4,0,'#eceff1');rect(c,x-r*.22,y+r*.43,r*.44,r*.07,r*.03,'#eceff1')
  },
  cup(c,x,y,r,ink,back,hot){
    c.fillStyle=light(back)?'#d7ccc8':'#fafafa';c.beginPath();c.moveTo(x-r*.35,y-r*.3);c.lineTo(x+r*.35,y-r*.3);c.lineTo(x+r*.25,y+r*.45);c.lineTo(x-r*.25,y+r*.45);c.fill()
    rect(c,x-r*.38,y-r*.42,r*.76,r*.14,r*.04,'#5d4037');rect(c,x-r*.3,y-r*.05,r*.6,r*.2,0,hot)
  },
  shield(c,x,y,r,ink,back,hot){
    c.fillStyle='#ffffff';c.beginPath();c.moveTo(x,y-r*.62);c.lineTo(x+r*.48,y-r*.42);c.quadraticCurveTo(x+r*.45,y+r*.35,x,y+r*.62);c.quadraticCurveTo(x-r*.45,y+r*.35,x-r*.48,y-r*.42);c.closePath();c.fill()
    c.strokeStyle=hot;c.lineWidth=r*.12;c.lineCap='round';c.beginPath();c.moveTo(x-r*.2,y);c.lineTo(x-r*.03,y+r*.18);c.lineTo(x+r*.24,y-r*.18);c.stroke()
  },
  umbrella(c,x,y,r,ink,back,hot){
    c.fillStyle='#ffffff';c.beginPath();c.arc(x,y,r*.6,Math.PI,0);c.closePath();c.fill()
    c.strokeStyle='#ffffff';c.lineWidth=r*.07;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+r*.45);c.arc(x+r*.12,y+r*.45,r*.12,Math.PI,0,true);c.stroke()
    for(const u of [-.4,-.1,.2,.5])circle(c,x+u*r,y-r*.75+Math.abs(u)*r*.2,r*.04,'#90caf9')
  },
  coin(c,x,y,r,ink,back,hot){
    for(let i=2;i>=0;i--){circle(c,x+i*r*.08,y+r*.25-i*r*.22,r*.42,'#b8860b');circle(c,x+i*r*.08,y+r*.2-i*r*.22,r*.42,'#f2c14e')}
    c.fillStyle='#8a6100';c.font=font(r*.5);c.textAlign='center';c.textBaseline='middle';c.fillText('€',x+r*.16,y-r*.22)
  },
  piggy(c,x,y,r){
    c.fillStyle='#f48fb1';c.beginPath();c.ellipse(x,y+r*.05,r*.55,r*.4,0,0,Math.PI*2);c.fill()
    circle(c,x+r*.5,y,r*.18,'#f06292');rect(c,x-r*.35,y+r*.3,r*.15,r*.25,r*.04,'#f48fb1');rect(c,x+r*.15,y+r*.3,r*.15,r*.25,r*.04,'#f48fb1')
    rect(c,x-r*.12,y-r*.4,r*.3,r*.06,r*.03,'#6a1b4d');circle(c,x+r*.28,y-r*.1,r*.05,'#6a1b4d')
  },
  cart(c,x,y,r,ink,back,hot){
    c.strokeStyle=ink;c.lineWidth=r*.08;c.lineJoin='round';c.beginPath();c.moveTo(x-r*.65,y-r*.45);c.lineTo(x-r*.45,y-r*.45);c.lineTo(x-r*.3,y+r*.2);c.lineTo(x+r*.45,y+r*.2);c.lineTo(x+r*.58,y-r*.3);c.lineTo(x-r*.4,y-r*.3);c.stroke()
    circle(c,x-r*.2,y+r*.4,r*.1,ink);circle(c,x+r*.35,y+r*.4,r*.1,ink)
    circle(c,x-r*.05,y-r*.12,r*.14,'#e53935');circle(c,x+r*.25,y-r*.1,r*.14,'#43a047')
  },
  car(c,x,y,r,ink,back,hot){
    rect(c,x-r*.65,y-r*.05,r*1.3,r*.35,r*.1,hot)
    c.fillStyle=hot;c.beginPath();c.moveTo(x-r*.4,y-r*.05);c.lineTo(x-r*.25,y-r*.35);c.lineTo(x+r*.25,y-r*.35);c.lineTo(x+r*.45,y-r*.05);c.fill()
    rect(c,x-r*.2,y-r*.28,r*.4,r*.18,r*.03,'#bbdefb')
    circle(c,x-r*.35,y+r*.32,r*.14,'#212121');circle(c,x+r*.35,y+r*.32,r*.14,'#212121')
  },
  steam(c,x,y,r,ink,back,hot){
    rect(c,x-r*.5,y+r*.1,r*1,r*.35,r*.06,'#5d4037');for(const u of [-.3,0,.3])circle(c,x+u*r,y+r*.08,r*.12,'#9e9e9e')
    c.strokeStyle='#ffffff';c.lineWidth=r*.07
    for(const u of [-.3,0,.3]){c.beginPath();c.moveTo(x+u*r,y-r*.05);c.bezierCurveTo(x+u*r-r*.15,y-r*.25,x+u*r+r*.15,y-r*.4,x+u*r,y-r*.6);c.stroke()}
  },
  phone(c,x,y,r,ink,back,hot){
    rect(c,x-r*.28,y-r*.55,r*.56,r*1.1,r*.1,'#263238');rect(c,x-r*.22,y-r*.45,r*.44,r*.82,r*.04,'#80deea')
    c.strokeStyle='#ffffff';c.lineWidth=r*.05
    for(const s of [.15,.28]){c.beginPath();c.arc(x+r*.45,y-r*.45,r*s,Math.PI*.6,Math.PI*1.1);c.stroke()}
  },
  wifi(c,x,y,r,ink,back,hot){
    c.strokeStyle=ink;c.lineWidth=r*.1;c.lineCap='round'
    for(const s of [.2,.38,.56]){c.beginPath();c.arc(x,y+r*.3,r*s,Math.PI*1.25,Math.PI*1.75);c.stroke()}
    circle(c,x,y+r*.3,r*.08,ink)
  },
  scooter(c,x,y,r,ink){
    c.strokeStyle=ink;c.lineWidth=r*.09;c.lineCap='round'
    c.beginPath();c.moveTo(x-r*.45,y+r*.3);c.lineTo(x+r*.3,y+r*.3);c.lineTo(x+r*.2,y-r*.5);c.lineTo(x+r*.02,y-r*.5);c.stroke()
    circle(c,x-r*.45,y+r*.35,r*.14,ink);circle(c,x+r*.38,y+r*.35,r*.14,ink)
  },
  dumbbell(c,x,y,r,ink,back,hot){
    rect(c,x-r*.45,y-r*.05,r*.9,r*.1,r*.04,'#bdbdbd')
    for(const s of [-1,1]){rect(c,x+s*r*.45-r*.09,y-r*.32,r*.18,r*.64,r*.05,hot);rect(c,x+s*r*.3-r*.06,y-r*.22,r*.12,r*.44,r*.04,hot)}
  },
  house(c,x,y,r,ink,back,hot){
    rect(c,x-r*.42,y-r*.1,r*.84,r*.6,0,'#fafafa')
    c.fillStyle=hot;c.beginPath();c.moveTo(x-r*.55,y-r*.08);c.lineTo(x,y-r*.58);c.lineTo(x+r*.55,y-r*.08);c.fill()
    for(const [u,v] of [[-.25,.05],[.08,.05],[-.25,.28],[.08,.28]])rect(c,x+u*r,y+v*r,r*.16,r*.14,0,'#64b5f6')
    rect(c,x+r*.27,y+r*.18,r*.1,r*.32,0,'#795548')
  },
  star(c,x,y,r,ink,back,hot){
    c.fillStyle=hot;c.beginPath()
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,s=i%2?r*.24:r*.58;c.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s)}
    c.fill()
  },
  ballot(c,x,y,r,ink,back,hot){
    rect(c,x-r*.42,y-r*.1,r*.84,r*.6,r*.05,'#ffffff');rect(c,x-r*.25,y-r*.12,r*.5,r*.06,0,ink)
    c.save();c.translate(x,y-r*.3);c.rotate(-.15);rect(c,-r*.22,-r*.3,r*.44,r*.4,r*.03,'#fffde7')
    c.strokeStyle=ink;c.lineWidth=r*.07;c.lineCap='round';c.beginPath();c.moveTo(-r*.1,-r*.1);c.lineTo(-r*.02,0);c.lineTo(r*.12,-r*.2);c.stroke();c.restore()
  }
}
// Whether a #rrggbb colour is light enough for dark letters.
const light=hex=>{const n=parseInt(hex.slice(1,7),16);return .299*(n>>16)+.587*(n>>8&255)+.114*(n&255)>150}
// Words of a slogan in at most two lines that fit the width; a | breaks the line there.
function lines(c,text,width){
  if(text.includes('|'))return text.split('|')
  const words=text.split(' ');let a='',k=0
  for(;k<words.length;k++){const next=a?a+' '+words[k]:words[k];if(c.measureText(next).width>width&&a)break;a=next}
  const b=words.slice(k).join(' ');return b?[a,b]:[a]
}
// One advert into the rectangle x,y,w,h of a canvas.
export function paintAd(c,q,x,y,w,h){
  const [back,ink,hot]=q.colors
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  c.fillStyle=back;c.fillRect(x,y,w,h)
  // A slanted band in the accent colour behind the picture, the same in each design so the boards read as a family.
  c.globalAlpha=.28;c.fillStyle=hot;c.beginPath();c.moveTo(x,y+h);c.lineTo(x+h*1.25,y+h);c.lineTo(x+h*.85,y);c.lineTo(x,y);c.fill();c.globalAlpha=1
  const r=h*.4,cx=x+h*.5,cy=y+h*.5
  circle(c,cx,cy,r*1.02,q.cat==='valimised'?'#ffffff':hot===back?ink:hot)
  circle(c,cx,cy,r*.92,q.cat==='valimised'?q.colors[0]:back)
  motifs[q.motif]?.(c,cx,cy,r,ink,back,hot)
  const left=x+h*1.02,width=x+w-left-h*.08
  c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=ink
  let size=h*.25;c.font=font(size)
  while(c.measureText(q.brand).width>width&&size>h*.13)c.font=font(size*=.94)
  c.fillText(q.brand,left,y+h*.3,width)
  c.font=font(h*.135,700)
  const said=lines(c,q.line,width)
  said.forEach((s,i)=>c.fillText(s,left,y+h*(said.length>1?.5+i*.16:.56),width))
  c.font=font(h*.085,700)
  const tag=Math.min(width,c.measureText(q.small).width+h*.12)
  const pill=q.cat==='valimised'?'#172537':hot===back?ink:hot
  rect(c,left-h*.02,y+h*.78,tag,h*.14,h*.07,pill)
  c.fillStyle=light(pill)?'#172537':'#ffffff'
  c.textBaseline='middle';c.fillText(q.small,left+h*.04,y+h*.853,tag-h*.08)
  c.restore()
}
export function paintAtlas(canvas){
  canvas.width=canvas.height=side
  const c=canvas.getContext('2d')
  c.fillStyle='#2b3442';c.fillRect(0,0,side,side)
  for(const q of ads)paintAd(c,q,q.id%cols*cw,Math.floor(q.id/cols)*ch,cw,ch)
  return canvas
}
