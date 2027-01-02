// B2065: Uksematt, the portal of homes for sale: the computer on the broker's desk (a window of its own) and an app of the
// phone, the same pages in both. Rules and words are in portal-rules.js, the purchase and the doors in estate.js. A home's
// pictures (/homes/<id>/…, taken by dev/home-photos.mjs) are asked for when its listing is opened; the list has a small one
// of each home, asked for as its card comes into view, over the home's plan, which stays when there is no picture.
import {el,button,iconButton,press,icon,label,select,facts as factList,chip,empty,redraw,keyed,mount} from './phone-ui.js'
import {listings,byId,cities,agency} from './plugins/maakler/rules.js'
import * as R from './portal-rules.js'
import {waits} from './showing-rules.js'
import {rentPage} from './rent-page.js'
import {costText,costName,dayCost,euro} from './costs-rules.js' // B2254
import {styleShots,stylePhoto} from './plugins/home/styles.js'

const eur=n=>'€'+n.toLocaleString('et-EE'),KEY='uksematt'
const store={get(){try{return localStorage.getItem(KEY)}catch{return null}},set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}}
const SVG='http://www.w3.org/2000/svg'
const shape=(tag,o)=>{const e=document.createElementNS(SVG,tag);for(const k in o)e.setAttribute(k,o[k]);return e}
// f: which floor of a luxury home (B2074).
function planDrawing(l,names,items,f=0){
  const q=R.drawing(l,items,f),x=-q.w/2,z=-q.d/2,s=shape('svg',{viewBox:[x-.35,z-.35,q.w+.7,q.d+.7].join(' '),class:'um-plan',role:'img','aria-label':'Plaan: '+q.rooms.map(r=>r.name).join(', ')})
  s.append(shape('rect',{x,y:z,width:q.w,height:q.d,fill:'#efe3cc'}))
  for(const r of q.rooms)s.append(shape('rect',{x:r.x,y:r.z,width:r.w,height:r.d,fill:r.fill}))
  for(const f of q.furniture)s.append(shape('rect',{x:f.x+.04,y:f.z+.04,width:f.w-.08,height:f.d-.08,rx:.08,fill:f.flat?'#b5341f33':'#fffdf8',stroke:'#17223388','stroke-width':.04}))
  for(const w of q.walls)s.append(shape('rect',{x:w.x,y:w.z,width:w.w,height:w.d,fill:w.glass?'#5b9fc4':'#172233'}))
  if(q.house){if(q.door)s.append(shape('rect',{x:q.door.x-.9,y:q.door.z-.2,width:1.8,height:.5,fill:'#b5341f'}))}
  else s.append(shape('rect',{x,y:z,width:q.w,height:q.d,fill:'none',stroke:'#172233','stroke-width':.24}),shape('rect',{x:-.5,y:z+q.d-.14,width:1,height:.28,fill:'#b5341f'}))
  if(names)for(const r of q.rooms){
    const size=Math.min(q.house?1.15:.62,r.w/(r.name.length*.6)),t=shape('text',{x:r.x+r.w/2,y:r.z+r.d/2,'font-size':size,'text-anchor':'middle','dominant-baseline':'middle',fill:'#172233',stroke:'#fffdf8','stroke-width':size*.22,'paint-order':'stroke','font-weight':700})
    t.textContent=r.name;s.append(t)
  }
  return s
}
// The streets and houses round a home from the map tiles the game itself is built of; the home's own house in the door's red.
const maps=new Map()
function mapDrawing(l){
  if(maps.has(l.id))return maps.get(l.id).cloneNode(true)
  const R0=130,s=shape('svg',{viewBox:[-R0,-R0*.62,R0*2,R0*1.24].join(' '),class:'um-map',role:'img','aria-label':'Kaart: '+R.place(l)}),i=Math.round(l.x/300),j=Math.round(l.z/300)
  const di=l.x>i*300?1:-1,dj=l.z>j*300?1:-1
  Promise.all([[i,j],[i+di,j],[i,j+dj],[i+di,j+dj]].map(([a,b])=>fetch('/tile/'+a+'/'+b).then(r=>r.ok?r.json():{}).catch(()=>({})))).then(tiles=>{
    const at=line=>line.map(([x,z])=>(x-l.x).toFixed(1)+' '+(z-l.z).toFixed(1)).join('L'),near=line=>line?.some(([x,z])=>Math.abs(x-l.x)<R0*1.6&&Math.abs(z-l.z)<R0*1.2)
    const inside=line=>{let on=false;for(let a=0,b=line.length-1;a<line.length;b=a++){const [x,z]=line[a],[u,v]=line[b];if(z>l.z!==v>l.z&&l.x<(u-x)*(l.z-z)/(v-z)+x)on=!on}return on}
    const ways=tiles.flatMap(t=>t.ways||[]).filter(w=>near(w.line)),houses=tiles.flatMap(t=>t.blocks||[]).filter(b=>near(b.line))
    for(const wide of [true,false])for(const w of ways)s.append(shape('path',{d:'M'+at(w.line),fill:'none',stroke:wide?'#cfc6b4':'#fffdf8','stroke-width':Math.max(2,w.width||4)+(wide?2:0),'stroke-linejoin':'round','stroke-linecap':'round'}))
    for(const b of houses)s.append(shape('path',{d:'M'+at(b.line)+'Z',fill:inside(b.line)?'#b5341f':'#d9ccb4'}))
    const said=new Set()
    for(const w of ways){
      if(!w.name||said.has(w.name)||said.size>5)continue
      const k=w.line.findIndex(([x,z],n)=>{const o=w.line[n+1];return o&&Math.hypot(o[0]-x,o[1]-z)>w.name.length*4.4&&Math.abs((x+o[0])/2-l.x)<R0*.75&&Math.abs((z+o[1])/2-l.z)<R0*.45})
      if(k<0)continue
      said.add(w.name)
      const [a,b]=[w.line[k],w.line[k+1]],x=(a[0]+b[0])/2-l.x,z=(a[1]+b[1])/2-l.z;let turn=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(turn>90)turn-=180;if(turn<-90)turn+=180
      const t=shape('text',{x:0,y:0,transform:`translate(${x.toFixed(1)} ${z.toFixed(1)}) rotate(${turn.toFixed(1)})`,'font-size':8.5,'text-anchor':'middle','dominant-baseline':'middle',fill:'#172233',stroke:'#fffdf8','stroke-width':2.4,'paint-order':'stroke'});t.textContent=w.name;s.append(t)
    }
    s.append(shape('path',{d:'M0 0C-3 -7 -9 -11 -9 -18A9 9 0 0 1 9 -18C9 -11 3 -7 0 0Z',fill:'#172233',stroke:'#fffdf8','stroke-width':1.5}))
    maps.set(l.id,s.cloneNode(true))
  })
  return s
}

