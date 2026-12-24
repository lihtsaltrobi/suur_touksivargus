// B1960: the trailer's texts, in the game's own logo and typeface, and the phone round the upright films: PNG with alpha.
const W=1920,H=1080,ink='#10131a',gold='#ffca28'
const pic=(name,draw,w=W,h=H)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return {name,png:c.toDataURL('image/png').split(',')[1]}}
// Letters with an ink edge, leaning as the logo does.
function word(g,text,x,y,px,fill,{edge=.18,lean=-10,turn=-3,align='center',tight=-.055,weight=1000,drop=.05}={}){
  g.save();g.translate(x,y);g.rotate(turn*Math.PI/180);g.transform(1,0,Math.tan(lean*Math.PI/180),1,0,0)
  g.font=`${weight} ${px}px DM`;g.letterSpacing=tight*px+'px';g.textAlign=align;g.textBaseline='alphabetic';g.lineJoin='round'
  if(edge){g.lineWidth=px*edge*2;g.strokeStyle=ink;g.strokeText(text,0,px*drop);g.strokeText(text,0,0)}
  g.fillStyle=fill;g.fillText(text,0,0);const w=g.measureText(text).width;g.restore();return w
}
// B1988: the house's own logo (drawn after the picture in #23353), 1476 × 366 in its own measure; w: how wide it is wanted.
const logo62=[[14,'M7 119V247M411 119V200A41.5 41.5 0 0 0 494 200V119M627 137C619 128 609 123.5 598 123.5C579 123.5 565 136 565 152C565 168 577 176 597 183C617 190 628 198 628 213C628 230 614 241.5 595 241.5C581 241.5 570 236 560 226M725 119V247M832 247V125.5H870A30 30 0 0 1 870 185.5H832M673 125.5H777'],
  [12.5,'M1469.8 183A175.3 175.3 0 1 1 1119.2 183A175.3 175.3 0 1 1 1469.8 183Z'],[11,'M1273 95A63.5 63.5 0 1 0 1333 180M1282 182A48.7 48.7 0 0 1 1379.5 182C1379.5 222 1350 256 1294 270'],[10,'M1293 271H1356'],
  [0,'M78 119H91L164 219V119H178V247H165L92 147V247H78ZM243 119H285A64 64 0 0 1 285 247H243ZM257 132V234H285A51 51 0 0 0 285 132ZM867 190H883L913 247H897ZM950 119H966L999.5 176L1033 119H1049L1007 190V247H992V190Z']]
function brand(g,x,y,w,colour){
  g.save();g.translate(x,y);g.scale(w/1476,w/1476);g.strokeStyle=g.fillStyle=colour
  for(const [line,d] of logo62){const p=new Path2D(d);if(line){g.lineWidth=line;g.stroke(p)}else g.fill(p,'evenodd')}
  g.restore()
}
const white='#f4f7fb',plain={turn:0,lean:0,edge:0,tight:-.01,weight:800}
const stripes=(g,x,y,w,h)=>{g.save();g.translate(x,y);g.rotate(-3*Math.PI/180);g.transform(1,0,Math.tan(-10*Math.PI/180),1,0,0);g.fillStyle=ink;g.fillRect(-7,-7,w+14,h+14);['#1f7fe0','#15181f','#fff'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,h/3*i,w,h/3+.5)});g.restore()}
// The game's name with its flag, its middle at x and the foot of its lower line at y; k: how much smaller than the film's.
export function logo(g,x,y,k=1,o={}){
  const px=250;g.save();g.translate(x,y);g.scale(k,k);word(g,'SUUR',-430,-225,px,gold,o);stripes(g,20,-347,190,112);word(g,'TÕUKSIVARGUS',0,0,px*.86,'#fff',o);g.restore()
}
const round=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)}
export async function all(){
  await document.fonts.load('1000 100px DM','SUURTÕKIVAGÄ');await document.fonts.load('800 40px DM')
  const card=(name,text)=>pic(name,g=>{g.fillStyle=ink;g.fillRect(0,0,W,H);word(g,text,W/2,H/2+70,210,gold,{edge:0,tight:-.025})})
  return [
    // The house's own card.
    pic('esitleb',g=>{g.fillStyle=ink;g.fillRect(0,0,W,H);brand(g,(W-1040)/2,H/2-170,1040,white);word(g,'esitleb',W/2,H/2+190,54,white+'b8',{...plain,weight:500,tight:.02})}),
    card('riik','VÄIKE RIIK.'),card('touks','PALJU TÕUKSE.'),card('lukk','VÄHE LUKKE.'),
    pic('logo',g=>logo(g,W/2,540)),
    pic('aadress',g=>{word(g,'Mängi brauseris. Lukku pane ise.',W/2,955,62,'#fff',{turn:0,lean:0,weight:900,tight:-.02,edge:.13});word(g,'touks.tammeristi.ee',W/2,1040,72,gold,{turn:0,lean:0,weight:1000,tight:-.02,edge:.13})
      g.fillStyle=ink+'d9';round(g,W-340,H-114,304,82,12);g.fill();brand(g,W-318,H-105,260,white)}),
    // The phone: its body with a hole of 486 × 864 where the film shows, and the app's marks at its side.
    pic('telefon',g=>{const w=486,h=864,x=(W-w)/2,y=(H-h)/2;g.save();g.shadowColor='#000a';g.shadowBlur=60;g.fillStyle='#0c0e13';round(g,x-22,y-22,w+44,h+44,72);g.fill();g.restore()
      g.strokeStyle='#5b6270';g.lineWidth=3;round(g,x-22,y-22,w+44,h+44,72);g.stroke();g.globalCompositeOperation='destination-out';round(g,x,y,w,h,50);g.fill();g.globalCompositeOperation='source-over'
      g.fillStyle='#0c0e13';round(g,W/2-60,y+14,120,30,15);g.fill();word(g,'Vilks',x+34,y+h-34,50,'#fff',{align:'left',turn:0,lean:-8,edge:.1})
      const heart=(cx,cy,s)=>{g.beginPath();g.moveTo(cx,cy+s*.9);g.bezierCurveTo(cx-s*1.6,cy-s*.2,cx-s*.8,cy-s*1.2,cx,cy-s*.35);g.bezierCurveTo(cx+s*.8,cy-s*1.2,cx+s*1.6,cy-s*.2,cx,cy+s*.9);g.fillStyle='#ff4d6a';g.strokeStyle=ink;g.lineWidth=8;g.stroke();g.fill()};heart(x+w-48,y+h*.62,30)}),
  ]
}
