// B2412: "Mina" in the phone (key I): oneself in the middle, six numbers round one and a picture for every theme; a touch on a picture
// shows its numbers. What is counted is kept in stats.js, which figure stands where in mina-rules.js.
import * as R from './mina-rules.js'
import {ways,far} from './travel-rules.js'
import {dateOf,validTime} from './playtime-rules.js'
import {rank,fame} from './stats-rules.js'
import {book,load,onBook} from './stats.js'
import {sides} from './fame-rules.js'
import {titles,worn} from './fame-titles.js'
import {corner} from './fame-app.js'
import './scores.js' // its listener stands before the one here
import {validView,title as streetTitle} from './enn-rules.js'
import {purse} from './purse.js'
import {mirror} from './hair.js'
import {view as natureView} from './nature-book.js'
import {books,total} from './nature-rules.js'
import {state as explorer,ask as askExplorer} from './explorer.js'
import {found as plates} from './plate-hunt.js'
import {state as sights,onSight} from './sights.js'
import {el,mount,press,icon,card,heading,list,row,button,note,empty,redraw,keyed,bar} from './phone-ui.js'
import {toggle} from './window-ui.js'
import {G,onKey,onSetup,onUi,testApi,p,w,net,ui,cover,phoneApp} from './game.js'

let box=null,page=null,time=null,boards=null,canvas=null,wanted=false,from=null
const open=()=>phoneApp.open&&phoneApp.app==='mina'
const NS='http://www.w3.org/2000/svg',svg=(tag,o,...kids)=>{const e=document.createElementNS(NS,tag);for(const k in o)e.setAttribute(k,o[k]);e.append(...kids);return e}
const sum=o=>ways.reduce((n,[k])=>n+(o[k]||0),0)
const bank=()=>purse.account?.()||{}
const app=name=>()=>phoneApp.use(name)

// ---- The collections: [the app that is its page, its name, icon, how many, of how many].
function collections(){
  const l=Object.entries(books).map(([k,b])=>{const v=natureView(k);return [k,b.title,k,v?b.rules.names.filter(n=>v.seen[n]).length:0,total(k)]}),e=explorer(),t=plates(),s=sights()
  return [['explorer','Avastaja','explorer',e?.n||0,e?.total||1],['sight','Pildikogu','sight',s.n,s.of],['plates','Numbrijaht','plates',t.n,t.of],...l]
}
const ring=(part,name,big)=>{const c=2*Math.PI*16,s=svg('svg',{viewBox:'0 0 40 40',class:'mi-ring'+(big?' big':''),'aria-hidden':'true'});s.append(svg('circle',{cx:20,cy:20,r:16,class:'under'}),svg('circle',{cx:20,cy:20,r:16,class:'on','stroke-dasharray':(part>0?Math.max(.02,Math.min(1,part))*c:0)+' '+c,transform:'rotate(-90 20 20)'}));return el('span','mi-ringbox',s,icon(name))}