// The list's pictures, kept while the page lives, so that a card drawn again shows its picture at once.
const thumbs=new Map()
let watcher=null
function thumb(l){
  let img=thumbs.get(l.id)
  if(img)return img
  img=el('img','um-thumb');img.alt='';img.decoding='async';img.dataset.src=R.thumb(l);thumbs.set(l.id,img)
  img.onload=()=>img.classList.add('on');img.onerror=()=>{thumbs.delete(l.id);img.remove()}
  watcher||=new window.IntersectionObserver(all=>{for(const e of all)if(e.isIntersecting){watcher.unobserve(e.target);e.target.src=e.target.dataset.src}},{rootMargin:'160px'})
  watcher.observe(img);return img
}

// api (estate.js): owned() ids, mine() homes, buying(), wallet() text, enough(price), canBuy(id), booking(), when(), agree(id, wait), callOff() (B2071), priceOf(id), dealOf(id): the price agreed with the broker (B2072), buy(id), show(l), office().
export function portal(api){
  const kept=R.readKept(store.get(),id=>Object.hasOwn(byId,id)),find={city:'',price:0,size:0,rooms:0,garage:false,sort:'odav'}
  let tab='kodud',open=null,own=null, // own (B2089): the page of a home one has, under "Minu"
    shot=0,sure=false,times=false,like='',dialog,app,back0=0
  const box=()=>dialog?.open?dialog.firstChild:app
  const keep=()=>store.set(kept),garages=listings.some(l=>l.garage)
  function heart(l){
    const on=kept.fav.includes(l.id),b=keyed(iconButton('heart',on?'Võta lemmikutest ära':'Lisa lemmikutesse',()=>{kept.fav=R.flip(kept.fav,l.id);keep();draw()}),'fav-'+l.id)
    b.classList.add('um-heart');b.setAttribute('aria-pressed',on);return b
  }
  function look(id){back0=box()?.scrollTop||0;open=id;shot=0;sure=times=false;like='';draw();const b=box();if(b)b.scrollTop=0}
  function card(l){
    const go=keyed(press('um-go',()=>look(l.id),el('span','um-pic',planDrawing(l),thumb(l)),el('span','um-say',el('b','um-price',eur(l.price)),el('b','',l.title),el('span','',l.city+' · '+l.area),el('small','',R.line(l)))),'home-'+l.id)
    const c=el('div','um-card',go,heart(l),api.owned().includes(l.id)&&chip('Sinu kodu'));c.dataset.home=l.id;return c
  }
  function choice(name,options,key){
    const s=keyed(select(options.map(([v,t])=>[String(v),t]),name),'find-'+key);s.name=key;s.value=String(find[key])
    s.onchange=()=>{find[key]=typeof find[key]==='number'?+s.value:s.value;draw()};return s
  }
  function listPage(){
    const fav=tab==='lemmikud',homes=fav?R.search(kept.fav.map(id=>byId[id])):R.search(listings,find),filters=el('div','um-find',
      choice('Linn',[['','Kõik linnad'],...cities.map(c=>[c,c])],'city'),choice('Hind',R.prices,'price'),choice('Suurus',R.sizes,'size'),choice('Tubade arv',R.roomCounts,'rooms'),choice('Järjestus',R.sorts,'sort'))
    if(garages){const g=keyed(button('Garaažiga',()=>{find.garage=!find.garage;draw()}),'find-garage');g.setAttribute('aria-pressed',find.garage);filters.append(g)}
    const none=fav?empty('heart','Lemmikuid veel pole','Vajuta kuulutusel südant, siis jääb kodu siia.'):empty('search','Selliseid kodusid praegu pole','Proovi teist linna või suuremat hinda.')
    const clear=button(fav?'Vaata kõiki kodusid':'Näita kõiki',()=>{Object.assign(find,{city:'',price:0,size:0,rooms:0,garage:false});tab='kodud';draw()},'go')
    return [!fav&&filters,el('p','um-count',homes.length===1?'1 kodu':homes.length+' kodu'),homes.length?el('div','um-cards',...homes.map(card)):el('div','um-none',none,clear)]
  }
  // B2089: letting out, repairing and selling (rent-page.js), when the server has it.
  const rent=rentPage({draw:()=>draw(),show:l=>api.show(l),on:()=>tab==='minu'&&!!box()&&(!!dialog?.open||!app.hidden)})
  function minePage(){
    const homes=api.mine(),page=own&&rent.page(own);if(page)return [page]
    if(!homes.length)return [el('div','um-none',empty('house','Sul pole veel oma kodu','Korter 62 on Toompuiestee 35 fuajees, teised kodud siin.'),button('Vaata kodusid',()=>{tab='kodud';draw()},'go'))]
    return [...rent.has()?rent.summary():[],el('div','um-mine',...homes.map(h=>{
      const q=rent.of(h.id);if(q)return rent.line(q,()=>{own=h.id;draw();const b=box();if(b)b.scrollTop=0})
      const r=el('div','um-own',el('span','',el('b','',h.title),el('small','',h.street+', '+h.city+' · '+h.m2+' m²')),keyed(button('Juhata koju',()=>api.show(h),'','route'),'way-'+h.id));r.dataset.mine=h.id;return r
    })),rent.has()&&rent.limits()]
  }
  function comparePage(){
    const homes=kept.cmp.map(id=>byId[id])
    if(!homes.length)return [el('div','um-none',empty('city','Võrdluses pole ühtegi kodu','Ava kuulutus ja vajuta „Võrdle“. Kõrvuti mahub kolm.'),button('Vaata kodusid',()=>{tab='kodud';draw()},'go'))]
    const head=el('tr','',el('th',''),...homes.map(l=>{
      const b=keyed(press('um-link',()=>look(l.id),planDrawing(l),el('b','',l.title)),'cmp-'+l.id);return el('th','',b)
    })),rows=R.compare(homes).map(r=>el('tr','',el('th','',r.name),...r.cells.map(c=>el('td',c.best?'best':'',c.text,c.best&&icon('check')))))
    const away=el('tr','',el('th',''),...homes.map(l=>el('td','',keyed(button('Eemalda',()=>{kept.cmp=R.flip(kept.cmp,l.id);keep();draw()},'sm'),'off-'+l.id))))
    return [el('table','um-compare',el('thead','',head),el('tbody','',...rows,away))]
  }
  function gallery(l){
    const kinds=R.shotsOf(l),img=el('img','um-photo'),name=el('span','um-shot'),frame=el('div','um-frame',img,name)
    const step=d=>{shot=(shot+d+kinds.length)%kinds.length;turn()}
    const small=kinds.map((k,i)=>{const p=el('img'),b=keyed(press('',()=>{shot=i;turn()},p),'shot-'+i);p.src=R.photo(l,k);p.alt='';p.loading='lazy';b.setAttribute('aria-label',R.roomNames[k]);return b})
    function turn(){
      const k=kinds[shot];img.src=R.photo(l,k);img.alt=R.roomNames[k]+' · '+l.title;name.textContent=(shot+1)+'/'+kinds.length+' · '+R.roomNames[k]
      small.forEach((b,i)=>b.setAttribute('aria-pressed',i===shot))
    }
    // A home whose pictures have not been taken yet shows its plan.
    img.onerror=()=>{frame.replaceChildren(planDrawing(l,true));strip.remove()}
    const prev=keyed(iconButton('back','Eelmine pilt',()=>step(-1)),'prev'),next=keyed(iconButton('next','Järgmine pilt',()=>step(1)),'next'),strip=el('div','um-strip',...small)
    prev.classList.add('um-prev');next.classList.add('um-next');frame.append(prev,next)
    let x0=null;frame.onpointerdown=e=>{x0=e.clientX};frame.onpointerup=e=>{if(x0!==null&&Math.abs(e.clientX-x0)>40)step(e.clientX<x0?1:-1);x0=null}
    turn();return el('div','um-gallery',frame,strip)
  }
  // B2071: seeing it first. One agreement at a time; a new one takes the place of the old.
  function visitPart(l,cls){
    if(api.touring?.()===l.id)return []
    const b=api.booking()
    if(b?.id===l.id)return [el('p','um-note',api.when()),keyed(button('Juhata kohale',()=>api.show(l),cls,'route'),'visit-way'),keyed(button('Tühista vaatamine',api.callOff),'visit-off')]
    if(!times)return [keyed(button('Lepi vaatamine',()=>{times=true;draw()},cls),'visit')]
    return [el('p','um-note','Millal maakler ukse juures ootab?'+(b?' Senine vaatamine jääb ära.':'')),el('div','um-times',...waits.map(q=>keyed(button(q.text,()=>{times=false;api.agree(l.id,q.id);draw()}),'visit-'+q.id)))]
  }
  // B2076: empty, with the plain furniture, or in a style: pictures of the style in a home of this class, and the plan of this one.
  const sum=l=>api.priceOf(l.id)+R.lookOf(l,like).price
  function lookPart(l){
    if(api.owned().includes(l.id))return null
    const q=R.lookOf(l,like),row=el('div','um-looks',...R.looksOf(l).map(([id,text])=>{
      const extra=R.lookOf(l,id).price,b=keyed(press('um-look',()=>{like=id;sure=false;draw()},el('b','',text),el('small','',extra?'+ '+eur(extra):'hinna sees')),'look-'+(id||'lihtne'));b.setAttribute('aria-pressed',like===id);return b
    }))
    const shots=q.style?el('div','um-shots',...styleShots[l.cls].filter(k=>k==='tuba'||k==='nurk'||R.drawing(l).rooms.some(r=>r.kind===k)).map(k=>{
      const i=el('img');i.src=stylePhoto(like,l.cls,k);i.alt=R.roomNames[k]+' · '+q.name;i.loading='lazy';i.decoding='async';i.onerror=()=>i.remove();return i})):null
    return el('div','um-draw um-styled',el('b','','Vali sisustus'),row,el('p','um-note',q.words),shots,q.style&&el('p','um-note','Pildid on samasugusest kodust, täpne paigutus on plaanil.'))
  }
  function deal(l){
    if(api.owned().includes(l.id))return [chip('Sinu kodu','good'),button('Juhata koju',()=>api.show(l),'go','route')]
    if(!api.canBuy(l.id))return [...visitPart(l,'go'),el('p','um-note','Osta saab vaatamisel või Maakler Mõnuse kontoris, '+agency.street+'.'),keyed(button('Juhata kontorisse',api.office,'','route'),'office')]
    if(api.buying()===l.id)return [el('p','um-note','Vormistan ostu…')]
    if(!sure)return [keyed(button('Osta · '+eur(sum(l)),()=>{sure=true;draw()},'go'),'buy'),el('p','um-note',api.wallet()),...visitPart(l,'')]
    const yes=keyed(button('Kinnita ost '+eur(sum(l)),()=>{sure=false;api.buy(l.id,like,sum(l));draw()},'go'),'buy');yes.disabled=!api.enough(sum(l));const q=R.lookOf(l,like)
    return [el('p','um-note',q.price?'Kodu '+eur(api.priceOf(l.id))+' + sisustus „'+q.name+'“ '+eur(q.price):q.name),yes,button('Loobu',()=>{sure=false;draw()}),el('p','um-note',api.wallet()+(yes.disabled?' · sellest ei jätku':''))]
  }
  function homePage(l){
    const t=R.traits(l,listings),list=(name,items,i)=>el('div','um-traits',el('b','',name),...items.map(s=>el('p','',icon(i),el('span','',s)))),on=kept.cmp.includes(l.id)
    const cmp=keyed(button(on?'Võrdluses':'Võrdle',()=>{kept.cmp=R.flip(kept.cmp,l.id,R.compareMost);keep();draw()},'',on?'check':'plus'),'cmp');cmp.setAttribute('aria-pressed',on)
    if(!on&&kept.cmp.length>=R.compareMost){cmp.disabled=true;label(cmp,'Võrdlus on täis')}
    const page=el('article','um-home',gallery(l),
      el('div','um-deal',el('b','um-price',eur(api.priceOf(l.id))),api.dealOf(l.id)&&el('p','um-note','Kokkulepitud hind, kehtib tunni · kuulutuses '+eur(l.price)),el('b','um-title',l.title),el('p','',R.place(l)),el('p','um-line',R.line(l)),el('p','um-note',costText('home',l.price)),el('div','um-buy',...deal(l)),el('div','um-more',heart(l),cmp,keyed(button('Kaardil',()=>api.show(l),'','towns'),'map'))),
      lookPart(l),el('div','um-text',el('p','um-lead',l.note),list('Mis on hästi',t.good,'check'),list('Mida tasub teada',t.bad,'bulb')),
      el('div','um-draw',el('b','','Plaan'+(like?' · '+R.lookOf(l,like).name:'')),...R.floorsOf(l).flatMap((name,f)=>[name&&el('small','',name),planDrawing(l,true,R.lookOf(l,like).items,f)])),factList(...R.facts(l),[costName('home'),euro(dayCost('home',l.price))+' mängupäevas'],api.cond?.(l)&&['Seisukord',api.cond(l)]),el('div','um-draw',el('b','','Asukoht'),mapDrawing(l)))
    page.dataset.home=l.id;return [page]
  }
  const back=()=>{
    if(tab==='minu'&&!open&&own){if(rent.calm()){draw();return true}const id=own;own=null;draw();box()?.querySelector('[data-key="mine-'+id+'"]')?.focus({preventScroll:true});return true}
    if(sure||times){sure=times=false;draw();return true}
    if(!open)return false
    const id=open;open=null;draw();const b=box();if(b){b.scrollTop=back0;b.querySelector('[data-key="home-'+id+'"]')?.focus({preventScroll:true})}
    return true
  }
  function draw(){
    const b=box();if(!b||!dialog?.open&&app.hidden)return
    const tabs=[['kodud','Kodud'],['lemmikud','Lemmikud'+(kept.fav.length?' '+kept.fav.length:'')],['vordlus','Võrdlus'+(kept.cmp.length?' '+kept.cmp.length:'')],['minu','Minu']]
    const nav=el('nav','um-tabs',...tabs.map(([id,text])=>{const t=keyed(button(text,()=>{tab=id;open=own=null;sure=false;rent.calm();draw();b.scrollTop=0},'plain'),'tab-'+id);t.setAttribute('aria-pressed',!open&&tab===id);return t}))
    const step=(open||tab==='minu'&&own)&&keyed(button('Tagasi',back,'','back'),'back'),l=open&&byId[open]
    redraw(b,dialog?.open&&el('div','um-head',el('span','um-logo',R.name),el('small','',agency.name+' · '+R.motto),step),nav,...(l?homePage(l):tab==='minu'?minePage():tab==='vordlus'?comparePage():listPage()))
  }
  // The computer on the desk: a window with the page in it. Esc steps back, then shuts it; the arrows go from one thing to the next.
  function desk(){
    if(!dialog){
      dialog=el('dialog','um-desk',el('div','um'));dialog.id='portal';dialog.lang='et';dialog.setAttribute('aria-label',R.name)
      const x=iconButton('close','Sulge',()=>dialog.close());x.classList.add('close');dialog.append(x)
      dialog.addEventListener('cancel',e=>{e.preventDefault();if(!back())dialog.close()})
      dialog.addEventListener('keydown',e=>{
        if(e.code==='Escape'){e.preventDefault();if(!back())dialog.close();return}
        const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code],a=document.activeElement
        if(!d||a?.matches('select'))return
        const mid=q=>{const r=q.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},from=a&&dialog.contains(a)&&a!==dialog?mid(a):[0,0]
        let best=null,far=Infinity
        for(const q of dialog.querySelectorAll('button:not(:disabled),select')){
          if(q===a)continue
          const m=mid(q),u=m[0]-from[0],v=m[1]-from[1],on=u*d[0]+v*d[1],off=Math.abs(u*d[1])+Math.abs(v*d[0])
          if(on>4&&on+off*2.5<far){far=on+off*2.5;best=q}
        }
        if(best){e.preventDefault();best.focus();best.scrollIntoView({block:'nearest'})}
      })
      document.body.append(dialog)
    }
    open=own=null;sure=false;tab='kodud'
    if(!dialog.open)dialog.showModal()
    draw();dialog.querySelector('[data-key=tab-kodud]')?.focus()
  }
  let looked=false // B2442: on the phone for those with a home, an appointment or a listing looked at
  function phone(phoneApp){
    ;({box:app}=mount('uksematt',R.name));app.classList.add('um')
    phoneApp.addApp('uksematt',{title:R.name,el:app,when:()=>looked||api.mine().length>0||!!api.booking(),show:on=>{if(on){looked=true;api.load();draw()}},back})
  }
  // B2089: straight to one's own homes; the clock and the server's news on that page.
  let drawn=''
  const mine=id=>{tab='minu';open=null;own=id||null;draw();const b=box();if(b)b.scrollTop=0}
  function beat(force){if(tab!=='minu'||open||!box()||!dialog?.open&&app.hidden)return;const k=rent.key(own);if(!force&&k===drawn)return;if(document.activeElement?.matches?.('input')&&box().contains(document.activeElement)&&!force)return;drawn=k;draw()}
  return {desk,phone,draw,look,mine,beat,get own(){return own},close:()=>dialog?.close(),get open(){return !!dialog?.open},get home(){return open}}
}
