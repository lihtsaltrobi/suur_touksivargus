// B1457: the outdoor adverts (ads-rules.js) drawn once into one shared atlas: text and simple shapes, no images.
// Every board of every tile samples its square of this one canvas, so the adverts cost one texture in all.
// B1617: the atlas is twice as tall: the boards' wide cells at the top, below them the upright cells of the city-light
// boxes, the advertising columns and the wall banners (tall in ads-rules.js).
import {ads,tall} from './ads-rules.js'
import {late,finish} from './build-steps.js'
import {dry} from './paper.js'

export const cols=5,rows=16,side=2048,high=4096,cw=Math.floor(side/cols),ch=170
export const tallCols=10,tallRows=4,tw=Math.floor(side/tallCols),th=300,tallTop=rows*ch
export const pad=4
// The square of an advert in the atlas as texture coordinates [u0,v0,u1,v1] (v up, the canvas is flipped).
export function cellUv(id){
  const x=id%cols*cw,y=Math.floor(id/cols)*ch
  return [(x+pad)/side,1-(y+ch-pad)/high,(x+cw-pad)/side,1-(y+pad)/high]
}
// The upright cell of an advert (q.tallId).
export function tallUv(k){
  const x=k%tallCols*tw,y=tallTop+Math.floor(k/tallCols)*th
  return [(x+pad)/side,1-(y+th-pad)/high,(x+tw-pad)/side,1-(y+pad)/high]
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
  // B1617
  wheel(c,x,y,r,ink,back,hot){
    const n=10
    for(let i=0;i<n;i++){c.fillStyle=i%2?hot:'#ffd700';c.beginPath();c.moveTo(x,y);c.arc(x,y,r*.6,i/n*Math.PI*2,(i+1)/n*Math.PI*2);c.fill()}
    circle(c,x,y,r*.14,'#ffffff');c.fillStyle='#ffffff';c.beginPath();c.moveTo(x-r*.1,y-r*.76);c.lineTo(x+r*.1,y-r*.76);c.lineTo(x,y-r*.54);c.fill()
  },
  cat(c,x,y,r,ink){
    const fur='#e8913a'
    c.fillStyle=fur;c.beginPath();c.ellipse(x,y+r*.08,r*.46,r*.4,0,0,Math.PI*2);c.fill()
    for(const s of [-1,1]){c.beginPath();c.moveTo(x+s*r*.42,y-r*.12);c.lineTo(x+s*r*.36,y-r*.6);c.lineTo(x+s*r*.08,y-r*.3);c.fill()}
    for(const s of [-1,1])circle(c,x+s*r*.17,y-r*.02,r*.07,'#1a1a1a')
    c.strokeStyle='#7a3e10';c.lineWidth=r*.05
    for(const s of [-1,1])for(const v of [-.06,.06]){c.beginPath();c.moveTo(x+s*r*.12,y+r*.18);c.lineTo(x+s*r*.5,y+r*(.14+v*2));c.stroke()}
    circle(c,x,y+r*.13,r*.05,'#ff7aa2')
  },
  tooth(c,x,y,r,ink,back,hot){
    c.fillStyle='#ffffff';c.beginPath();c.moveTo(x-r*.42,y-r*.3)
    c.bezierCurveTo(x-r*.45,y-r*.65,x-r*.05,y-r*.6,x,y-r*.45);c.bezierCurveTo(x+r*.05,y-r*.6,x+r*.45,y-r*.65,x+r*.42,y-r*.3)
    c.lineTo(x+r*.3,y+r*.55);c.lineTo(x+r*.12,y+r*.55);c.lineTo(x,y+r*.15);c.lineTo(x-r*.12,y+r*.55);c.lineTo(x-r*.3,y+r*.55);c.closePath();c.fill()
    for(const [u,v] of [[-.55,-.5],[.55,-.1],[-.5,.3]])circle(c,x+u*r,y+v*r,r*.06,hot)
  },
  chair(c,x,y,r,ink,back,hot){
    rect(c,x-r*.3,y-r*.6,r*.12,r*1.15,r*.03,hot);rect(c,x-r*.3,y,r*.62,r*.12,r*.03,hot)
    rect(c,x+r*.2,y,r*.12,r*.55,r*.03,hot);rect(c,x-r*.3,y-r*.6,r*.4,r*.1,r*.03,hot)
  },
  radio(c,x,y,r,ink,back,hot){
    rect(c,x-r*.55,y-r*.25,r*1.1,r*.7,r*.1,hot);circle(c,x-r*.2,y+r*.1,r*.2,'#222222');circle(c,x-r*.2,y+r*.1,r*.08,hot)
    rect(c,x+r*.12,y-r*.08,r*.3,r*.08,0,'#222222');rect(c,x+r*.12,y+r*.1,r*.3,r*.08,0,'#222222')
    c.strokeStyle=hot;c.lineWidth=r*.06;c.beginPath();c.moveTo(x+r*.3,y-r*.25);c.lineTo(x+r*.5,y-r*.7);c.stroke()
  },
  mic(c,x,y,r,ink,back,hot){
    rect(c,x-r*.16,y-r*.6,r*.32,r*.55,r*.16,'#cfd8dc');rect(c,x-r*.05,y-r*.05,r*.1,r*.45,0,'#90a4ae')
    rect(c,x-r*.25,y+r*.4,r*.5,r*.08,r*.04,'#90a4ae')
    c.strokeStyle=hot;c.lineWidth=r*.07;for(const s of [.75,.95]){c.beginPath();c.arc(x,y-r*.35,r*s*.5,-.6,.6);c.stroke()}
  },
  mask(c,x,y,r,ink,back,hot){
    c.fillStyle='#fff3c4';c.beginPath();c.ellipse(x-r*.18,y-r*.05,r*.3,r*.38,-.2,0,Math.PI*2);c.fill()
    c.fillStyle=hot;c.beginPath();c.ellipse(x+r*.2,y+r*.08,r*.3,r*.38,.2,0,Math.PI*2);c.fill()
    for(const [u,v] of [[-.3,-.12],[-.08,-.15]])circle(c,x+u*r,y+v*r,r*.05,'#3d1c4f')
    c.strokeStyle='#3d1c4f';c.lineWidth=r*.05;c.beginPath();c.arc(x-r*.18,y+r*.02,r*.14,.3,Math.PI-.3);c.stroke()
    c.beginPath();c.arc(x+r*.22,y+r*.32,r*.13,Math.PI+.4,-.4);c.stroke()
  },
  note(c,x,y,r,ink,back,hot){
    c.fillStyle=hot===back?ink:hot
    c.beginPath();c.ellipse(x-r*.3,y+r*.35,r*.17,r*.12,-.4,0,Math.PI*2);c.fill()
    c.beginPath();c.ellipse(x+r*.25,y+r*.25,r*.17,r*.12,-.4,0,Math.PI*2);c.fill()
    c.fillRect(x-r*.16,y-r*.5,r*.07,r*.85);c.fillRect(x+r*.39,y-r*.6,r*.07,r*.85)
    c.beginPath();c.moveTo(x-r*.16,y-r*.5);c.lineTo(x+r*.46,y-r*.6);c.lineTo(x+r*.46,y-r*.45);c.lineTo(x-r*.16,y-r*.35);c.fill()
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
// Words in as many lines as they need, at most `most`; the last takes the rest.
function wrap(c,text,width,most=3){
  const out=[];let a=''
  for(const word of text.split(' ')){
    const next=a?a+' '+word:word
    if(a&&c.measureText(next).width>width&&out.length<most-1){out.push(a);a=word}else a=next
  }
  return [...out,a]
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
// B1617: the same advert upright (a city-light box, a column's poster, a wall banner): the picture large on top,
// the brand and the slogan under it, the fine print in its pill at the foot. A notice (kuulutus) is a plain sheet
// with a hand-drawn look and tear-off strips.
export function paintTall(c,q,x,y,w,h){
  const [back,ink,hot]=q.colors
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  c.fillStyle=back;c.fillRect(x,y,w,h)
  c.globalAlpha=.28;c.fillStyle=hot;c.beginPath();c.moveTo(x,y+h*.62);c.lineTo(x+w,y+h*.42);c.lineTo(x+w,y);c.lineTo(x,y);c.fill();c.globalAlpha=1
  const r=w*.36,cx=x+w/2,cy=y+h*.25
  circle(c,cx,cy,r*1.02,q.cat==='valimised'?'#ffffff':hot===back?ink:hot)
  circle(c,cx,cy,r*.92,q.cat==='valimised'?q.colors[0]:back)
  motifs[q.motif]?.(c,cx,cy,r,ink,back,hot)
  const width=w*.88,left=x+w*.06
  c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle=ink
  let size=w*.15;c.font=font(size)
  const brand=q.brand.split(' ')
  // A long brand on two lines.
  const two=brand.length>1&&c.measureText(q.brand).width>width?[brand.slice(0,Math.ceil(brand.length/2)).join(' '),brand.slice(Math.ceil(brand.length/2)).join(' ')]:[q.brand]
  while(two.some(s=>c.measureText(s).width>width)&&size>w*.08)c.font=font(size*=.94)
  const first=y+h*.58,last=first+(two.length-1)*size*1.02
  two.forEach((s,i)=>c.fillText(s,cx,first+i*size*1.02,width))
  c.font=font(w*.075,700)
  const said=wrap(c,q.line.replace('|',' '),width,two.length>1?2:3),top=last+h*.075
  said.forEach((s,i)=>c.fillText(s,cx,top+i*h*.055,width))
  c.font=font(w*.058,700)
  const tag=Math.min(width,c.measureText(q.small).width+w*.08)
  const pill=q.cat==='valimised'?'#172537':hot===back?ink:hot
  rect(c,cx-tag/2,y+h*.875,tag,h*.065,h*.03,pill)
  c.fillStyle=light(pill)?'#172537':'#ffffff';c.textBaseline='middle'
  c.fillText(q.small,cx,y+h*.908,tag-w*.05)
  if(q.cat==='kuulutus'){
    // Tear-off strips along the foot and a strip of tape on top.
    c.fillStyle='#00000022';for(let k=1;k<8;k++)c.fillRect(left+k*width/8,y+h*.955,1.5,h*.045)
    c.fillStyle='#f5e6a8cc';c.fillRect(cx-w*.14,y,w*.28,h*.03)
  }
  c.restore()
}
// B1706: painted at three quarters of the layout's pixels (1536 × 3072, 25 MB with mipmaps instead of 45): a board is
// seen from the street, where that is still as sharp as the screen shows it. The texture coordinates are fractions of
// the layout, so they stay as they are.
export const scale=.75
export const paintAtlas=canvas=>finish(atlasPainting(canvas))
export function* atlasPainting(canvas){ // B1982: a picture or a few a step
  canvas.width=side*scale;canvas.height=high*scale
  const c=canvas.getContext('2d');c.scale(scale,scale)
  c.fillStyle='#2b3442';c.fillRect(0,0,side,high)
  for(const q of ads){paintAd(c,q,q.id%cols*cw,Math.floor(q.id/cols)*ch,cw,ch);dry(c);if(late())yield}
  for(const q of tall){paintTall(c,q,q.tallId%tallCols*tw,tallTop+Math.floor(q.tallId/tallCols)*th,tw,th);dry(c);if(late())yield}
  return canvas
}