// ---- The pictures, small on the first page and big on their own.
function road(big){
  const l=R.shares(book().far);if(!l.length)return el('div','mi-road none')
  return el('div','mi-road'+(big?' big':''),...l.map(([k,s])=>{const e=el('span','',s>.11&&icon(R.strip[k][0]));e.style.flexGrow=s;e.style.background=R.strip[k][1];return e}))
}
function star(){
  const s=net.maine?.s||{},at=f=>sides.map(([k],i)=>corner(i,f(k)).map(n=>n.toFixed(1)).join()).join(' '),g=svg('svg',{viewBox:'50 28 200 190',class:'ph-shape mi-star','aria-hidden':'true'})
  g.append(svg('polygon',{points:at(()=>100),class:'edge'}),svg('polygon',{points:at(()=>0),class:'zero'}),svg('polygon',{points:at(k=>s[k]||0),class:'me'}));return g
}
function week(big){
  const l=R.weekOf(bank().week,net.now()),most=Math.max(1,...l.map(d=>d.n))
  return el('div','mi-week'+(big?' big':''),...l.map(d=>{const i=el('i','',big&&d.n>0&&el('b','',R.short(d.n)));i.style.height=Math.max(3,d.n/most*100)+'%';if(!d.n)i.className='none';return el('span','',i,big&&el('small','',d.name))}))
}
const rings=()=>el('div','mi-rings',...collections().slice(0,4).map(([,,i,n,of])=>ring(n/of,i)))
// Nothing yet: the theme's own icon, pale, so that no picture stands empty.
const yet=i=>el('div','mi-yet',icon(i))
const deeds=()=>!R.deedsShown.some(([k])=>book().all[k])?yet('check'):el('div','mi-deeds',...R.deedsShown.filter(([k])=>book().all[k]).sort((a,b)=>book().all[b[0]]-book().all[a[0]]).slice(0,2).map(([k,,i])=>el('span','',icon(i),el('b','',R.short(book().all[k])))))
const places=()=>el('div','mi-medals',...R.medals(boards).map((n,i)=>el('span','p'+(i+1),n)))
const pictures={tee:()=>R.shares(book().far).length?road():yet('route'),maine:star,raha:()=>R.weekOf(bank().week,net.now()).some(d=>d.n)?week():yet('coin'),kogud:rings,teod:deeds,kohad:places}

// ---- The first page.
function number(id,iconName,text,name,fn){const b=keyed(press('mi-num',fn,icon(iconName),el('b','',text),el('small','',R.under[id])),'n-'+id);b.title=name;b.setAttribute('aria-label',name+': '+text);return b}
function called(){const m=net.maine;return m?.s?titles[worn(m.s,m.title??-1)].name:rank(book().score)[1]}
function first(){
  const b=book(),e=collections(),firsts=R.medals(boards)[0]
  canvas||=Object.assign(el('canvas','mi-me'),{width:300,height:420});canvas.setAttribute('aria-label','Sina')
  return [el('div','mi-top',
    el('div','mi-side',number('aeg','clock',time?R.hours(time.all):'…','Mängitud aeg',()=>go('aeg')),number('raha','coin','€'+R.short(purse.cash+(bank().balance||0)),'Raha kokku',()=>go('raha')),number('tee','route',far(sum(b.far)),'Läbitud maa',()=>go('tee'))),
    el('div','mi-mid',canvas),
    el('div','mi-side',number('teod','work',R.short(b.all.jobs),'Tehtud tööd',()=>go('teod')),number('kohad','scores',firsts+'×','Esikohti edetabelites',app('scores')),number('kogud','explorer',R.short(e.reduce((n,c)=>n+c[3],0)),'Kogudes leitud',()=>go('kogud')))),
    el('div','mi-name',el('b','',p.name||'Mängija'),el('span','',called())),
    el('div','mi-grid',...R.pages.filter(([k])=>pictures[k]).map(([k,name,,own])=>keyed(press('mi-tile',own?app(own):()=>go(k),el('b','',name),pictures[k]()),k)))]
}
// ---- The pages behind the pictures.
const some=(k,title,sub)=>empty(R.pages.find(q=>q[0]===k)[2],title,sub)
const draws={
  tee(){const b=book(),used=ways.filter(([k])=>b.far[k]).sort((x,y)=>b.far[y[0]]-b.far[x[0]]),most=Math.max(1,...used.map(([k])=>b.far[k]))
    return used.length?[card(el('b','mi-big',far(sum(b.far))),road(true)),list(...used.map(([k,name])=>{const q=bar(b.far[k]/most,R.strip[k][1]);return keyed(row({lead:R.strip[k][0],title:name,sub:q,value:far(b.far[k]),under:b.now[k]?'+'+far(b.now[k]):null}),k)}))]:[some('tee','Tee on alles ees','Mine jala, rattaga või autoga')]},
  raha(){const a=bank(),n=R.weekOf(a.week,net.now()).reduce((s,d)=>s+d.n,0)
    return [card(el('b','mi-big','€'+R.short(n)),el('span','mi-dim','7 päevaga teenitud'),week(true)),list(row({lead:'coin',title:'Taskus',value:'€'+R.short(purse.cash)}),keyed(row({lead:'bankapp',title:'Pangas',value:'€'+R.short(a.balance),fn:app('bankapp')}),'bank'))]},
  kogud:()=>[el('div','mi-grid three',...collections().map(([k,name,i,n,of])=>keyed(press('mi-tile mid',app(k),ring(n/of,i,true),el('b','',k==='explorer'?(n/of*100).toFixed(1).replace('.',',')+'%':n+'/'+of),el('span','',name)),k)))],
  teod(){
    const b=book(),l=R.deedsShown.filter(([k])=>b.all[k]),recent=n=>(b.times['lost:'+n]||[]).filter(t=>net.now()-t<fame.window).length>=fame.repeat,foes=R.foesOf(b,recent),v=validView(net.taara)
    return [l.length?el('div','mi-grid three',...l.map(([k,name,i])=>{const e=el('div','mi-tile mid',icon(i),el('b','',R.short(b.all[k])),el('span','',name),b.session[k]&&el('small','','+'+b.session[k]));return e})):some('teod','Kõik on alles ees','Tee tööd või aita kedagi'),
      v&&list(row({lead:'street',title:streetTitle(v.rep)||'Tänavarepp',value:v.rep,under:v.given?v.bottles+' pudelit':null})),
      ...foes.length?[heading('Vastased'),list(...foes.map(f=>keyed(row({lead:'weapon',title:f.name,sub:f.hot?'korduv ründaja':null,value:f.beat+' : '+f.lost,cls:f.hot?'on':''}),'f'+f.name)))]:[]]
  },
  aeg(){if(!time)return [empty('clock','Laen…')]
    const most=Math.max(1,time.all),line=(name,ms)=>row({lead:'clock',title:name,sub:bar(Math.sqrt(ms/most)),value:R.hours(ms)})
    return [card(el('b','mi-big',R.hours(time.all)),el('span','mi-dim','alates '+dateOf(time.from))),list(line('Täna',time.today),line('Sel nädalal',time.week),line('Kokku',time.all)),
      time.mode==='choice'&&toggle('Teised näevad minu aega',!!time.open,on=>net.send({aeg:{show:on}}))]}
}
function draw(){if(!box||!open())return;redraw(box,...(page?draws[page]():first()).filter(Boolean));if(cover.on&&!page)box.append(note(cover.status()))}
function go(k){page=k;draw();phoneApp.refresh();box.closest('.screen')?.scrollTo?.(0,0);if(!k)wanted=true}
function ask(){net.send?.({aeg:{view:true}});net.send?.({scores:{all:true}});net.send?.({maine:{view:true}});net.send?.({plates:{o:'book'}});if(!explorer())askExplorer()}
// The key I: the page, and away again with the phone.
export function show(){if(open())return phoneApp.close();if(!phoneApp.open)phoneApp.toggle();phoneApp.use('mina')}

