import {catalog,floors} from './layout.js'

// The design view's catalogue and tools. The transparent pad under them takes
// clicks, drags and taps on the floor plan instead of the game canvas.
const CSS=`
#apt .pad{position:fixed;inset:0;z-index:0;touch-action:none;cursor:crosshair;display:none}
#apt .cat,#apt .tools{position:fixed;z-index:2;background:#152032ed;border-radius:18px;padding:10px;box-shadow:0 3px 9px #10253632;display:none;font-size:13px}
#apt .cat{left:var(--pad);top:clamp(160px,21vh,180px);grid-template-columns:1fr 1fr;gap:5px;width:min(250px,38vw);max-height:calc(100dvh - 200px - var(--pad));overflow:auto}
#apt .tools{right:var(--pad);top:clamp(160px,23vh,210px);width:min(236px,40vw);flex-direction:column;gap:8px;max-height:calc(100dvh - 300px);overflow:auto}
#apt h3{grid-column:1/-1;margin:2px 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#9fb3c8}
#apt button{background:#ffffff14;border-radius:10px;padding:7px 9px;text-align:left}
#apt button.on{background:var(--gold);color:var(--ink)}
#apt .row{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
#apt .row button{flex:1 1 40%}
#apt .sw{flex:0 0 22px!important;width:22px;height:22px;padding:0;border-radius:50%;box-shadow:inset 0 0 0 2px #ffffff55}
#apt input[type=color]{width:30px;height:24px;border:0;padding:0;background:none;cursor:pointer}
#apt .open{position:fixed;z-index:1;right:var(--pad);top:clamp(160px,23vh,210px);background:#152032ed;border-radius:22px;padding:8px 15px;display:none}
#apt.ready .open{display:block}
.apt-on #apt .pad,.apt-on #apt .tools{display:flex}.apt-on #apt .cat{display:grid}
.apt-on #apt .open,.apt-on #mapButton,.apt-on #prompt,.apt-on #cross{display:none!important}
`
const walls=['#e9dcc6','#f6f3ec','#c9dfe8','#d6e6cc','#f2c4b4','#3d4a5c']
const tints=['#b98457','#7f5236','#dcc7a3','#a3abb0','#5f6f86','#b5524a']
export function panel(on){
  const style=document.createElement('style'),root=document.createElement('div')
  style.textContent=CSS;root.id='apt'
  const swatches=(list,kind)=>list.map(c=>'<button class=sw data-'+kind+'="'+c+'" style="background:'+c+'" aria-label="'+c+'"></button>').join('')
  root.innerHTML='<button class=open><kbd>B</kbd> Design flat</button><div class=pad></div>'+
    '<nav class=cat><h3>Furniture</h3>'+Object.entries(catalog).map(([t,c])=>'<button data-t='+t+'>'+c.name+'</button>').join('')+'</nav>'+
    '<div class=tools><h3>Tools</h3><div class=row>'+
    '<button data-do=rotate><kbd>R</kbd>Rotate</button><button data-do=remove><kbd>Del</kbd>Delete</button>'+
    '<button data-do=undo><kbd>Z</kbd>Undo</button><button data-do=turn><kbd>Q</kbd>Turn view</button></div>'+
    '<h3>Walls</h3><div class=row>'+swatches(walls,'wall')+'<input type=color name=wall aria-label="Wall colour"></div>'+
    '<h3>Floor</h3><div class=row>'+Object.entries(floors).map(([k,n])=>'<button data-floor='+k+'>'+n+'</button>').join('')+'</div>'+
    '<div class=row>'+swatches(tints,'tint')+'<input type=color name=tint aria-label="Floor colour"></div>'+
    '<button data-do=done class=on><kbd>B</kbd>Done · walk around</button></div>'
  document.body.append(style,root)
  const $=s=>root.querySelector(s)
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.classList.contains('open'))on.design()
    else if(b.dataset.t)on.pick(b.dataset.t)
    else if(b.dataset.do)on[b.dataset.do]()
    else if(b.dataset.floor)on.floor(b.dataset.floor)
    else if(b.dataset.wall)on.colour('wall',b.dataset.wall,true)
    else if(b.dataset.tint)on.colour('tint',b.dataset.tint,true)
    b.blur()
  }
  for(const name of ['wall','tint']){
    const input=$('input[name='+name+']')
    input.oninput=()=>on.colour(name,input.value,false)
    input.onchange=()=>on.colour(name,input.value,true)
  }
  let shown=''
  return {pad:$('.pad'),
    // Cheap to call every frame: the DOM only changes when the summary does.
    show({ready,holding,layout}){
      const key=[ready,holding,layout.wall,layout.tint,layout.floor].join()
      if(key===shown)return
      shown=key
      root.classList.toggle('ready',ready)
      for(const b of root.querySelectorAll('[data-t]'))b.classList.toggle('on',b.dataset.t===holding)
      for(const b of root.querySelectorAll('[data-floor]'))b.classList.toggle('on',b.dataset.floor===layout.floor)
      $('input[name=wall]').value=layout.wall;$('input[name=tint]').value=layout.tint
    },
    remove(){style.remove();root.remove();document.body.classList.remove('apt-on')}}
}
