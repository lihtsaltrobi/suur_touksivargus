// B2184: what stands on the screen for one who plays billiards: whose turn it is and what happened, both sides with the balls they still have, the strength,
// where the white ball is hit, the buttons. The table itself takes the mouse and the finger (.cloth covers it). Written again only where something changed.
import {show} from '../screen.js'
import {colourOf} from './art.js'
import {EDGE} from './sim.js'

export const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const CSS=`
#bl{position:fixed;inset:0;z-index:1;pointer-events:none;font:800 16px DM,Arial;color:#fff}
#bl .cloth{position:absolute;inset:0;pointer-events:auto;touch-action:none;cursor:grab}
#bl button{pointer-events:auto;font:inherit;color:inherit;border:0;border-radius:0;min-height:44px;min-width:0;background:var(--line);touch-action:manipulation}
#bl button:disabled{opacity:.45}
#bl .top{position:absolute;left:0;right:0;margin:auto;top:var(--pad);width:min(620px,calc(100vw - 2*clamp(150px,17vw,230px)));display:grid;grid-template-columns:1fr 1fr;gap:4px}
#bl .say{grid-column:1/3;position:relative;background:var(--ink);padding:8px 16px 11px;text-align:center;font-size:18px;line-height:1.25;overflow:hidden}
#bl .say b{color:var(--gold)}#bl .say .hot{color:var(--red)}
#bl .bar{position:absolute;left:0;bottom:0;height:4px;width:0;background:var(--gold)}
#bl .side{background:var(--ink);padding:5px 10px;display:flex;align-items:center;gap:8px;min-width:0;font-size:15px}
#bl .side.on{box-shadow:inset 0 -3px var(--gold)}
#bl .side b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#bl .side:nth-of-type(3){flex-direction:row-reverse}#bl .side:nth-of-type(3) b{text-align:right}
#bl .side i{display:inline-block;width:13px;height:13px;border-radius:50%;margin-left:2px;vertical-align:-2px}
#bl .side small{font-size:13px;color:var(--dim)}
#bl .dock{position:absolute;left:0;right:0;bottom:var(--pad);margin:auto;width:min(700px,calc(100vw - 2*clamp(120px,13vw,190px) - 2*var(--pad)));background:var(--ink);padding:8px;box-sizing:border-box;display:grid;grid-template-columns:72px 1fr;gap:7px 10px;align-items:center}
#bl .ball{pointer-events:auto;touch-action:none;cursor:pointer;width:72px;height:72px;grid-row:1/3;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#c3cede);position:relative}
#bl .ball u{position:absolute;width:14px;height:14px;margin:-7px;border-radius:50%;background:var(--red);left:50%;top:50%}
#bl .force{pointer-events:auto;touch-action:none;cursor:ew-resize;height:44px;background:#000;position:relative;overflow:hidden}
#bl .force s{position:absolute;inset:0 auto 0 0;background:var(--gold)}
#bl .force span{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 14px;color:#fff;text-shadow:0 1px 3px #000,0 0 3px #000}
#bl .do{display:flex;gap:6px}
#bl .do button{flex:1;padding:4px 6px;font-size:15px;line-height:1.15;display:flex;align-items:center;justify-content:center;gap:6px}
#bl .do .main{flex:1.5;background:var(--gold);color:var(--ink);font-weight:1000}
#bl .do .main kbd{background:var(--ink);color:#fff;box-shadow:none}
#bl kbd{font-size:13px;padding:1px 6px;min-width:20px}
#bl .dock.wait{grid-template-columns:1fr}#bl .dock.wait :is(.ball,.force){display:none}
.touch #bl kbd{display:none}
body.bl-on :is(#cross,#mouseHint,#prompt){display:none}
body.bl-on :is(#mapButton,#tasks){visibility:hidden}
body.bl-on.touch #pad{visibility:hidden}
body.bl-on #notes{bottom:calc(var(--pad) + 130px);top:auto}
@media(max-width:760px) and (min-height:421px){
  #bl .top{width:auto;left:8px;right:8px;top:calc(var(--pad) + 66px)}
  #bl .say{font-size:16px;padding:6px 10px 10px}
  #bl .side{font-size:14px;padding:4px 7px;gap:5px;flex-wrap:wrap}#bl .side i{width:11px;height:11px;margin-left:1px}
  #bl .dock{left:8px;right:8px;width:auto;bottom:max(8px,env(safe-area-inset-bottom))}
  #bl .do{grid-column:1/3}#bl .ball{grid-row:auto;width:64px;height:64px}#bl .dock{grid-template-columns:64px 1fr}
  #bl .force{height:52px}#bl .do button{font-size:14px;min-height:50px}#bl kbd{display:none}
}
@media(max-height:420px){
  #bl .top{left:6px;right:6px;width:auto;top:4px;grid-template-columns:1fr 1.7fr 1fr}
  #bl .say{grid-column:2;grid-row:1;font-size:13px;line-height:1.15;padding:2px 8px 5px;min-height:32px;display:grid;align-content:center}#bl .side{font-size:12px;padding:2px 7px;grid-row:1;gap:4px}#bl .side small{display:none}#bl .side i{width:9px;height:9px;margin-left:1px}
  #bl .dock{left:6px;right:6px;width:auto;bottom:4px;padding:4px 6px;grid-template-columns:46px 1fr 1.7fr}#bl .dock.wait{grid-template-columns:1fr}
  #bl .ball{grid-row:auto;width:46px;height:46px}#bl .do button{font-size:13px;padding:2px 4px}#bl kbd{display:none}
  body.bl-on.touch :is(#state,#menuButton){visibility:hidden}
}
body.tv #bl :is(.top,.dock){zoom:var(--z)}body.tv #bl :is(small,kbd,.side){font-size:15px}`
// command(id): a button; drag(what 'down'|'move'|'up'|'off', x, y): the table; force(0–100); spin(x, y) in hundredths of the radius.
export function mount({command,drag,force,spin}){
  const style=document.createElement('style'),root=document.createElement('div');style.textContent=CSS;root.id='bl';root.lang='et'
  root.innerHTML='<div class="cloth"></div><div class="top"><div class="say" role="status"><span></span><div class="bar"></div></div><div class="side"></div><div class="side"></div></div>'+
    '<div class="dock"><div class="ball" role="img" aria-label="Kuhu lööd valget palli"><u></u></div><div class="force" role="slider" aria-label="Tugevus" aria-valuemin="1" aria-valuemax="100"><s></s><span><b>Tugevus</b><b></b></span></div><div class="do"></div></div>'
  root.prepend(style);show(root,'window');document.body.classList.add('bl-on')
  const $=s=>root.querySelector(s),was=new Map(),sides=[...root.querySelectorAll('.side')],ball=$('.ball'),bar=$('.force'),dot=$('.ball u'),fill=$('.force s'),word=$('.force span b:last-child'),dock=$('.dock'),time=$('.bar')
  root.addEventListener('click',e=>{const b=e.target.closest('button[data-do]');if(b){e.stopPropagation();command(b.dataset.do);b.blur()}})
  // One pointer at a time on each part; f(e, 'down'|'move'|'up').
  const hold=(el,f)=>{
    let id=null;const on=(name,g)=>el.addEventListener(name,e=>{e.preventDefault();e.stopPropagation();g(e)})
    on('pointerdown',e=>{if(id!==null)return;id=e.pointerId;try{el.setPointerCapture(id)}catch{}f(e,'down')})
    on('pointermove',e=>{if(id===e.pointerId)f(e,'move')});on('pointerup',e=>{if(id===e.pointerId){id=null;f(e,'up')}});on('pointercancel',e=>{if(id===e.pointerId){id=null;f(e,'off')}});on('contextmenu',()=>{})
  }
  const cloth=$('.cloth');hold(cloth,(e,what)=>drag(what,e.clientX,e.clientY));cloth.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();force(null,e.deltaY<0?4:-4)},{passive:false})
  hold(bar,e=>{const r=bar.getBoundingClientRect();force(Math.round((e.clientX-r.left)/r.width*100))})
  hold(ball,e=>{const r=ball.getBoundingClientRect();let x=((e.clientX-r.left)/r.width*2-1)*100,y=(1-(e.clientY-r.top)/r.height*2)*100;if(Math.abs(x)<9&&Math.abs(y)<9)x=y=0;spin(x*.62,y*.62)})
  const put=(k,el,html)=>{if(was.get(k)===html)return;was.set(k,html);el.innerHTML=html}
  let p0=-1,x0=99,y0=99,w0=-1,mode=null
  return {
    root,
    say(html){put('say',$('.say span'),html)},
    time(k,hot){const w=Math.round(k*250)/2.5;if(w===w0)return;w0=w;time.style.width=w+'%';time.style.background=hot?'var(--red)':''},
    // side n: a name, the balls it still has, whether it is its turn.
    side(n,name,list,on,word=''){put('side'+n,sides[n],name===null?'':'<b>'+esc(name)+'</b>'+(word?'<small>'+word+'</small>':'')+'<span>'+list.map(i=>'<i style="background:'+(i>8?'linear-gradient(#fff 25%,'+colourOf(i)+' 25% 75%,#fff 75%)':colourOf(i))+'"></i>').join('')+'</span>');sides[n].classList.toggle('on',on);sides[n].hidden=name===null},
    aim(p,x,y){
      if(p!==p0){p0=p;fill.style.width=p+'%';word.textContent=p;bar.setAttribute('aria-valuenow',p)}
      if(x!==x0||y!==y0){x0=x;y0=y;dot.style.left=50+x/EDGE*31+'%';dot.style.top=50-y/EDGE*31+'%'}
    },
    buttons(list,wait){if(mode!==wait){mode=wait;dock.classList.toggle('wait',wait)}put('do',$('.do'),list.map(([id,key,text,main,off])=>'<button data-do="'+id+'"'+(main?' class="main"':'')+(off?' disabled':'')+'><kbd>'+key+'</kbd><span>'+text+'</span></button>').join(''))},
    // The part of the screen that is free, px.
    free(){const a=$('.top').getBoundingClientRect(),b=dock.getBoundingClientRect(),m=innerWidth<760?6:18;return {l:m,r:innerWidth-m,t:a.bottom+m*.5,b:b.top-m*.5}},
    remove(){root.remove();document.body.classList.remove('bl-on')}
  }
}
