// B1240: the decals' one atlas (decal-rules.js layout), painted on a canvas once at start: oil stains, patches of
// flattened chewing gum, house paint splashes, chalk drawings (a sun, a stick family, a flower, a house) and a
// hopscotch, the made-up tags in three hands, torn poster scraps and stickers. Pale where decals.js tints them (tags,
// chalk, paint), in their own colours elsewhere. Every picture fades out before its cell's edge.
import {late,finish} from './build-steps.js'
import {dry} from './paper.js'
import {layout,CELL,SIZE,TAGS} from './decal-rules.js'

// A small seeded random, so the atlas is the same on every machine.
function seeded(n){let s=(n*2654435761)>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296}}

export const paintDecals=canvas=>finish(decalsPainting(canvas))
export function* decalsPainting(canvas){ // B1982: a cell or a few a step
  canvas.width=canvas.height=SIZE
  const c=canvas.getContext('2d')
  c.clearRect(0,0,SIZE,SIZE)
  for(const cell of layout){
    const w=cell.w*CELL,h=cell.h*CELL
    c.save();c.translate(cell.col*CELL,cell.row*CELL)
    c.beginPath();c.rect(2,2,w-4,h-4);c.clip()
    painters[cell.kind](c,w,h,cell.i,seeded(cell.i*977+cell.kind.length*131+cell.col))
    c.restore();dry(c)
    if(late())yield
  }
  return canvas
}

// A blot: a ring of wobbly radius filled with a radial gradient.
function blot(c,x,y,r,rnd,stops,lobes=9,wobble=.28){
  c.beginPath()
  const n=48,ph=[0,1,2].map(()=>rnd()*7),k=[0,1,2].map(()=>2+Math.floor(rnd()*lobes))
  for(let i=0;i<=n;i++){
    const a=i/n*Math.PI*2,q=r*(1+wobble*(Math.sin(a*k[0]+ph[0])*.5+Math.sin(a*k[1]+ph[1])*.3+Math.sin(a*k[2]+ph[2])*.2))
    i?c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):c.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q)
  }
  const g=c.createRadialGradient(x,y,0,x,y,r*1.3)
  for(const [at,col] of stops)g.addColorStop(at,col)
  c.fillStyle=g;c.fill()
}