onSetup(()=>{
  ({box}=mount('mina','Mina'))
  phoneApp.addApp('mina',{title:'Mina',el:box,page:()=>page&&R.pages.find(q=>q[0]===page)[1],
    back(){if(!page)return false;from=page;go(null);[...box.querySelectorAll('button')].find(b=>b.dataset.key===from)?.focus();return true},
    show(on){if(on){load();page=null;wanted=true;ask();draw()}}})
  net.onTime=o=>{if(validTime(o)){time=o;draw()}}
  for(const k of ['onMaine','onScores','onPlates','onExplorer']){const was=net[k];net[k]=m=>{was?.(m);if(k==='onScores'&&m?.all)boards=m.all;draw()}}
  onBook(draw);onSight(draw)
  // The picture of oneself is drawn by the game's own renderer before the world, once each time the page opens.
  const was=ui.preview;ui.preview=r=>{was.call(ui,r);if(!wanted||!canvas||!open())return;wanted=false;try{mirror(canvas,p.look,p.profile||{},r,true,true)}catch(e){console.warn('No picture of oneself:',e)}}
})
onKey(15,e=>{if(e.code==='KeyI'){show();return true}})
testApi({mina:{show,go,text:()=>box?.innerText||'',words:()=>R.words(box?.innerText||''),get page(){return page},collections}})
