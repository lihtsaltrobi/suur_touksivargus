import {catalog,floors,limitOf} from './layout.js'
import {find,kinds,picture} from './items.js'
import {windowFrame,choice,colour,entry,note,search,words,tiles,action,actions} from '../../window-ui.js'

// The page's part of furnishing (B2068): the window with the catalogue, the colours and what is set aside; the row of buttons for
// a finger and for the view from above; the point in the middle one aims with. The pad under them takes the pointer in that view.
const CSS=`
#apt{--ink:#172233;--gold:#ffca28;--line:#43506a}
#apt .pad{position:fixed;inset:0;z-index:0;touch-action:none;cursor:crosshair;display:none}
#apt .bar{position:fixed;z-index:2;left:0;right:0;top:136px;display:none;flex-wrap:wrap;justify-content:center;gap:4px;padding:0 var(--pad);pointer-events:none}
#apt button{pointer-events:auto;min-height:44px;margin:0;padding:4px 14px;border:0;border-radius:0;background:var(--ink);color:#fff;font:800 16px/1.2 'DM Phone',DM,Arial;touch-action:manipulation}
#apt button:hover{background:var(--line)}
#apt button.go{background:var(--gold);color:var(--ink)}
#apt button[aria-pressed=true]{background:#fff;color:var(--ink)}
#apt kbd{margin-right:8px;padding:0;border:0;border-radius:0;background:none;box-shadow:none;color:var(--gold);font:inherit}
#apt button:is(.go,[aria-pressed=true]) kbd{color:var(--ink)}
#apt .open{position:fixed;z-index:1;right:var(--pad);top:clamp(160px,23vh,210px);display:none}
#apt.ready .open{display:block}
#apt.pads .bar{display:none!important}
#apt .dot{position:fixed;left:50%;top:50%;width:10px;height:10px;margin:-5px;background:#fff;outline:2px solid var(--ink);transform:rotate(45deg);pointer-events:none;display:none}
.apt-on #apt .pad{display:block}
.apt-in #apt .dot{display:block}
.apt-in.touch #apt .bar,.apt-on #apt .bar{display:flex}
.touch #apt kbd{display:none}
.apt-on #apt .above,.apt-in #apt .within{display:none}
body:is(.apt-on,.apt-in) #apt .open,.apt-on #mapButton,.apt-on #prompt,.apt-on #cross{display:none!important}
/* On a phone the buttons have the place of the map and the two round ones, which come back with Valmis. */
.touch:is(.apt-in,.apt-on) :is(#mapButton,#menuButton,#chatButton,#unread){display:none!important}
.touch #apt .bar{top:70px}
@media(max-width:760px){#apt .bar{top:70px;padding:0 6px}#apt .open{top:104px}#apt button{padding:4px 10px;font-size:15px}}
`
const wallColours=[['#e9dcc6','Kreem'],['#f6f3ec','Valge'],['#c9dfe8','Helesinine'],['#d6e6cc','Heleroheline'],['#f2c4b4','Virsik'],['#3d4a5c','Öösinine']]
const floorColours=[['#b98457','Mesi'],['#7f5236','Tume puit'],['#dcc7a3','Liiv'],['#a3abb0','Hall'],['#5f6f86','Sinihall'],['#b5524a','Telliskivi']]
const withOwn=(list,now)=>list.some(c=>c[0]===now)?list:[...list,[now,'Oma värv']]
// on: what the room does (index.js). on.layout() is the furniture as it stands.
export function panel(on){
  const style=document.createElement('style'),root=document.createElement('div')
  style.textContent=CSS;root.id='apt';root.lang='et'
  const b=(act,key,text,cls='')=>'<button type=button data-do='+act+(cls?' class="'+cls+'"':'')+'>'+(key?'<kbd>'+key+'</kbd>':'')+text+'</button>'
  root.innerHTML=b('open','B','Sisusta','open')+'<div class=pad></div><div class=dot></div><div class=bar>'+b('list','F','Kataloog')+b('rotate','R','Pööra')+
    b('fine','','10 cm')+b('undo','Z','Võta tagasi')+b('remove','Del','Ära')+b('turn','Q','Keera','within')+b('swap','T','Vaade ülalt','above')+b('swap','T','Toa seest','within')+b('done','B','Valmis','go')+'</div>'
  document.body.append(style,root)
  const $=s=>root.querySelector(s),fine=$('[data-do=fine]')
  root.onclick=e=>{const q=e.target.closest('button');if(!q)return;on[q.dataset.do]();q.blur()}

  // ---- The window. The kind chosen stays till the room is left, the search begins anew.
  let kind='',typed='',grid=null
  const full=()=>on.layout().items.length+'/'+limitOf(on.room())
  const found=()=>find(kind,typed).map(t=>({name:catalog[t].name,image:picture(t),fn:()=>{d.win.shut();on.take(t)}}))
  const list=()=>{const l=found();return l.length?tiles(l):note('Sellist eset ei ole. Proovi teist sõna või liiki.')}
  const again=()=>{const n=list();grid.replaceWith(n);grid=n}
  const hue=(name,which,colours)=>{
    const now=on.layout()[which],own=colour('Oma '+name.toLowerCase(),now,(c,last)=>{on.colour(which,c,last);if(last)d.win.draw()})
    return [choice(name,withOwn(colours,now),now,c=>on.colour(which,c,true)),own]
  }
  const d=windowFrame({title:'Sisusta',id:'aptList',tabs:[['asjad','Esemed'],['toad','Seinad ja põrand'],['korval','Kõrvale pandud']],
    draw(tab){
      if(tab==='asjad'){
        grid=list()
        return [search('Otsi eset',typed,v=>{typed=v;again()}),words([['','Kõik'],...Object.entries(kinds)],kind,k=>{kind=k;again()}),grid,note('Kodus on '+full()+' eset.')]
      }
      if(tab==='toad')return [...hue('Seinte värv','wall',wallColours),choice('Põrand',Object.entries(floors),on.layout().floor,on.floor),...hue('Põranda värv','tint',floorColours)]
      const aside=on.layout().aside||[]
      if(!aside.length)return [note('Siin ei ole midagi. Kui mõni ese enam tuppa ei mahu, hoitakse seda siin, kuni sa ta uuesti paika paned.')]
      return [note('Need esemed ei mahtunud oma kohale. Võta ese kätte ja pane uuesti paika.'),
        ...aside.map((o,i)=>catalog[o.t]?entry(catalog[o.t].name,'Võta kätte',()=>{d.win.shut();on.again(i)}):entry('Tundmatu ese','Hoiul',()=>{},{off:'See ese on mängu uuemast versioonist'})),
        actions(action('Viska kõik ära',()=>{on.clear();d.win.draw()},'bad'))]
    },onShut:()=>on.shut()})
  let shown=-1
  return {pad:$('.pad'),get open(){return d.open},
    list(tab){typed='';if(tab)d.win.at=tab;d.win.open()},
    draw(){if(d.open)d.win.draw()},
    shut(){d.win.shut()},
    fine(v){fine.setAttribute('aria-pressed',String(v))},
    // Cheap to call every frame: the DOM only changes when the summary does.
    show(ready,pads){const now=(ready?1:0)+(pads?2:0);if(now!==shown){shown=now;root.classList.toggle('ready',ready);root.classList.toggle('pads',pads)}},
    remove(){d.win.shut();d.remove();style.remove();root.remove();document.body.classList.remove('apt-on','apt-in')}}
}
