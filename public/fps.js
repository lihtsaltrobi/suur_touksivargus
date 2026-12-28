// B1492: Raudkoridor on the office computer's screen. A raycaster draws 320×200 pixels, scaled up with crisp
// pixels; every wall, foe and item is painted here in code. Keys come from the onKey hook in office-desk.js,
// the mouse turns through pointer lock on the game's own canvas, and touch has a stick, a look drag and buttons.
// The rules (maps, shots, foes) are in fps-rules.js.
import {pad as gamepad} from './rumble.js'
import {layerMark} from './pad-rules.js'
import {title,levels,start,step,cast,next,weapons,readBest,better} from './fps-rules.js'

const W=320,H=200,VIEW=176,FOV=Math.PI/3,PROJ=W/2/Math.tan(FOV/2),KEY='raudkoridor:rekord'
const rgb=(r,g,b)=>(255<<24|b<<16|g<<8|r)>>>0
const cl=v=>v<0?0:v>255?255:v|0
function shade(c,k){return (255<<24|((c>>16&255)*k>>8)<<16|((c>>8&255)*k>>8)<<8|(c&255)*k>>8)>>>0}

// 32×32 pictures, painted with a few primitives and a seeded wobble so they look the same every time.
function paint(fn,seed=1){
  const t=new Uint32Array(1024)
  let n=seed
  const rnd=()=>(n=(n*1664525+1013904223)>>>0)/4294967296
  const set=(x,y,c)=>{x|=0;y|=0;if(x>=0&&y>=0&&x<32&&y<32)t[y*32+x]=c}
  const box=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)set(x+i,y+j,c)}
  const ell=(cx,cy,rx,ry,c)=>{for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++)if(x*x/(rx*rx)+y*y/(ry*ry)<=1)set(cx+x,cy+y,c)}
  const noise=(r,g,b,a,x0=0,y0=0,w=32,h=32)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){const d=(rnd()*2-1)*a;set(x,y,rgb(cl(r+d),cl(g+d),cl(b+d)))}}
  fn({set,box,ell,noise,rnd,t})
  return t
}
const door=paint(({box,set,noise})=>{
  noise(40,118,62,8);box(0,0,32,2,rgb(30,38,34));box(0,0,2,32,rgb(30,38,34));box(30,0,2,32,rgb(30,38,34))
  box(5,3,22,7,rgb(150,255,170));for(let x=10;x<22;x++)set(x,6,rgb(255,255,255))
  for(let i=0;i<3;i++){set(19+i,4+i,rgb(255,255,255));set(19+i,8-i,rgb(255,255,255))}
  box(15,12,2,20,rgb(28,80,40));box(24,19,3,2,rgb(240,200,60))
})
const art=[
  // Industry62 kontor: wall panels, glass partitions, filing cabinets.
  {ceil:rgb(92,92,100),floor:rgb(58,68,96),walls:[null,
    paint(({noise,box})=>{noise(196,186,158,9);box(15,0,1,32,rgb(150,140,118));box(31,0,1,32,rgb(150,140,118));box(0,28,32,4,rgb(92,70,52));box(4,12,3,5,rgb(235,235,230))},2),
    paint(({noise,box,set})=>{noise(92,150,188,6);for(let i=0;i<32;i++){set(i,31-i,rgb(170,210,235));set(i+4,31-i,rgb(140,190,220))}
      box(0,0,32,2,rgb(120,128,138));box(0,30,32,2,rgb(120,128,138));box(0,0,2,32,rgb(120,128,138));box(30,0,2,32,rgb(120,128,138));box(0,15,32,2,rgb(120,128,138))},3),
    paint(({noise,box})=>{noise(112,124,112,7);for(const y of [0,10,20,30])box(0,y,32,2,rgb(60,66,60));for(const y of [5,15,25])box(13,y,6,2,rgb(220,220,210));box(15,0,2,32,rgb(80,88,80))},4),
    door]},
  // Tallinna tunnelid: concrete, old brick with pipes, rusty plates.
  {ceil:rgb(34,34,32),floor:rgb(52,48,42),walls:[null,
    paint(({noise,box})=>{noise(112,112,106,18);box(0,15,32,1,rgb(70,70,66));box(0,31,32,1,rgb(70,70,66));box(10,0,1,15,rgb(70,70,66));box(26,16,1,15,rgb(70,70,66))},5),
    paint(({noise,box})=>{noise(88,84,78,6);for(let r=0;r<4;r++)for(let c=-1;c<2;c++)noise(150,62,44,14,c*16+(r%2)*8+1,r*8+1,15,7);box(0,22,32,4,rgb(120,124,130));box(0,22,32,1,rgb(170,174,180))},6),
    paint(({noise,box,set,rnd})=>{noise(128,78,40,16);for(let i=0;i<60;i++)set(rnd()*32,rnd()*32,rgb(90,50,24));box(0,15,32,1,rgb(70,40,20));for(const [x,y] of [[3,3],[28,3],[3,19],[28,19]])box(x,y,2,2,rgb(190,170,150))},7),
    door]},
]
const sprites=[
  {g:paint(({ell,box,set,rnd})=>{ // Paberikoll: a crumpled paper monster
    ell(16,16,10,10,rgb(236,236,226));for(let i=0;i<40;i++){const a=rnd()*6.28,r=rnd()*9;set(16+Math.cos(a)*r,16+Math.sin(a)*r,rgb(170,170,162))}
    box(11,12,3,3,0xff000000);box(18,12,3,3,0xff000000);set(12,13,rgb(255,40,40));set(19,13,rgb(255,40,40));box(10,10,4,1,0xff000000);box(18,10,4,1,0xff000000)
    box(11,19,10,3,0xff000000);for(let x=11;x<21;x+=2){set(x,19,rgb(255,255,255));set(x+1,21,rgb(255,255,255))}
    box(12,26,2,5,0xff202020);box(18,26,2,5,0xff202020);box(10,31,4,1,0xff202020);box(18,31,4,1,0xff202020);box(3,16,4,1,0xff202020);box(25,16,4,1,0xff202020)}),
   s:paint(({box,set})=>{ // Printerirobot: a printer on legs with a red eye
    box(8,3,16,8,rgb(250,250,246));for(const y of [5,7,9])box(10,y,12,1,rgb(150,150,150))
    box(5,10,22,3,rgb(140,140,144));box(5,13,22,10,rgb(190,190,186));box(8,11,16,1,0xff101010)
    box(7,15,7,4,rgb(40,60,50));set(9,16,rgb(90,255,120));set(11,17,rgb(90,255,120));box(19,15,5,3,rgb(240,30,30))
    box(8,23,3,7,rgb(60,60,64));box(21,23,3,7,rgb(60,60,64));box(6,30,6,2,rgb(40,40,44));box(20,30,6,2,rgb(40,40,44))})},
  {g:paint(({ell,box,set})=>{ // Tunnelirott: a big tunnel rat
    for(let i=0;i<8;i++)set(28+Math.round(Math.sin(i)*1.5),23-i*.2+i,rgb(220,150,150))
    ell(18,23,11,7,rgb(112,82,58));ell(18,27,8,2,rgb(152,122,92));ell(8,21,6,5,rgb(112,82,58));ell(9,15,2,3,rgb(200,130,130))
    set(2,22,rgb(230,140,150));set(6,19,rgb(255,30,30));set(7,19,rgb(255,30,30));box(3,25,2,2,rgb(250,250,240))
    for(const x of [10,15,22,26])box(x,29,2,3,rgb(80,58,40))}),
   s:paint(({ell,box})=>{ // Torukoll: a green sludge that throws pipe junk
    ell(16,19,9,12,rgb(72,200,84));ell(12,13,2,3,rgb(170,255,170));box(9,26,2,6,rgb(40,140,52));box(20,27,2,5,rgb(40,140,52));box(15,29,2,3,rgb(40,140,52))
    box(10,14,4,4,rgb(250,230,60));box(18,14,4,4,rgb(250,230,60));box(11,15,2,2,0xff000000);box(19,15,2,2,0xff000000);box(12,22,8,2,rgb(20,70,24))
    box(23,17,9,3,rgb(130,132,140));box(23,17,9,1,rgb(190,192,200))})},
]
const items={
  h:paint(({box,set})=>{ // a mug of coffee
    box(10,18,11,13,rgb(240,240,234));box(11,18,9,2,rgb(92,52,26));box(21,21,3,1,rgb(240,240,234));box(23,21,1,6,rgb(240,240,234));box(21,26,3,1,rgb(240,240,234))
    box(13,23,5,3,rgb(210,40,40));for(const [x,y] of [[13,15],[14,13],[13,11],[17,15],[18,13],[17,11]])set(x,y,rgb(210,210,210))}),
  a:paint(({box})=>{ // a box of nails
    for(const [x,h] of [[10,5],[14,6],[18,5],[22,4]]){box(x,20-h,1,h,rgb(205,205,215));box(x-1,20-h,3,1,rgb(160,160,170))}
    box(7,20,18,11,rgb(222,182,40));box(7,20,18,1,rgb(250,220,90));box(10,23,12,5,rgb(40,40,40))}),
  x:paint(({ell,set,rnd})=>{ell(16,29,12,3,rgb(110,22,20));for(let i=0;i<14;i++)set(6+rnd()*20,26+rnd()*4,rgb(160,150,140))}),
}

