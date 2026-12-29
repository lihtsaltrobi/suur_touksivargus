// B2080: what stands over the cloth for the player who sits at it: the time for bets and what the dealer says, the last numbers, who sits there in which
// colour, what the place under the hand pays, one's chips and the buttons. The cloth itself takes the mouse and the finger (.cloth covers it).
// Parts are written again only when they change. Colours, sizes and corners as in docs/ui.md.
import {chipSvg} from '../chip-art.js'
import {colourOf,values} from '../../../roulette-rules.js'

export const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const CSS=`
#rl{position:fixed;inset:0;z-index:1;pointer-events:none;font:800 16px DM,Arial;color:#fff;--ink:#172233;--gold:#ffca28;--dim:#c3cede;--line:#43506a;--mint:#72f6ad;--red:#ee5f69;--side:clamp(150px,17vw,230px)}
#rl .cloth{position:absolute;inset:0;pointer-events:auto;touch-action:none;cursor:crosshair}
#rl .cloth.shut{cursor:default}
#rl button{pointer-events:auto;font:inherit;color:inherit;border:0;border-radius:0;min-height:44px;background:var(--line);touch-action:manipulation}
#rl button:disabled{opacity:.45}
#rl .top{position:absolute;left:var(--side);right:var(--side);top:var(--pad);display:flex;flex-direction:column;align-items:center;gap:5px}
#rl .say{position:relative;background:var(--ink);padding:8px 18px 10px;min-width:min(400px,100%);max-width:100%;box-sizing:border-box;text-align:center;font-size:18px;line-height:1.25;overflow:hidden}
#rl .say b{color:var(--gold)}#rl .say .won{color:var(--mint)}#rl .say .hot{color:var(--red)}
#rl .bar{position:absolute;left:0;bottom:0;height:4px;width:0;background:var(--gold)}
#rl .last{display:flex;gap:2px;background:var(--ink);padding:3px}
#rl .last i{font-style:normal;min-width:24px;height:22px;line-height:22px;text-align:center;font-size:13px;background:#000}
#rl .last .punane{background:#c4242c}#rl .last .roheline{background:#17824c}
#rl .last i:last-child{box-shadow:0 0 0 2px var(--gold)}
#rl .who{display:flex;flex-wrap:wrap;justify-content:center;gap:4px}
#rl .who span{background:var(--ink);padding:3px 9px;font-size:14px;white-space:nowrap}
#rl .who i{display:inline-block;vertical-align:-1px;margin-right:7px;width:13px;height:13px;border-radius:50%;box-shadow:0 0 0 2px #fff;flex:none}
#rl .who small{font-size:inherit;font-style:normal;color:var(--dim)}#rl .who .won{color:var(--mint)}
#rl .dock{position:absolute;left:0;right:0;bottom:var(--pad);margin:auto;width:min(760px,calc(100vw - 2*clamp(120px,13vw,190px) - 2*var(--pad)));background:var(--ink);padding:8px;box-sizing:border-box;display:flex;flex-direction:column;gap:7px}
#rl .spot{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:0 4px;font-size:16px;min-height:21px;white-space:nowrap}
#rl .spot b{overflow:hidden;text-overflow:ellipsis}
#rl .spot span{color:var(--dim)}#rl .spot span b{color:var(--mint)}
#rl .row{display:flex;gap:7px}
#rl .chips{display:flex;gap:4px}
#rl .chips button{width:50px;height:50px;padding:0;background:none;display:grid;place-items:center}
#rl .chips button.on{background:var(--gold)}
#rl .chips svg{display:block}
#rl .do{display:flex;gap:6px;flex:1}
#rl .do button{flex:1;min-width:0;padding:4px 6px;font-size:15px;line-height:1.15;display:flex;align-items:center;justify-content:center;gap:5px}
#rl .do .main{flex:1.35;background:var(--gold);color:var(--ink);font-weight:1000}
#rl .do .main kbd{background:var(--ink);color:#fff;box-shadow:none}
#rl kbd{font-size:13px;padding:1px 6px;min-width:20px}
#rl .mark{position:absolute;left:0;top:0;font-size:12px;line-height:16px;margin:-8px 0 0 -10px;width:20px;text-align:center;white-space:nowrap;color:#fff;box-shadow:0 0 0 1px var(--ink)}
#rl .mark.won{background:var(--mint)!important;color:var(--ink)!important}
.touch #rl kbd{display:none}
body.rl-on :is(#mouseHint,#objective,#cross){display:none}
body.rl-on :is(#miniZoom,#mapButton,#mobBar,#tasks){visibility:hidden}
body.rl-on.touch #pad{visibility:hidden}
body.rl-on #toast{bottom:calc(var(--pad) + 112px);top:auto}
@media(max-width:1500px){body.rl-on .session{visibility:hidden}}
@media(max-width:760px) and (min-height:421px){
  body.rl-on :is(.logo,.stats){visibility:hidden}
  body.rl-on.touch #menuButton{top:14px;left:10px}body.rl-on.touch #chatButton{top:15px;left:64px}
  #rl .top{left:8px;right:8px;top:calc(var(--pad) + 66px);gap:4px}
  #rl .say{font-size:16px;padding:6px 10px 9px;min-width:100%}
  #rl .last i{min-width:21px;height:20px;line-height:20px;font-size:12px}
  #rl .who span{font-size:12px;padding:2px 6px}#rl .who i{width:10px;height:10px}
  #rl .dock{left:8px;right:8px;width:auto;bottom:max(8px,env(safe-area-inset-bottom));padding:7px;gap:6px}
  #rl .spot{font-size:14px;gap:8px}
  #rl .row{flex-direction:column;gap:6px}
  #rl .chips{justify-content:space-between}#rl .chips button{flex:1;height:46px}
  #rl .do button{font-size:14px;padding:4px 3px}#rl kbd{display:none}
}
@media(max-height:420px){
  body.rl-on :is(.logo,.session,#miniZoom,#mapButton,#minimap,.stats){visibility:hidden}
  #rl .top{left:8px;right:96px;top:6px;flex-direction:row;flex-wrap:wrap;justify-content:flex-start;gap:4px}
  #rl .say{font-size:14px;padding:4px 10px 7px;min-width:210px;flex:1 1 250px;width:auto;max-width:340px}
  #rl .last i{min-width:19px;height:20px;line-height:20px;font-size:12px}#rl .last i:nth-last-child(n+7){display:none}
  #rl .who{flex-wrap:nowrap}#rl .who span{font-size:12px;padding:2px 6px}#rl .who i{width:9px;height:9px}#rl .who small{font-size:inherit;display:none}
  #rl .dock{left:6px;right:6px;width:auto;bottom:4px;padding:4px 6px;gap:2px}
  #rl .spot{font-size:13px;min-height:16px}
  #rl .chips button{width:46px;height:44px}
  #rl .do button{font-size:13px;padding:2px 4px}#rl kbd{display:none}
  body.rl-on #cash{display:none}body.rl-on.touch :is(#menuButton,#chatButton){visibility:hidden}
}`
export function mount({command,point}){
  const style=document.createElement('style'),root=document.createElement('div');style.textContent=CSS;root.id='rl';root.lang='et'
  root.innerHTML='<div class="cloth"></div><div class="marks"></div><div class="top"><div class="say" role="status"><span></span><div class="bar"></div></div><div class="last" role="img"></div><div class="who"></div></div>'+
    '<div class="dock"><div class="spot"><b></b><span></span></div><div class="row"><div class="chips"></div><div class="do"></div></div></div>'
  root.prepend(style);document.body.append(root);document.body.classList.add('rl-on')
  const $=s=>root.querySelector(s),cloth=$('.cloth'),was=new Map()
  root.addEventListener('click',e=>{const b=e.target.closest('button[data-do]');if(b){e.stopPropagation();command(b.dataset.do);b.blur()}})
  // Mouse: the place under it, a click lays, the right button takes back. A finger shows the place while it is down and lays when it is lifted.
  let finger=null
  const on=(name,f)=>cloth.addEventListener(name,e=>{e.preventDefault();e.stopPropagation();f(e)})
  on('pointermove',e=>{if(e.pointerType!=='touch'||finger===e.pointerId)point('over',e.clientX,e.clientY)})
  on('pointerdown',e=>{if(e.pointerType==='touch'){if(finger!==null)return;finger=e.pointerId;cloth.setPointerCapture(e.pointerId);point('over',e.clientX,e.clientY)}else point(e.button===2?'back':e.button?'':'lay',e.clientX,e.clientY)})
  on('pointerup',e=>{if(finger===e.pointerId){finger=null;point('lay',e.clientX,e.clientY)}})
  on('pointercancel',e=>{if(finger===e.pointerId){finger=null;point('off')}});on('pointerleave',e=>{if(e.pointerType!=='touch')point('off')});on('contextmenu',()=>{})
  const put=(s,html)=>{if(was.get(s)===html)return false;was.set(s,html);$(s).innerHTML=html;return true}
  return {
    root,put,cloth,
    bar(k,hot){const b=$('.bar');b.style.width=(k*100).toFixed(1)+'%';b.style.background=hot?'var(--red)':''},
    last(list){put('.last',list.map(n=>'<i class="'+colourOf(n)+'">'+n+'</i>').join(''));$('.last').setAttribute('aria-label','Viimased numbrid: '+list.join(', '))},
    chips(value,have){put('.chips',values.map((v,i)=>'<button data-do="chip'+i+'"'+(v===value?' class="on" aria-pressed="true"':'')+' aria-label="Žetoon '+v+' €"'+(v>have?' disabled':'')+'>'+chipSvg(v,42)+'</button>').join(''))},
    buttons(list){put('.do',list.map(([id,key,text,off,main])=>'<button data-do="'+id+'"'+(main?' class="main"':'')+(off?' disabled':'')+'><kbd>'+key+'</kbd><span>'+text+'</span></button>').join(''))},
    // Marks on the cloth: one's own amounts, [{x,y,text,won}].
    marks(list){const box=$('.marks');while(box.children.length<list.length){const d=document.createElement('div');d.className='mark';box.append(d)}
      ;[...box.children].forEach((d,i)=>{const m=list[i];d.hidden=!m;if(!m)return;if(d.textContent!==m.text)d.textContent=m.text;d.classList.toggle('won',!!m.won);d.style.width=m.text.length>2?'26px':'';d.style.marginLeft=m.text.length>2?'-13px':'';d.style.background=m.back;d.style.color=m.ink;d.style.transform='translate('+m.x.toFixed(1)+'px,'+m.y.toFixed(1)+'px)'})},
    // The free part of the screen between the parts, in px: {l,r,t,b}.
    free(){
      const W=innerWidth,H=innerHeight,a=$('.top').getBoundingClientRect(),b=$('.dock').getBoundingClientRect(),m=W<760?6:18
      return {l:m,r:W-m,t:a.bottom+m*.6,b:b.top-m*.6}
    },
    remove(){root.remove();document.body.classList.remove('rl-on')}
  }
}
