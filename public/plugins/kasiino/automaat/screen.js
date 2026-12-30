// B2082: what the screens of the machines in play show: the reels, the lines that pay, the amounts, the four bonus rounds, the lamp of a big win. All
// machines together are one mesh with one picture, one draw, written again only while something moves on one of them. A machine nobody plays is not in it:
// there the hall's own picture of the screen is seen (sheet.js, signs.js idle). Places on a screen are signs.js SCREEN's 256 × 384, from the top left.
import {T} from '../../../art.js'
import {paper} from '../../../paper.js'
import {rgb} from '../mold.js'
import {themes,LINES,REEL,STOPS,SPIN,STEP,RACE,TRAM,VOICES,MOST,resultOf,worth,choices} from '../../../slots-rules.js'
import {SCREEN,SQUEEZE,WIN,sign,face,text,extras,drawExtra} from './signs.js'

const W=2048,H=1024,CELL=128,KEYS='abcdex',CHARS='0123456789+×€',WORDS=['VÕIT','PANUS','BOONUS!','PUHAS SÕIT','ASTU PEALE','JOOKSE EDASI','JÄID MAHA','KOORIS','MÄNG'],names=Object.keys(extras)
const GW=38,GH=64 // a letter's place in the picture
const cellOf=n=>[(n%16)*CELL,576+(n>>4)*CELL,CELL,CELL],signAt=(t,k)=>cellOf(t*6+KEYS.indexOf(k)),extraAt=k=>cellOf(24+names.indexOf(k)),WHITE=[2020,548,16,16]
const TILT=.12,CY=Math.cos(TILT),SY=Math.sin(TILT),PX=SCREEN.W/SCREEN.w,PY=SCREEN.H/SCREEN.h,OUT=.006
export const OPENS=900 // ms the three bonus pictures are shown before the bonus round begins
const GOLD=0xffca28,CREAM=0xfff8e6,DARK=0x0a0d14,TINT=[0xffd0e6,0xffe08a,0x9fe0ff,0xc8b4ff]
const clamp=k=>Math.max(0,Math.min(1,k)),smooth=k=>{k=clamp(k);return k*k*(3-2*k)}
// A point of the screen of a machine that stands at place, in the room.
export function spotOn(place,X,Y,out=OUT){const u=(X-SCREEN.w/2)*PX,h=(SCREEN.h/2-Y)*PY,y=1.18+h*CY+out*SY,v=.137-h*SY+out*CY,c=Math.cos(place.a),s=Math.sin(place.a);return [place.x+u*c+v*s,y,place.z-u*s+v*c]}

