import {catalog,floors,limitOf,terraceOf} from './layout.js'
import {find,kinds,picture} from './items.js'
import {classes,classOf,priceOf,eur} from './price-rules.js'
import {homeStyles,styleIds,stylePicture,roomNames} from './styles.js'
import {windowFrame,choice,colour,entry,note,heading,search,words,tiles,action,actions} from '../../window-ui.js'
import {show} from '../../screen.js'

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
#apt .tried,#apt.trial .bar>:not(.tried){display:none}
#apt.trial .tried{display:block}
.touch #apt kbd{display:none}
.apt-on #apt .above,.apt-in #apt .within{display:none}
body:is(.apt-on,.apt-in) #apt .open,.apt-on #mapButton,.apt-on #prompt,.apt-on #cross{display:none!important}
/* On a phone the buttons have the place of the map and the two round ones, which come back with Valmis. */
.touch:is(.apt-in,.apt-on) :is(#mapButton,#menuButton,#unread){display:none!important}
.touch #apt .bar{top:70px}
.touch:has(#apt.ready):not(.apt-in,.apt-on) #notes{top:calc(var(--st) + 160px)}
@media(max-width:760px){#apt .bar{top:70px;padding:0 6px}#apt .open{top:calc(var(--st) + 104px)}#apt button{padding:4px 10px;font-size:15px}}
/* A phone held sideways: over the yellow button and the round ones, under the money. */
@media(max-height:520px){.touch #apt .open{top:calc(var(--st) + 104px);min-height:44px}.touch:has(#apt.ready):not(.apt-in,.apt-on) #notes{top:calc(var(--st) + 44px)}}
@media(max-height:340px) and (min-width:480px){.touch #apt .open{right:auto;left:176px}} /* B2074: the lowest phones: E and F reach up to there */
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
    b('fine','','10 cm')+b('undo','Z','Võta tagasi')+b('remove','Del','Ära')+b('turn','Q','Keera','within')+b('swap','T','Vaade ülalt','above')+b('swap','T','Toa seest','within')+b('done','B','Valmis','go')+b('leave','','Loobu','tried')+b('others','','Teised stiilid','tried')+'</div>'
  document.body.append(style);show(root,'window')
  const $=s=>root.querySelector(s),fine=$('[data-do=fine]')
  root.onclick=e=>{const q=e.target.closest('button');if(!q)return;on[q.dataset.do]();q.blur()}

  // ---- The window. The kind chosen stays till the room is left, the search begins anew.
  let kind='',cls='',typed='',grid=null,chosen=null
  // B2075: what it costs, or that one is waiting in the store room.
  const said=t=>{
    if(!priceOf(t))return 'Tasuta'
    const n=on.pieces?.spare(t,on.layout())||0,short=on.pieces?.short(t)
    return n>0?'Laos '+n:(catalog[t].out&&!terraceOf(on.room())?'Ainult terrassile · ':'')+eur(priceOf(t))+(short?' · puudu '+eur(short):'')
  }
  const full=()=>on.layout().items.length+'/'+limitOf(on.room())
  const found=()=>find(kind,typed,t=>!cls||classOf(t)===cls).map(t=>({name:catalog[t].name,image:picture(t),note:said(t),fn:()=>{d.win.shut();on.take(t)}}))
  const list=()=>{const l=found();return l.length?tiles(l):note('Sellist eset ei ole. Proovi teist sõna või liiki.')}
  const again=()=>{const n=list();grid.replaceWith(n);grid=n}
  const hue=(name,which,colours)=>{
    const now=on.layout()[which],own=colour('Oma '+name.toLowerCase(),now,(c,last)=>{on.colour(which,c,last);if(last)d.win.draw()})
    return [choice(name,withOwn(colours,now),now,c=>on.colour(which,c,true)),own]
  }
  // B2076: a room or all of the home in one choice. First how it would look, then the price and what becomes of the old furniture.
  let zone=null
  const things=(n,one='ese',many='eset')=>n+' '+(n===1?one:many)
  function styles(){
    const t=on.trial(),rooms=on.zones()
    if(t&&!again2){
      const s=homeStyles[t.style],short=on.short(t.cost),all=t.zone===null
      return [heading(s.name+' · '+(all?'kogu kodu':roomNames[rooms[t.zone].kind])),
        note(things(t.count)+(all?'':' kodus kokku')+', neist '+things(t.more,'uus','uut')+'. '+(t.cost?'Hind '+eur(t.cost)+'. '+on.pieces.wallet()+'.':'Midagi ei ole vaja osta.')+(short?' Raha ei jätku, puudu '+eur(short)+'.':'')),
        t.gone>0&&note('Praegused '+things(t.gone)+' lähevad ära: '+(t.stored?things(t.stored,'ostetud ese','ostetud eset')+' lattu, ':'')+'tasuta asjad kataloogi. „Võta tagasi“ toob kõik tagasi ja kümne minuti jooksul ka kogu raha.'),
        !all&&note('Seinte ja põranda värv jääb, sest see on kõigil tubadel ühine.'),
        actions(action(t.cost?'Osta ja sisusta · '+eur(t.cost):'Sisusta nii',()=>on.keep(),'go'),action('Vaata veel ringi',()=>d.win.shut()),action('Teised stiilid',()=>{again2=true;d.win.draw()}),action('Loobu',()=>{on.leave();d.win.shut()},'bad'))].filter(Boolean)
    }
    if(zone!==null&&!rooms[zone])zone=null
    return [rooms.length>1&&choice('Mida sisustada',[['','Kogu kodu'],...rooms.map((z,i)=>[String(i),roomNames[z.kind]||'Tuba'])],zone===null?'':String(zone),v=>{zone=v===''?null:+v;d.win.draw()}),
      note((on.pieces?.wallet()||'')+'. Vali stiil ja vaata enne, kuidas see siin välja näeb.'),
      tiles(styleIds.map(id=>{const q=on.quote(id,zone),short=on.short(q.cost);return {name:homeStyles[id].name,image:stylePicture(id),note:(q.cost?eur(q.cost):'Tasuta')+(short?' · puudu '+eur(short):''),fn:()=>{again2=false;on.tryOn(id,zone);d.win.shut()}}}),{wide:true}),
      note('Iga eset saab pärast eraldi liigutada, müüa või vahetada.')].filter(Boolean)
  }
  let again2=false
  const d=windowFrame({title:'Sisusta',id:'aptList',tabs:[['asjad','Esemed'],['stiilid','Stiilid'],['toad','Seinad ja põrand'],['korval','Laos']].filter(t=>!on.fixed||t[0]==='asjad'||t[0]==='korval'), // B2074: fixed: walls and floors of the architect's own
    draw(tab){
      if(tab==='asjad'){
        grid=list()
        return [search('Otsi eset',typed,v=>{typed=v;again()}),words([['','Kõik'],...Object.entries(kinds)],kind,k=>{kind=k;again()}),words([['','Iga hind'],...Object.entries(classes)],cls,k=>{cls=k;again()}),
          note((on.pieces?.wallet()||'')+'. Maksad siis, kui paned eseme paika.'),grid,note('Kodus on '+full()+' eset.')]
      }
      if(tab==='toad')return [...hue('Seinte värv','wall',wallColours),choice('Põrand',Object.entries(floors),on.layout().floor,on.floor),...hue('Põranda värv','tint',floorColours)]
      if(tab==='stiilid')return styles()
      return store()
    },onShut:()=>on.shut()})
  // The store room: the bought pieces that stand nowhere, and what of this home had to be set aside.
  function store(){
    const free=on.pieces?.free()||[],aside=on.layout().aside||[]
    if(chosen){
      const mine=free.filter(q=>q.item===chosen&&catalog[q.item])
      if(mine.length){
        const q=mine.reduce((a,b)=>on.pieces.worth(b)>on.pieces.worth(a)?b:a),worth=on.pieces.worth(q)
        return [heading(catalog[q.item].name),note('Maksid '+eur(q.paid)+'. Kümne minuti jooksul pärast ostu saad kogu raha tagasi, hiljem poole.'),
          actions(action('Võta kätte',()=>{d.win.shut();on.take(q.item)},'go'),action('Müü · saad '+eur(worth),()=>on.sell(q,worth),'bad'),action('Tagasi',()=>{chosen=null;d.win.draw()}))]
      }
      chosen=null
    }
    if(!free.length&&!aside.length)return [note('Laos ei ole midagi. Siia lähevad ostetud esemed, mille ära võtad: need on sinu omad ja sobivad ka sinu teistesse kodudesse. Samuti hoitakse siin seda, mis enam tuppa ei mahu.')]
    const kindsOf=[...new Set(free.map(q=>q.item))].filter(t=>catalog[t])
    return [...kindsOf.length?[heading('Sinu esemed'),tiles(kindsOf.map(t=>({name:catalog[t].name,image:picture(t),note:free.filter(q=>q.item===t).length+' tk',fn:()=>{chosen=t;d.win.draw()}})))]:[],...aside.length?[heading('Kõrvale pandud'),note('Need esemed ei mahtunud oma kohale. Võta ese kätte ja pane uuesti paika.'),
        ...aside.map((o,i)=>catalog[o.t]?entry(catalog[o.t].name,'Võta kätte',()=>{d.win.shut();on.again(i)}):entry('Tundmatu ese','Hoiul',()=>{},{off:'See ese on mängu uuemast versioonist'})),
        actions(action('Võta kõik siit ära',()=>{on.clear();d.win.draw()},'bad')),note('Ostetud esemed jäävad sulle lattu alles.')]:[]]
  }
  let shown=-1
  return {pad:$('.pad'),get open(){return d.open},
    // The store room has changed.
    stored(){if(d.open&&d.win.at==='korval')d.win.draw()},
    // B2076: how a style looks: the buttons for it, in place of the others.
    trial(cost){again2=false;root.classList.toggle('trial',cost!==null)},
    list(tab,other){typed='';again2=!!other;chosen=null;if(tab)d.win.at=tab;d.win.open()},
    draw(){if(d.open)d.win.draw()},
    shut(){d.win.shut()},
    fine(v){fine.setAttribute('aria-pressed',String(v))},
    // Cheap to call every frame: the DOM only changes when the summary does.
    // away: a game at home has the screen (B2184).
    show(ready,pads,away=false){const now=(ready?1:0)+(pads?2:0)+(away?4:0);if(now!==shown){shown=now;root.hidden=away;root.classList.toggle('ready',ready);root.classList.toggle('pads',pads)}},
    remove(){d.win.shut();d.remove();style.remove();root.remove();document.body.classList.remove('apt-on','apt-in')}}
}