const painters={
  // Dark, soaked in the middle, a paler rim, a few drips round it.
  oil(c,w,h,i,rnd){
    const x=w/2,y=h/2,r=w*(.26+(i%2)*.06)
    blot(c,x,y,r,rnd,[[0,'rgba(12,10,8,.95)'],[.45,'rgba(20,17,14,.8)'],[.8,'rgba(30,26,22,.35)'],[1,'rgba(30,26,22,0)']],7,.32)
    for(let k=0;k<4+i;k++){
      const a=rnd()*Math.PI*2,d=r*(.9+rnd()*.5)
      blot(c,x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.08+rnd()*.12),rnd,[[0,'rgba(15,12,10,.85)'],[1,'rgba(15,12,10,0)']],3,.2)
    }
    // A rainbow-less sheen: a faint lighter smear across it.
    if(i%2)blot(c,x+r*.2,y-r*.15,r*.45,rnd,[[0,'rgba(70,64,58,.35)'],[1,'rgba(70,64,58,0)']],4,.4)
  },
  // Many small flat grey and black dots, thicker towards the middle.
  gum(c,w,h,i,rnd){
    const n=55+i*25
    for(let k=0;k<n;k++){
      // Old gum trodden black and newer pale grey: one or the other shows on any ground.
      const a=rnd()*Math.PI*2,d=Math.pow(rnd(),.7)*w*.46,x=w/2+Math.cos(a)*d,y=h/2+Math.sin(a)*d,r=1.3+rnd()*2
      const g=rnd()<.6?Math.round(25+rnd()*45):Math.round(160+rnd()*60)
      c.fillStyle=`rgba(${g},${g},${g-5},${.65+rnd()*.35})`
      c.beginPath();c.ellipse(x,y,r*(1+rnd()*.5),r,rnd()*3,0,Math.PI*2);c.fill()
    }
  },
  // A splash of pale paint: a main blot, splatter and a trail of drops.
  paint(c,w,h,i,rnd){
    const x=w*.45,y=h*.5,r=w*(.17+.04*i)
    blot(c,x,y,r,rnd,[[0,'rgba(240,240,236,.95)'],[.75,'rgba(235,235,230,.9)'],[1,'rgba(235,235,230,0)']],11,.35)
    for(let k=0;k<18;k++){
      const a=rnd()*Math.PI*2,d=r*(1.1+rnd()*1.3)
      c.fillStyle='rgba(238,238,234,.9)';c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,1+rnd()*3.5,0,Math.PI*2);c.fill()
    }
    for(let k=0;k<5;k++){c.beginPath();c.arc(x+r+k*9,y+r*.3+k*3,4-k*.6,0,Math.PI*2);c.fill()}
  },
  // Chalk: broken, grainy strokes of a child's drawing.
  chalk(c,w,h,i,rnd){
    const line=pts=>{for(let pass=0;pass<2;pass++){c.beginPath();pts.forEach(([x,y],k)=>{const j=()=>(rnd()-.5)*2.2;k?c.lineTo(x+j(),y+j()):c.moveTo(x+j(),y+j())});c.stroke()}}
    c.strokeStyle='rgba(245,245,245,.8)';c.lineWidth=3.2;c.lineCap='round';c.lineJoin='round'
    const ring=(x,y,r,n=20)=>line(Array.from({length:n+1},(_,k)=>[x+Math.cos(k/n*Math.PI*2)*r,y+Math.sin(k/n*Math.PI*2)*r]))
    if(i===0){ // a sun with rays and a smile
      ring(64,64,22);for(let k=0;k<10;k++){const a=k/10*Math.PI*2;line([[64+Math.cos(a)*30,64+Math.sin(a)*30],[64+Math.cos(a)*46,64+Math.sin(a)*46]])}
      line([[55,58],[55,59]]);line([[73,58],[73,59]]);line([[54,70],[64,76],[74,70]])
    }else if(i===1){ // two stick figures holding hands
      for(const [x,s] of [[44,1],[84,.8]]){ring(x,34+(1-s)*20,9*s,12);line([[x,43+(1-s)*20],[x,80]]);line([[x,80],[x-10,104]]);line([[x,80],[x+10,104]]);line([[x-14,58],[x+14,58]])}
      line([[58,58],[70,60]])
    }else if(i===2){ // a flower and grass
      ring(64,50,8,12);for(let k=0;k<6;k++){const a=k/6*Math.PI*2;ring(64+Math.cos(a)*16,50+Math.sin(a)*16,8,12)}
      line([[64,58],[64,112]]);line([[64,90],[48,78]]);line([[64,96],[80,84]]);line([[24,112],[104,112]])
    }else{ // a house with a door and a window, and a heart
      line([[30,110],[30,60],[64,32],[98,60],[98,110],[30,110]]);line([[56,110],[56,82],[72,82],[72,110]])
      line([[40,66],[52,66],[52,78],[40,78],[40,66]])
      line([[86,22],[80,15],[74,21],[86,34],[98,21],[92,15],[86,22]])
    }
  },
  // Hopscotch: 1, 2, 3-4, 5, 6-7, 8 and the round "heaven", with numbers.
  hopscotch(c,w,h,i,rnd){
    c.strokeStyle='rgba(245,245,245,.8)';c.fillStyle='rgba(245,245,245,.75)';c.lineWidth=3;c.lineCap='round'
    const s=30,x0=64,rows=[[1],[2],[3,4],[5],[6,7],[8]]
    let y=h-12
    c.font='bold 18px sans-serif';c.textAlign='center';c.textBaseline='middle'
    for(const row of rows){
      const wide=row.length*s,left=x0-wide/2
      for(let k=0;k<row.length;k++){
        c.beginPath();c.rect(left+k*s+(rnd()-.5)*2,y-s+(rnd()-.5)*2,s,s);c.stroke()
        c.fillText(String(row[k]),left+k*s+s/2,y-s/2)
      }
      y-=s
    }
    c.beginPath();c.arc(x0,y-14,18,Math.PI,0);c.lineTo(x0+18,y);c.lineTo(x0-18,y);c.closePath();c.stroke()
  },
  // A made-up tag: letters drawn one by one, leaning and jumping, in one of three hands.
  tag(c,w,h,i,rnd){
    const {text,style}=TAGS[i],n=text.length
    c.save();c.translate(w/2,h/2+4);c.rotate((rnd()-.5)*.14)
    if(style==='bubble'){
      // A throw-up: fat round letters with a dark outline and a pale fill, overlapping.
      const size=Math.min(h*.78,w*1.25/n)
      c.font=`900 ${size}px "Arial Black", Impact, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
      const step=size*.62,x0=-(n-1)*step/2
      for(const pass of [0,1,2])for(let k=0;k<n;k++){
        c.save();c.translate(x0+k*step,(rnd()-.5)*size*.18);c.rotate((rnd()-.5)*.35);c.scale(1.05,1.12)
        if(pass===0){c.strokeStyle='rgba(18,18,20,.95)';c.lineWidth=size*.26;c.strokeText(text[k],0,0)}
        else if(pass===1){c.fillStyle='rgba(235,235,232,.97)';c.fillText(text[k],0,0)}
        else{c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=size*.04;c.strokeText(text[k],-size*.04,-size*.04)}
        c.restore()
      }
    }else if(style==='block'){
      // Straight capitals with a drop shadow, an arrow off the last letter and a few drips.
      const size=Math.min(h*.7,w*1.3/n)
      c.font=`900 ${size}px Impact, "Arial Narrow", sans-serif`;c.textAlign='center';c.textBaseline='middle'
      const step=size*.66,x0=-(n-1)*step/2
      for(let k=0;k<n;k++){
        const x=x0+k*step,y=(k%2?-1:1)*size*.06
        c.save();c.translate(x,y);c.transform(1,0,-.18,1,0,0)
        c.fillStyle='rgba(20,20,22,.9)';c.fillText(text[k],size*.08,size*.08)
        c.fillStyle='rgba(238,238,236,.97)';c.fillText(text[k],0,0)
        c.restore()
        if(rnd()<.5){c.fillStyle='rgba(230,230,228,.9)';c.fillRect(x+(rnd()-.5)*size*.3,size*.3,2.5,size*(.15+rnd()*.35))}
      }
      c.strokeStyle='rgba(235,235,232,.95)';c.lineWidth=5;c.lineCap='round'
      const ex=x0+(n-1)*step+size*.4
      c.beginPath();c.moveTo(ex,size*.1);c.quadraticCurveTo(ex+size*.4,-size*.3,ex+size*.55,-size*.55);c.stroke()
      c.beginPath();c.moveTo(ex+size*.35,-size*.55);c.lineTo(ex+size*.55,-size*.55);c.lineTo(ex+size*.5,-size*.35);c.stroke()
    }else{
      // A quick signature: thin joined letters, slanted, underlined with a swoosh, a crown or a star over it.
      const size=Math.min(h*.66,w*1.5/n)
      c.font=`italic 700 ${size}px "Brush Script MT", "Segoe Script", cursive, sans-serif`;c.textAlign='center';c.textBaseline='middle'
      c.strokeStyle='rgba(240,240,238,.97)';c.lineWidth=4;c.lineJoin='round'
      const step=size*.5,x0=-(n-1)*step/2
      for(let k=0;k<n;k++){
        c.save();c.translate(x0+k*step,(rnd()-.5)*size*.25);c.rotate(-.2+(rnd()-.5)*.3);c.scale(1,1.3)
        c.strokeText(text[k],0,0);c.restore()
      }
      c.beginPath();c.moveTo(x0-size*.4,size*.5);c.bezierCurveTo(x0,size*.75,-x0,size*.2,-x0+size*.6,size*.45);c.stroke()
      if(rnd()<.5){const cx=x0+step*.3,cy=-size*.62;c.beginPath();c.moveTo(cx-12,cy+6);c.lineTo(cx-12,cy-6);c.lineTo(cx-5,cy);c.lineTo(cx,cy-9);c.lineTo(cx+5,cy);c.lineTo(cx+12,cy-6);c.lineTo(cx+12,cy+6);c.closePath();c.stroke()}
      else{c.beginPath();for(let k=0;k<5;k++){const a=-Math.PI/2+k*Math.PI*4/5;c.lineTo(-x0+size*.4+Math.cos(a)*10,-size*.55+Math.sin(a)*10)}c.closePath();c.stroke()}
    }
    c.restore()
  },
  // A torn bit of an old poster: a coloured sheet with print stripes, its edges ragged, faded and glue-stained.
  scrap(c,w,h,i,rnd){
    const colours=[['#e8dcc0','#b33a2c'],['#f0e9d6','#2c4a7a'],['#d9cf9e','#2e2e2e'],['#efe2c9','#2d7a4a']][i%4]
    c.beginPath()
    const pts=[],n=26
    for(let k=0;k<n;k++){
      const a=k/n*Math.PI*2,rx=w*.42*(1-.25*rnd()),ry=h*.44*(1-.3*rnd())
      pts.push([w/2+Math.cos(a)*rx*(Math.abs(Math.cos(a))>.6?1:.95),h/2+Math.sin(a)*ry])
    }
    pts.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
    c.fillStyle=colours[0];c.fill();c.save();c.clip()
    c.fillStyle=colours[1];c.globalAlpha=.85
    c.fillRect(0,h*(.15+rnd()*.15),w,h*.14)
    for(let k=0;k<5;k++)c.fillRect(w*(.15+rnd()*.2),h*(.45+k*.08),w*(.3+rnd()*.4),h*.035)
    c.globalAlpha=.25;c.fillStyle='#7a6a4a';for(let k=0;k<14;k++){c.beginPath();c.arc(rnd()*w,rnd()*h,3+rnd()*10,0,Math.PI*2);c.fill()}
    c.restore()
    // Scraps of older paper left under it, white.
    c.fillStyle='rgba(245,242,232,.9)';for(let k=0;k<3;k++)c.fillRect(rnd()*w*.8,h*(.82+rnd()*.1),8+rnd()*14,5+rnd()*6)
  },
  // A column of small stickers: bright squares and circles with a logo-less mark, some half peeled.
  sticker(c,w,h,i,rnd){
    const colours=['#f4d03f','#e74c3c','#ffffff','#2ecc71','#3498db','#111111','#ff7eb6']
    let y=8
    while(y<h-26){
      const s=18+rnd()*22,x=w/2-s/2+(rnd()-.5)*30,col=colours[Math.floor(rnd()*colours.length)]
      c.save();c.translate(x+s/2,y+s/2);c.rotate((rnd()-.5)*.5)
      c.fillStyle=col
      if(rnd()<.35){c.beginPath();c.arc(0,0,s/2,0,Math.PI*2);c.fill()}else c.fillRect(-s/2,-s/2,s,s)
      c.fillStyle=col==='#111111'?'#f4f4f4':'#1a1a1a'
      c.fillRect(-s*.3,-s*.08,s*.6,s*.16);if(rnd()<.5)c.fillRect(-s*.08,-s*.3,s*.16,s*.6)
      // Half peeled: a pale corner.
      if(rnd()<.4){c.fillStyle='rgba(240,240,235,.95)';c.beginPath();c.moveTo(s/2,s/2);c.lineTo(s/2-s*.45,s/2);c.lineTo(s/2,s/2-s*.45);c.fill()}
      c.restore()
      y+=s+4+rnd()*10
    }
  }
}