export function screens(root,{phone=false,max=900}={}){
  const k=phone?.5:1,c=paper(W*k,H*k),g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;g.scale(k,k)
  const pos=new Float32Array(max*12),uv=new Float32Array(max*8),col=new Float32Array(max*16),index=new Uint16Array(max*6),shape=new T.BufferGeometry(),wide=new Map()
  for(let i=0;i<max;i++)index.set([0,1,2,0,2,3].map(j=>i*4+j),i*6)
  const [P,U,C]=[[pos,3],[uv,2],[col,4]].map(([a,n])=>new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage));shape.setAttribute('position',P);shape.setAttribute('uv',U);shape.setAttribute('color',C);shape.setIndex(new T.BufferAttribute(index,1));shape.setDrawRange(0,0)
  const mesh=new T.Mesh(shape,new T.MeshBasicMaterial({map,vertexColors:true,fog:false,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}));mesh.name='Automaadid';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;mesh.userData.own=true;root.add(mesh)
  const job=(function*(){
    for(let t=0;t<4;t++){g.save();g.translate(t*384,0);g.scale(1.5,1.5);face(g,t,0,0);g.restore();yield}
    g.fillStyle='#fff';g.fillRect(2008,536,40,40)
    ;[...CHARS].forEach((ch,i)=>text(g,ch,1536+i*GW+GW/2,34,ch==='€'||ch==='×'||ch==='+'?48:56,'#fff'))
    WORDS.forEach((w,i)=>{g.font='700 36px Fredoka, Nunito, sans-serif';wide.set(w,Math.min(500,Math.ceil(g.measureText(w).width)+4));text(g,w,1538,92+i*48,36,'#fff',{align:'left'})});yield
    for(let t=0;t<4;t++){for(const q of KEYS){const [x,y]=signAt(t,q);sign(g,t,q,x+64,y+64,1.1)}yield}
    for(const n of names){const [x,y]=extraAt(n);drawExtra(g,n,x+64,y+64,1.1)}
    map.needsUpdate=true
  })()
  let n=0,place=null,ready=false,clip=null,out=OUT
  // The place [x,y,w,h] of the picture over the middle mx,my of the screen, w × h there, tinted, turned by a.
  function quad([ax,ay,aw,ah],mx,my,w,h,colour=0xffffff,alpha=1,a=0){
    if(n>=max||alpha<=0)return
    let x0=mx-w/2,x1=mx+w/2,y0=my-h/2,y1=my+h/2,u0=ax+1,u1=ax+aw-1,v0=ay+1,v1=ay+ah-1
    if(clip&&!a){ // cut at the window's edge
      const [l,t,r,b]=clip;if(x1<=l||x0>=r||y1<=t||y0>=b)return
      const du=(u1-u0)/w,dv=(v1-v0)/h;if(x0<l){u0+=(l-x0)*du;x0=l}if(x1>r){u1-=(x1-r)*du;x1=r}if(y0<t){v0+=(t-y0)*dv;y0=t}if(y1>b){v1-=(y1-b)*dv;y1=b}
    }
    const i=n*4,ca=Math.cos(a),sa=Math.sin(a),q=rgb(colour)
    for(let j=0;j<4;j++){
      const X=j===0||j===3?x0:x1,Y=j<2?y1:y0,dx=(X-mx)/SQUEEZE,dy=Y-my,at=a?spotOn(place,mx+(dx*ca-dy*sa)*SQUEEZE,my+dx*sa+dy*ca,out):spotOn(place,X,Y,out)
      pos.set(at,(i+j)*3);uv[(i+j)*2]=(j===0||j===3?u0:u1)/W;uv[(i+j)*2+1]=1-(j<2?v1:v0)/H;col[(i+j)*4]=q[0];col[(i+j)*4+1]=q[1];col[(i+j)*4+2]=q[2];col[(i+j)*4+3]=alpha
    }
    n++
  }
  const rect=(x,y,w,h,colour,alpha=1)=>quad(WHITE,x+w/2,y+h/2,w,h,colour,alpha)
  const pic=(at,x,y,size,o={})=>quad(at,x,y,size*SQUEEZE*(o.wide||1),size,o.c,o.k??1,o.a||0) // size: of the whole place, a picture of 100 is .86 of it
  // Digits and signs as text; x is its middle, its left (align -1) or right end (1).
  function number(s,x,y,size,colour,align=0,alpha=1){s=String(s);const w=size*GW/GH*1.04*SQUEEZE*1.1;let u=x-(align+1)/2*w*s.length+w/2;for(const ch of s){const i=CHARS.indexOf(ch);if(i>=0)quad([1536+i*GW,2,GW,GH],u,y,w,size,colour,alpha);u+=w}}
  function word(s,x,y,size,colour,align=0,alpha=1){const l=wide.get(s)||100,w=size*l/44*SQUEEZE*1.1;quad([1536,68+WORDS.indexOf(s)*48,l,46],x-align*w/2,y,w,size,colour,alpha)}

  function reels(m,now){
    const spun=!!m.r&&now>=m.t0+SPIN,res=resultOf(m.theme,m.to),beat=.5+.5*Math.sin((now-m.t0)/130),win=spun&&res.wins.length?res.wins[Math.floor(Math.max(0,now-m.t0-SPIN)/900)%res.wins.length]:null,lit=spun&&res.bonus&&!m.guest
    clip=[WIN.x,WIN.y,WIN.x+WIN.w,WIN.y+WIN.h]
    for(let i=0;i<3;i++){
      const k=clamp((now-m.t0)/STOPS[i]),gap=((m.from[i]-m.to[i])%REEL+REEL)%REEL,far=gap+(gap<12+i*8?REEL:0),knock=k>=1&&now-m.t0-STOPS[i]<160?Math.sin((now-m.t0-STOPS[i])/160*Math.PI)*-.07:0
      const p=m.to[i]+(k<1?far*(1-(1-(1-k)**1.5)):0)+knock,base=Math.floor(p),x=WIN.x+(i+.5)*WIN.col,strip=themes[m.theme].reels[i]
      for(let j=0;j<4;j++){
        const s=strip[((base+j)%REEL+REEL)%REEL],y=WIN.y+(j-(p-base)+.5)*WIN.cell,on=win?LINES[win.line][i]===j&&!knock:lit&&s==='x'&&j<3
        if(on)rect(WIN.x+i*WIN.col+4,y-WIN.cell/2+2,WIN.col-8,WIN.cell-4,GOLD,.55+.3*beat)
        pic(signAt(m.theme,s),x,y,(on?80+5*beat:78),{k:(win||lit)&&!on?.38:1})
      }
    }
    clip=null
  }
  function amounts(m,won){word('PANUS',20,339,12,0x9fb0c4,-1);number(m.bet+'€',20,358,25,CREAM,-1);word('VÕIT',SCREEN.w-20,339,12,0x9fb0c4,1);number(won+'€',SCREEN.w-20,358,27,won?GOLD:0x5c6a80,1)}
  const field=c=>rect(WIN.x-6,WIN.y-6,WIN.w+12,WIN.h+12,c),choose=(m,i,x,y,w,h)=>{if(m.may)rect(x,y,w,h,m.sel===i?GOLD:0xffffff,m.sel===i?.5:.1)}
  // The four small games. b: how it stands; k: how far the last step has been shown (0…1).
  const games=[
    (m,b,k,now)=>{
      field(0x3a4152);const x=i=>52+i*76,last=b.run.at(-1),before=b.run.length>1?b.run.at(-2).lane:1,go=last&&k<1
      clip=[WIN.x-4,WIN.y-4,WIN.x+WIN.w+4,WIN.y+WIN.h+4];const s=(b.run.length+(go?k-1:0))*300;for(const u of [90,166])for(let j=-1;j<5;j++)rect(u-2,WIN.y+((s+j*60)%300+300)%300-30,4,32,CREAM,.8)
      for(let i=0;i<3;i++)choose(m,i,x(i)-34,96,68,190)
      if(go){pic(extraAt('hole'),x(last.hole),70+k*330,78)}
      clip=null
      const hit=last&&last.lane===last.hole,at=last?x(before)+(x(last.lane)-x(before))*smooth(k/.4):x(1),shake=go&&hit&&k>.48?Math.sin(k*70)*.25*(1-k):0
      pic(extraAt('rider'),at,248-(shake?Math.abs(shake)*30:0),80,{a:shake});if(!go&&m.may)for(let i=0;i<3;i++)pic(extraAt('arrow'),x(i),160+3*Math.sin(now/180),m.sel===i?46:32,{c:m.sel===i?GOLD:CREAM,k:m.sel===i?1:.6})
      if(last&&k>.55&&!hit)number('+'+RACE.clean[b.run.length-1]*m.bet+'€',at,205-(k-.55)*40,26,0x72f6ad,0,go?1:.0)
      RACE.clean.forEach((v,i)=>{const q=b.run[i],done=q&&(i<b.run.length-1||k>.6),ok=done&&q.lane!==q.hole;rect(18+i*45,60,40,24,done?ok?0x17824c:0xc4242c:DARK,.95);number(done&&!ok?0:v*m.bet,38+i*45,73,17,CREAM)})
      if(b.run.length===5&&k>=1&&b.run.every(q=>q.lane!==q.hole)){rect(18,130,220,60,DARK,.9);word('PUHAS SÕIT',128,148,22,GOLD);number('+'+RACE.flag*m.bet+'€',128,174,26,0x72f6ad)}
    },
    (m,b,k)=>{
      field(0x0b2c48)
      for(let i=0;i<9;i++){const x=52+i%3*76,y=99+(i/3|0)*78,open=b.open.includes(i),last=open&&b.open.at(-1)===i,q=last?smooth(k):1;if(!open)choose(m,i,x-35,y-36,70,72)
        pic(extraAt(open&&q>.3?'open':'tin'),x,y,open&&q<1?84+10*Math.sin(q*Math.PI):84);if(!open||q<.4)continue
        const v=b.tins[i],up=(1-q)*14;if(v==='x'){pic(extraAt('cat'),x,y-8+up,64);number('×2',x+20,y+22,20,GOLD)}else number(v*m.bet+'€',x,y-6+up,v*m.bet>99?21:27,GOLD)}
    },
    (m,b,k,now)=>{
      const n=b.at,late=b.end==='late',go=k<1&&(late||b.at>(m.was?.at??b.at))
      field(0x141c3c);rect(10,56,236,140,0x1b2750);pic(signAt(2,'x'),210,88,46);rect(10,188,236,10,0x4a5268);for(let i=0;i<6;i++)rect(10+i*40,193,24,3,0x9aa4b8)
      const slide=go?1-smooth(k):0;clip=[10,56,246,200];for(const u of [0,1])pic(signAt(2,'c'),((36+u*170-slide*210)%340+340)%340,148,78,{k:.85})
      // Running on: this tram leaves, the next one is there or shows only its lights.
      if(go)pic(extraAt('side'),128+smooth(k*2)*230,150,104);if(!late)pic(extraAt('side'),(go?-120+248*smooth((k-.35)/.65):128)+(b.end==='in'?smooth((k-.4)/.6)*(b.at===TRAM.stops.length-1?0:220):0),150,104);else pic(extraAt('tail'),170+60*k,150-20*k,70-22*k)
      clip=null;TRAM.stops.forEach((v,i)=>rect(20+i*20,64,14,8,i<b.at||i===b.at&&!late?GOLD:0x4a5268))
      if(late){if(k<.55)return;word('JÄID MAHA',128,222,26,0xff8a8f);number(TRAM.late*m.bet+'€',128,262,38,GOLD);return}
      if(b.end){number(TRAM.stops[n]*m.bet+'€',128,245,46,GOLD);return}
      for(const i of [0,1]){const y=204+i*46;rect(14,y,228,42,m.sel===i&&m.may?GOLD:0x26345e);const c=m.sel===i&&m.may?DARK:CREAM;word(i?'JOOKSE EDASI':'ASTU PEALE',22,y+21,19,c,-1);number(TRAM.stops[b.at+i]*m.bet+'€',236,y+22,23,c,1)}
      if(m.may&&(now/500|0)%2)rect(14,204+m.sel*46,4,42,CREAM)
    },
    (m,b,k,now)=>{
      field(0x24123c);pic(signAt(3,'a'),128,134,150);const sum=b.sung.reduce((s,q,i)=>s+(i===b.sung.length-1?Math.round(q.n*smooth(k/.8)):q.n),0)
      word('KOORIS',130,74,18,CREAM,1);number(sum,138,73,26,GOLD,-1)
      VOICES.forEach((_,v)=>{const x=40+v*58.6,j=b.sung.findIndex(q=>q.v===v),q=b.sung[j],last=j===b.sung.length-1;if(!q){choose(m,v,x-27,166,54,124);pic(extraAt('singer'),x,236,62,{k:.28,c:TINT[v]});if(m.may&&m.sel===v)pic(extraAt('arrow'),x,190+3*Math.sin(now/180),30,{c:GOLD});return}
        for(let i=MOST-1;i>=0;i--){if(i>=q.n)continue;const up=last?smooth(k*q.n*.9-i*.8):1;if(up<=0)continue;const sing=2*Math.sin(now/260+i*1.7+v);pic(extraAt('singer'),x-12+i%2*24,272-(i>>1)*34+(1-up)*20+sing,46,{c:TINT[v],k:up})}})
    }
  ]
  function table(m){
    field(CREAM);[...KEYS].forEach((s,i)=>{const y=79+i*39.5;if(i%2)rect(10,y-19,236,39,0xead9b8,.8);for(let j=0;j<3;j++)pic(signAt(m.theme,s),32+j*36,y,42);if(s==='x')word('MÄNG',234,y,24,0x8a2a14,1);else number(themes[m.theme].pays[s]*m.bet+'€',234,y+1,28,DARK,1)})
  }
  return {
    mesh,get count(){return n},step(){return ready||=!!job.next().done},begin(){n=0},
    // m: {place, theme, from, to (the reels' stands), t0 (when they began to turn), bet, r, stepAt, may (the player's to choose), sel, pays (the table of
    // pays is open), guest, bigAt (the lamp turns from then on)}. Returns the amount shown as won.
    lay(m,now){
      place=m.place;const {r}=m,b=r?.bonus,spun=now>=m.t0+SPIN,open=b&&now>=m.t0+SPIN+OPENS,k=clamp((now-m.stepAt)/STEP)
      quad([m.theme*384,0,384,576],128,192,256,384)
      const shown=b&&k<.55&&m.was?m.was:b,won=spun&&r?m.bet*(r.pay+(open?worth(m.theme,shown):0)):0
      if(m.pays)table(m);else if(open)games[m.theme](m,b,k,now);else{reels(m,now);if(b&&spun){rect(10,150,236,54,DARK,.88);word('BOONUS!',128,177,38+3*Math.sin(now/90),GOLD)}}
      amounts(m,won)
      if(m.bigAt&&now>m.bigAt&&now<m.bigAt+9000){out=.24;const e=(now-m.bigAt)/1000,o=Math.min(1,e*3,(9-e));for(const s of [1,-1])pic(extraAt('rays'),128,-238,400,{c:s>0?GOLD:CREAM,k:o*.7,a:e*1.6*s});pic(extraAt('glow'),128,-238,300,{c:GOLD,k:o*(.7+.3*Math.sin(e*12))});out=OUT}
      return won
    },
    end(){shape.setDrawRange(0,n*6);mesh.visible=ready&&n>0;if(n)P.needsUpdate=U.needsUpdate=C.needsUpdate=true},
    free(){mesh.removeFromParent();shape.dispose();map.dispose();mesh.material.dispose()}
  }
}
// Where a finger or the mouse chooses in a bonus round: the choice at X,Y of the screen, or -1.
export function choiceAt(theme,b,X,Y){
  if(X<4||X>252||Y<50||Y>302)return -1
  const i=theme===0?Math.floor((X-14)/76):theme===1?Math.max(0,Math.min(2,Math.floor((X-14)/76)))+3*Math.max(0,Math.min(2,Math.floor((Y-60)/78))):theme===2?(Y<200?-1:Y<248?0:1):Math.max(0,Math.min(3,Math.floor((X-11)/58.6)))
  const at=theme===0?Math.max(0,Math.min(2,i)):i;return choices(theme,b).includes(at)?at:-1
}

