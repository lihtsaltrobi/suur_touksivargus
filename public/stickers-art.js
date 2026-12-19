// B1027: the car stickers (stickers-rules.js) painted once into one small atlas, 1024 × 512: printed ones with their
// own background, and die-cut white vinyl ones (the family, Saaremaa, Tartu, the fish) on a clear one, for the glass.
// Drawn shapes and text only, no images; the party logos are the posters' own (posters-art.js).
import {stickers,cells,textArea,unit,columns,rows} from './stickers-rules.js'
import {mark} from './posters-art.js'
import {drawLogo} from './plugins/touksiliit/logo.js'

const font=(px,weight=900,style='')=>(style?style+' ':'')+weight+' '+Math.round(px)+'px DM, Arial'
const navy='#172537',vinyl='#f6f6f2'
function rect(c,x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function circle(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function oval(c,x,y,rx,ry,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
// Lines of words in the box [x,y,w,h], each as big as fits; the first may be bolder. outline: a thin dark edge, so
// white vinyl letters read on light glass too.
function words(c,lines,[x,y,w,h],ink,{weight=900,first=1,style='',outline=null,align='center'}={}){
  if(!lines.length)return
  const shares=lines.map((_,i)=>i===0?first:1),sum=shares.reduce((a,b)=>a+b,0)
  let top=y
  c.textAlign=align;c.textBaseline='middle'
  lines.forEach((line,i)=>{
    const lh=h*shares[i]/sum
    let px=lh*.86
    c.font=font(px,i?Math.min(weight,700):weight,style)
    while(c.measureText(line).width>w&&px>8)c.font=font(px*=.94,i?Math.min(weight,700):weight,style)
    const tx=align==='center'?x+w/2:x,ty=top+lh/2+px*.04
    if(outline){c.lineJoin='round';c.lineWidth=Math.max(2,px*.12);c.strokeStyle=outline;c.strokeText(line,tx,ty)}
    c.fillStyle=ink;c.fillText(line,tx,ty)
    top+=lh
  })
}
const looks={
  lati(c,q,w,h){
    rect(c,2,2,w-4,h-4,8,'#9e3039');rect(c,7,7,w-14,h-14,5,'#ffffff')
    // A little car on its way, with an arrow.
    const s=h*.42,x=h*.2,y=h*.5
    rect(c,x,y-s*.2,s*1.3,s*.45,s*.12,'#9e3039');rect(c,x+s*.25,y-s*.5,s*.75,s*.36,s*.12,'#9e3039')
    for(const u of [x+s*.3,x+s*1])circle(c,u,y+s*.28,s*.17,navy)
    c.fillStyle='#9e3039';c.beginPath();c.moveTo(x+s*1.55,y-s*.25);c.lineTo(x+s*1.95,y);c.lineTo(x+s*1.55,y+s*.25);c.fill()
    words(c,q.lines,textArea(q),'#7d1f28')
  },
  scooter(c,q,w,h){rect(c,2,2,w-4,h-4,10,'#59f7ac');drawLogo(c,8,6,h-12);words(c,q.lines,textArea(q),'#0f3d2b')},
  plain(c,q,w,h){rect(c,2,2,w-4,h-4,10,q.bg);words(c,q.lines,textArea(q),q.ink,{first:1.1})},
  snow(c,q,w,h){
    rect(c,2,2,w-4,h-4,10,q.bg)
    const x=h*.55,y=h/2,r=h*.3;c.strokeStyle=q.ink;c.lineWidth=4;c.lineCap='round'
    for(let i=0;i<6;i++){const a=i*Math.PI/3,ex=x+Math.cos(a)*r,ey=y+Math.sin(a)*r;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke()
      for(const k of [-1,1]){const b=a+k*.6;c.beginPath();c.moveTo(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55);c.lineTo(x+Math.cos(a)*r*.55+Math.cos(b)*r*.3,y+Math.sin(a)*r*.55+Math.sin(b)*r*.3);c.stroke()}}
    words(c,q.lines,textArea(q),q.ink)
  },
  radio(c,q,w,h){
    rect(c,2,2,w-4,h-4,h/2-2,q.bg)
    // A cabbage: rings of leaves.
    const x=h*.55,y=h/2
    circle(c,x,y,h*.36,'#2f7d32');circle(c,x,y,h*.27,'#9ccc65');circle(c,x,y,h*.17,'#dcedc8')
    c.strokeStyle='#2f7d32';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.arc(x,y,h*(.1+.05*i),i,i+2);c.stroke()}
    words(c,q.lines,textArea(q),q.ink,{first:1.3})
  },
  cone(c,q,w,h){
    rect(c,2,2,w-4,h-4,10,q.bg)
    const x=h*.55,b=h*.82,t=h*.14
    c.fillStyle='#e8571e';c.beginPath();c.moveTo(x-h*.08,t);c.lineTo(x+h*.08,t);c.lineTo(x+h*.24,b);c.lineTo(x-h*.24,b);c.fill()
    rect(c,x-h*.32,b-2,h*.64,h*.08,2,'#e8571e')
    c.fillStyle='#ffffff';c.beginPath();c.moveTo(x-h*.13,h*.38);c.lineTo(x+h*.13,h*.38);c.lineTo(x+h*.17,h*.52);c.lineTo(x-h*.17,h*.52);c.fill()
    words(c,q.lines,textArea(q),q.ink)
  },
  mill(c,q,w,h){
    // A windmill of the islands in white vinyl: the body and its four sails.
    const x=h*.55,y=h*.48
    c.fillStyle=vinyl;c.strokeStyle='#30343a';c.lineWidth=2
    c.beginPath();c.moveTo(x-h*.12,h*.95);c.lineTo(x-h*.07,y);c.lineTo(x+h*.07,y);c.lineTo(x+h*.12,h*.95);c.closePath();c.stroke();c.fill()
    for(let i=0;i<4;i++){const a=.5+i*Math.PI/2;c.save();c.translate(x,y);c.rotate(a);c.strokeRect(-h*.04,0,h*.08,h*.42);c.fillRect(-h*.04,0,h*.08,h*.42);c.restore()}
    words(c,q.lines,textArea(q),vinyl,{outline:'#30343a'})
  },
  vinyl(c,q,w,h){words(c,q.lines,[10,4,w-20,h-8],vinyl,{style:'italic',outline:'#30343a'})},
  party(c,q,w,h){
    const colour={tousk:'#59f7ac',seapraad:'#ffb347',kass:'#c58cff',ratas:'#5ab8ff'}[q.party]
    rect(c,2,2,w-4,h-4,14,colour);rect(c,6,6,w-12,h-12,10,colour)
    circle(c,h*.38,h/2,h*.31,'#ffffff');mark(c,q.party,h*.38-h*.23,h/2-h*.23,h*.46)
    words(c,q.lines,textArea(q),navy,{first:1.1})
  },
  wink(c,q,w,h){
    const r=w/2-3,cx=w/2,cy=h/2
    circle(c,cx,cy,r,'#c58cff');circle(c,cx,cy,r-5,'#e9d5ff');circle(c,cx,cy,r-9,'#c58cff')
    // A cat's face, one eye shut.
    const fy=cy-r*.12,s=r*.42
    c.fillStyle=navy;c.beginPath();c.moveTo(cx-s*1.05,fy-s*.2);c.lineTo(cx-s*.95,fy-s*1.15);c.lineTo(cx-s*.35,fy-s*.75);c.lineTo(cx+s*.35,fy-s*.75);c.lineTo(cx+s*.95,fy-s*1.15);c.lineTo(cx+s*1.05,fy-s*.2);c.fill()
    oval(c,cx,fy,s*1.1,s*.85,navy)
    oval(c,cx-s*.42,fy-s*.1,s*.17,s*.24,'#fff59d');oval(c,cx-s*.42,fy-s*.1,s*.06,s*.2,navy)
    c.strokeStyle='#fff59d';c.lineWidth=s*.12;c.lineCap='round';c.beginPath();c.arc(cx+s*.42,fy-s*.02,s*.17,Math.PI*1.1,Math.PI*1.9);c.stroke()
    c.fillStyle='#f48fb1';c.beginPath();c.moveTo(cx-s*.12,fy+s*.22);c.lineTo(cx+s*.12,fy+s*.22);c.lineTo(cx,fy+s*.36);c.fill()
    c.strokeStyle='#e9d5ff';c.lineWidth=2;for(const k of [-1,1])for(const d of [-.08,.08]){c.beginPath();c.moveTo(cx+k*s*.3,fy+s*.3+d*s);c.lineTo(cx+k*s*1.1,fy+s*.22+d*s*2.5);c.stroke()}
    words(c,q.lines,textArea(q),navy)
  },
  family(c,q,w,h){
    // Stick figures in white vinyl: two grown-ups, two children, a cat and a scooter.
    c.fillStyle=c.strokeStyle=vinyl;c.lineCap='round';c.lineJoin='round'
    const ground=h*.9
    const person=(x,tall,skirt=false)=>{
      const head=tall*.13,neck=ground-tall+head*2,hip=ground-tall*.42
      circle(c,x,ground-tall+head,head,vinyl)
      c.lineWidth=tall*.07
      c.beginPath();c.moveTo(x,neck);c.lineTo(x,hip);c.stroke()
      if(skirt){c.beginPath();c.moveTo(x,hip-tall*.15);c.lineTo(x-tall*.16,hip+tall*.05);c.lineTo(x+tall*.16,hip+tall*.05);c.fill()}
      for(const k of [-1,1]){c.beginPath();c.moveTo(x,hip);c.lineTo(x+k*tall*.13,ground);c.stroke();c.beginPath();c.moveTo(x,neck+tall*.06);c.lineTo(x+k*tall*.2,hip-tall*.05);c.stroke()}
    }
    person(w*.14,h*.8);person(w*.31,h*.74,true);person(w*.47,h*.5);person(w*.6,h*.4,true)
    // The cat, sitting, tail up.
    const cx=w*.73;oval(c,cx,ground-h*.1,h*.08,h*.1,vinyl);circle(c,cx,ground-h*.24,h*.065,vinyl)
    for(const k of [-1,1]){c.beginPath();c.moveTo(cx+k*h*.06,ground-h*.27);c.lineTo(cx+k*h*.05,ground-h*.34);c.lineTo(cx+k*h*.01,ground-h*.29);c.fill()}
    c.lineWidth=h*.03;c.beginPath();c.moveTo(cx+h*.07,ground-h*.04);c.quadraticCurveTo(cx+h*.2,ground-h*.05,cx+h*.15,ground-h*.25);c.stroke()
    // The scooter.
    const sx=w*.86;c.lineWidth=h*.035
    c.beginPath();c.moveTo(sx-h*.12,ground-h*.07);c.lineTo(sx+h*.1,ground-h*.07);c.lineTo(sx+h*.12,ground-h*.5);c.lineTo(sx+h*.04,ground-h*.5);c.stroke()
    for(const u of [sx-h*.12,sx+h*.12]){circle(c,u,ground-h*.05,h*.05,vinyl)}
  },
  band(c,q,w,h){
    rect(c,2,2,w-4,h-4,8,'#121214')
    // Flames along the bottom.
    for(let i=0;i<12;i++){const x=10+i*(w-20)/12,s=(w-20)/12;c.fillStyle=i%2?'#ff6a13':'#ffb000';c.beginPath();c.moveTo(x,h-6);c.quadraticCurveTo(x+s*.1,h-30-(i%3)*8,x+s*.5,h-40-(i*7%5)*5);c.quadraticCurveTo(x+s*.4,h-22,x+s,h-6);c.fill()}
    words(c,q.lines,[12,8,w-24,h*.62],'#ffd23f',{first:1.6,outline:'#7a1d00'})
  },
  est(c,q,w,h){
    oval(c,w/2,h/2,w/2-3,h/2-3,'#111111');oval(c,w/2,h/2,w/2-8,h/2-8,'#ffffff')
    words(c,q.lines,textArea(q),'#111111')
  },
  fish(c,q,w,h){
    // The fish outline in light vinyl, the word in it.
    c.strokeStyle=vinyl;c.lineWidth=7;c.lineCap='round'
    const l=w*.12,r=w*.8,y=h/2
    c.beginPath();c.moveTo(r,y);c.quadraticCurveTo(w*.48,-h*.08,l+w*.1,y+h*.22);c.moveTo(r,y);c.quadraticCurveTo(w*.48,h*1.08,l+w*.1,y-h*.22);c.stroke()
    circle(c,w*.68,y-h*.08,5,vinyl)
    words(c,q.lines,[w*.26,h*.32,w*.36,h*.36],vinyl,{outline:'#30343a'})
  },
  child(c,q,w,h){
    rect(c,3,3,w-6,h-6,16,'#ffd21f');rect(c,8,8,w-16,h-16,12,'#ffd21f');c.strokeStyle='#1b1f27';c.lineWidth=3;c.beginPath();c.roundRect(8,8,w-16,h-16,12);c.stroke()
    // A child and a dog, side by side.
    const g=h*.56;circle(c,w*.36,g-h*.3,h*.08,'#1b1f27')
    c.fillStyle='#1b1f27';c.beginPath();c.roundRect(w*.29,g-h*.21,w*.14,h*.21,6);c.fill()
    oval(c,w*.66,g-h*.08,h*.13,h*.07,'#1b1f27');circle(c,w*.77,g-h*.17,h*.06,'#1b1f27')
    for(const u of [-.1,.08])rect(c,w*.66+u*h,g-h*.05,h*.03,h*.07,1,'#1b1f27')
    c.lineWidth=4;c.beginPath();c.moveTo(w*.55,g-h*.1);c.lineTo(w*.5,g-h*.18);c.stroke()
    words(c,q.lines,textArea(q),'#1b1f27',{first:1.2})
  },
  hedgehog(c,q,w,h){
    circle(c,w/2,h/2,w/2-3,'#2b6e35');circle(c,w/2,h/2,w/2-8,'#ffffff')
    // A hedgehog: a spiky back and a little nose.
    const x=w*.46,y=h*.42
    c.fillStyle='#6d4c33';c.beginPath()
    for(let i=0;i<=12;i++){const a=Math.PI+i*Math.PI/12,rr=i%2?h*.2:h*.27;c.lineTo(x+Math.cos(a)*rr*1.2,y+Math.sin(a)*rr)}
    c.fill();oval(c,x+h*.24,y-h*.02,h*.11,h*.07,'#c8a27c');circle(c,x+h*.34,y-h*.03,h*.025,'#1b1f27');circle(c,x+h*.22,y-h*.05,h*.018,'#1b1f27')
    words(c,q.lines,textArea(q),'#2b6e35',{first:1})
  }
}
// Paints every sticker into its cell of canvas (1024 × 512); the rest stays clear.
export function paintStickers(canvas){
  canvas.width=columns*unit;canvas.height=rows*unit
  const c=canvas.getContext('2d')
  c.clearRect(0,0,canvas.width,canvas.height)
  stickers.forEach((q,i)=>{
    const {x,y,w,h}=cells[i]
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
    looks[q.look](c,q,w,h)
    c.restore()
  })
  return canvas
}