// host: release() frees the city's mouse and keys; store is localStorage.
// B966: score() puts a finished game on the shared board.
export function arcade({release=()=>{},store=globalThis.localStorage,score=()=>{}}={}){
  let root,frame,canvas,ctx,img,buf,menu,pad,hint
  let s=null,on=false,raf=0,last=0,best=0,turn=0,pick=null,mouseFire=false,touchFire=false,stick=null,drag=null,letting=false,wasLocked=false
  const held=new Set(),zbuf=new Float32Array(W)
  const locked=()=>canvas&&document.pointerLockElement===canvas
  const down=(...codes)=>codes.some(c=>held.has(c))?1:0
  function load(){try{best=readBest(store?.getItem(KEY))}catch{best=0}}
  function save(){if(!s)return;best=better(best,s.score);try{store?.setItem(KEY,String(best))}catch{}}

  function build(){
    root=el('div',document.body,'position:fixed;inset:0;z-index:60;background:#050507;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;touch-action:none;user-select:none;-webkit-user-select:none;font:14px/1.3 ui-monospace,Consolas,monospace;color:#9aa')
    root.id='retro';root.lang='et';root.style.display='none'
    frame=el('div',root,'position:relative;width:min(96vw,calc(86vh*1.6));aspect-ratio:320/200;border:10px solid #2c2d33;border-radius:8px;box-shadow:0 0 0 2px #111,0 10px 40px #000')
    canvas=el('canvas',frame,'display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;cursor:crosshair')
    canvas.width=W;canvas.height=H;canvas.setAttribute('aria-label',title)
    ctx=canvas.getContext('2d');img=ctx.createImageData(W,H);buf=new Uint32Array(img.data.buffer)
    menu=el('div',frame,'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#000a;color:#ffd21f;text-align:center;text-shadow:2px 2px 0 #000')
    hint=el('div',root,'font-size:13px;text-align:center;padding:0 10px')
    pad=el('div',root,'position:absolute;inset:0;pointer-events:none;display:none')
    const button=(text,style,fn)=>{const b=el('button',pad,'position:absolute;pointer-events:auto;border:2px solid #fff6;border-radius:50%;background:#0008;color:#fff;font:700 14px DM,Arial;touch-action:none;'+style);b.textContent=text;fn(b);return b}
    button('Tuli','right:22px;bottom:24px;width:84px;height:84px;background:#b0303099',b=>{
      b.onpointerdown=e=>{e.stopPropagation();e.preventDefault();touchFire=true;b.setPointerCapture?.(e.pointerId)}
      b.onpointerup=b.onpointercancel=()=>{touchFire=false}
    })
    button('Relv','right:116px;bottom:30px;width:58px;height:58px',b=>{b.onpointerdown=e=>{e.stopPropagation();e.preventDefault();if(s)pick=1-s.p.gun}})
    button('✕','right:14px;top:14px;width:48px;height:48px;font-size:20px',b=>{b.setAttribute('aria-label','Välju');b.onpointerdown=e=>{e.stopPropagation();e.preventDefault();close()}})
    canvas.addEventListener('mousedown',e=>{
      if(!s||s.phase!=='play'||mode!=='play')return
      if(!locked()){lock();return}
      if(e.button===0)mouseFire=true
    })
    window.addEventListener('mouseup',e=>{if(e.button===0)mouseFire=false})
    document.addEventListener('mousemove',e=>{if(on&&locked())turn+=e.movementX*.0026})
    document.addEventListener('pointerlockchange',()=>{
      // Esc while the mouse is held goes to the browser, which lets go: that is the way out too.
      if(locked()){wasLocked=true;return}
      if(on&&wasLocked&&!letting&&document.hasFocus())close()
      wasLocked=letting=false
    })
    window.addEventListener('keyup',e=>held.delete(e.code))
    window.addEventListener('blur',()=>{held.clear();mouseFire=touchFire=false})
    // Touch: the left half is a stick where the finger lands, the right half turns the view.
    root.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse'||e.target.closest('button'))return
      touched()
      if(mode!=='play'||s?.phase!=='play')return
      e.preventDefault()
      if(e.clientX<innerWidth/2&&!stick)stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}
      else if(!drag)drag={id:e.pointerId,x:e.clientX}
    })
    root.addEventListener('pointermove',e=>{
      if(stick?.id===e.pointerId){stick.dx=e.clientX-stick.x;stick.dy=e.clientY-stick.y}
      if(drag?.id===e.pointerId){turn+=(e.clientX-drag.x)*.007;drag.x=e.clientX}
    })
    const lift=e=>{if(stick?.id===e.pointerId)stick=null;if(drag?.id===e.pointerId)drag=null}
    root.addEventListener('pointerup',lift);root.addEventListener('pointercancel',lift)
    if(document.body.classList.contains('touch'))touched()
  }
  function touched(){pad.style.display='block';hint.textContent='Vasak pool liigub · parem pool pöörab · Tuli tulistab · Relv vahetab · ✕ väljub'}
  function lock(){try{const r=canvas.requestPointerLock?.();r?.catch?.(()=>{})}catch{}}
  function unlock(){if(locked()){letting=true;document.exitPointerLock()}}

  let mode='menu'
  function screen(){
    menu.replaceChildren()
    const playing=mode==='play'&&s.phase==='play'
    menu.style.display=playing?'none':'flex'
    if(playing)return
    const head=(text,size=30)=>el('div',menu,`font:900 ${size}px/1 ui-monospace,Consolas,monospace;letter-spacing:.06em`).textContent=text
    const line=text=>el('div',menu,'font-size:14px;color:#e6e6e6').textContent=text
    const choice=(text,fn)=>{const b=el('button',menu,'font:700 15px ui-monospace,Consolas,monospace;padding:6px 16px;min-width:60%;background:#1d1e24;color:#ffd21f;border:2px solid #ffd21f;border-radius:0;cursor:pointer');b.textContent=text;b.onclick=fn;return b}
    if(mode==='menu'){
      head(title.toUpperCase(),34);line('Industry62 arvuti · 90ndate stiilis kontorisõda')
      line('Rekord: '+best)
      levels.forEach((l,i)=>choice((i+1)+' · '+l.name,()=>begin(i)))
    }else if(s.phase==='clear'){
      head('TASE LÄBITUD');line('Skoor '+s.score+' · Rekord '+best)
      choice('Edasi: '+levels[s.n+1].name,()=>go(next(s)))
    }else{
      head(s.phase==='won'?'VÕITSID!':'SAID OTSA');line('Skoor '+s.score+' · Rekord '+best)
      choice(s.phase==='won'?'Uuesti algusest':'Proovi uuesti',()=>go(next(s)))
    }
    choice(gamepad.on?'Välju':'Välju · Esc',close)
  }
  function begin(n){go(start(n))}
  function go(state){
    if(mode==='play')save()
    s=state;mode='play';held.clear();stick=drag=null;mouseFire=touchFire=false
    screen()
    if(pad.style.display!=='block')lock()
  }
  function ended(){save();if(s?.score>0)score('raudkoridor',s.score);unlock();screen()} // B966: the shared board

  function input(dt){
    const f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),side=down('KeyD')-down('KeyA')
    let sf=0,ss=0
    if(stick){const k=1/45;sf=Math.max(-1,Math.min(1,-stick.dy*k));ss=Math.max(-1,Math.min(1,stick.dx*k))}
    const r={forward:f+sf,side:side+ss,turn:turn+(down('ArrowRight')-down('ArrowLeft'))*2.6*dt,
      fire:mouseFire||touchFire||!!down('Space','ControlLeft','ControlRight'),gun:pick}
    turn=0;pick=null
    return r
  }
  function tick(t){
    raf=requestAnimationFrame(tick)
    const dt=Math.min(.05,Math.max(0,(t-last)/1000));last=t
    if(mode==='play'&&s.phase==='play'){step(s,input(dt),dt);if(s.phase!=='play')ended()}
    draw()
  }

  function draw(){
    const {p}=s,a=art[s.n%art.length],look=sprites[s.n%sprites.length],half=VIEW/2
    for(let y=0;y<VIEW;y++){
      const k=y<half?140+(half-y)*1.3:70+(y-half)*2.1
      buf.fill(shade(y<half?a.ceil:a.floor,Math.min(256,k|0)),y*W,(y+1)*W)
    }
    for(let x=0;x<W;x++){
      const ray=p.a+Math.atan((x-W/2+.5)/PROJ),hit=cast(s,p.x,p.y,ray),perp=Math.max(.05,hit.dist*Math.cos(ray-p.a))
      zbuf[x]=perp
      const tex=a.walls[hit.cell]||a.walls[1],tx=Math.min(31,hit.u*32|0),lh=PROJ/perp,top=half-lh/2
      const k=Math.max(50,Math.min(256,(1.25-perp/13)*256|0))*(hit.side?.78:1)|0
      for(let y=Math.max(0,top|0),end=Math.min(VIEW,top+lh);y<end;y++)buf[y*W+x]=shade(tex[Math.min(31,(y-top)/lh*32|0)*32+tx],k)
    }
    const things=[]
    for(const o of s.foes)things.push({o,pic:o.dead?items.x:look[o.kind],size:o.dead?.9:.9,hurt:o.hurt})
    for(const o of s.items)if(!o.taken)things.push({o,pic:items[o.kind],size:.45,hurt:0})
    for(const t of things)t.d=Math.hypot(t.o.x-p.x,t.o.y-p.y)
    things.sort((u,v)=>v.d-u.d)
    for(const {o,pic,size,hurt,d} of things){
      let ang=Math.atan2(o.y-p.y,o.x-p.x)-p.a
      ang=Math.atan2(Math.sin(ang),Math.cos(ang))
      if(Math.abs(ang)>FOV/2+.4||d<.15)continue
      const perp=d*Math.cos(ang);if(perp<.1)continue
      const sx=W/2+Math.tan(ang)*PROJ,px=PROJ/perp*size,floor=half+PROJ*.5/perp,top=floor-px,left=sx-px/2
      const k=Math.max(50,Math.min(256,(1.25-perp/13)*256|0))
      for(let x=Math.max(0,left|0),xe=Math.min(W,left+px);x<xe;x++){
        if(perp>=zbuf[x])continue
        const tx=Math.min(31,(x-left)/px*32|0)
        for(let y=Math.max(0,top|0),ye=Math.min(VIEW,floor);y<ye;y++){
          const c=pic[Math.min(31,(y-top)/px*32|0)*32+tx]
          if(c)buf[y*W+x]=hurt>0?rgb(255,200,200):shade(c,k)
        }
      }
    }
    for(let i=VIEW*W;i<buf.length;i++)buf[i]=0xff2a2826
    ctx.putImageData(img,0,0)
    weapon()
    hud()
  }
  function weapon(){
    const {p}=s,moving=mode==='play'&&s.phase==='play'&&(held.size||stick)?1:0,t=s.time*8
    const bx=Math.sin(t)*4*moving|0,by=(Math.abs(Math.cos(t))*4*moving+s.flash*60)|0,x=W/2+bx,y=VIEW+by
    const r=(c,x0,y0,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x+x0,y+y0,w,h)}
    if(s.flash>0){r('#ffe066',-12,-62,24,14);r('#fff8d0',-6,-58,12,8)}
    if(p.gun===0){ // the stapler
      r('#2b2b30',-16,-40,32,40);r('#c8262c',-18,-50,36,14);r('#e04a4e',-18,-50,36,3);r('#b8bcc4',-6,-56,12,8);r('#16161a',-3,-52,6,3)
    }else{ // the nail gun
      r('#e8a020',-22,-38,44,22);r('#ffc850',-22,-38,44,3);r('#3a3a3e',-7,-56,14,20);r('#17171a',-3,-58,6,4);r('#2e2e32',-6,-16,16,16);r('#9a9ca4',14,-28,10,26)
    }
    if(mode==='play'&&s.phase==='play'){ctx.fillStyle='#fffc';ctx.fillRect(W/2-4,VIEW/2,3,1);ctx.fillRect(W/2+2,VIEW/2,3,1);ctx.fillRect(W/2,VIEW/2-4,1,3);ctx.fillRect(W/2,VIEW/2+2,1,3)}
    if(s.hurt>0){ctx.fillStyle=`rgba(220,0,0,${Math.min(.45,s.hurt)})`;ctx.fillRect(0,0,W,VIEW)}
  }
  function text(str,x,y,color,size=8,align='left'){
    ctx.font=`bold ${size}px ui-monospace,Consolas,monospace`;ctx.textAlign=align;ctx.textBaseline='alphabetic'
    ctx.fillStyle='#000';ctx.fillText(str,x+1,y+1);ctx.fillStyle=color;ctx.fillText(str,x,y)
  }
  function hud(){
    const {p}=s,gun=weapons[p.gun]
    ctx.fillStyle='#4a4844';ctx.fillRect(0,VIEW,W,1)
    text('TERVIS',6,185,'#9a958c',7);text(String(p.hp),6,197,p.hp>50?'#7cf07c':p.hp>25?'#ffd21f':'#ff4a3a',12)
    text(gun.name.toUpperCase(),74,185,'#9a958c',7);text(gun.ammo?'NAELU '+p.ammo:'∞',74,197,'#ffd21f',12)
    text('SKOOR',196,185,'#9a958c',7);text(String(s.score),196,197,'#e6e6e6',12)
    text('REKORD',262,185,'#9a958c',7);text(String(Math.max(best,s.score)),262,197,'#e6e6e6',12)
    if(mode==='play'&&s.time<3)text(s.name.toUpperCase(),W/2,16,'#ffd21f',10,'center')
    if(s.msgTime>0&&s.phase==='play')text(s.msg,W/2,30,'#ffffff',8,'center')
  }

  function open(){
    if(on)return
    if(!root)build()
    release();load()
    on=true;mode='menu';s=start(0);held.clear();turn=0;pick=null
    root.style.display='flex';screen()
    if(!hint.textContent||pad.style.display!=='block')hint.textContent=gamepad.on?'Vasak pulk liigu · parem pulk pööra · '+['Space','1','2','Esc'].map((k,i)=>layerMark('retro',k,gamepad.xbox)+[' tulista',' ',' relv',' välju'][i]).join(' · ').replace('  · ',' '):'WASD liigu · hiir või ←→ pööra · klõps, Space või Ctrl tulista · 1 2 relv · Esc välju'
    last=performance.now();raf=requestAnimationFrame(tick)
  }
  function close(){
    if(!on)return
    if(mode==='play')save()
    on=false;cancelAnimationFrame(raf);unlock();letting=false
    held.clear();stick=drag=null;mouseFire=touchFire=false
    root.style.display='none'
    release()
  }
  // Every key while the game is on: true keeps it from the city.
  function key(e){
    if(!on)return false
    const c=e.code
    if(c==='Escape'){close();return true}
    e.preventDefault?.()
    if(mode==='menu'){const i=['Digit1','Digit2'].indexOf(c);if(i>=0&&levels[i])begin(i);else if(c==='Enter')begin(0);return true}
    if(s.phase!=='play'){if(c==='Enter'||c==='Space')go(next(s));return true}
    if(c==='Digit1'||c==='Digit2')pick=c==='Digit1'?0:1
    held.add(c)
    return true
  }
  return {open,close,key,begin,turn(by){turn+=by},get menu(){return on&&menu.style.display!=='none'?menu:null},get on(){return on},get state(){return s},get best(){return best},get mode(){return mode}}
}
function el(tag,parent,style){const e=document.createElement(tag);if(style)e.style.cssText=style;parent.append(e);return e}
