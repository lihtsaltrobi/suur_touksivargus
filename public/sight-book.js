// B2411: the book of known places in the phone, behind "Mina" > "Kogud": the counties, a county's places as tiles (one's own picture or a grey shape),
// and a place: a line about it and the way there. sights.js knows what one has; docs/sights.md.
import * as R from './sight-rules.js'
import {titleOf} from './explorer-rules.js'
import {mount,el,card,row,heading,note,button,press,bar,chip,keyed,redraw,empty} from './phone-ui.js'
import {onSetup,phoneApp,testApi} from './game.js'
import {state,onSight,pictureOf,pictures,ask,wear,lead} from './sights.js'

// The grey shapes, on a 48 by 36 field, standing on its lower edge.
const shapes={
  church:'M6 36V22l8-5 8 5v14zM22 36V14l5-13 5 13v22z',tower:'M19 36l2-26h6l2 26zM20 9V5h8v4zM21 4l3-3 3 3z',castle:'M6 36V16h3v3h3v-3h3v3h4V8h3v3h4V8h3v11h4v-3h3v3h3v-3h3v20z',house:'M5 36V21l6-9h26l6 9v15z',
  mill:'M19 36l2-17h6l2 17zM23 17L9 7l2-3 14 11zM25 15l10-14 3 2-11 14zM25 18l14 10-2 3-14-11zM23 20L13 34l-3-2 11-14z',statue:'M17 36v-6h14v6zM21 29l1-11-3-5 3-2v-4a2.500 2.500 0 1 1 5 0v4l3 2-3 5 1 11z',
  dome:'M4 36V28a9 9 0 0 1 13-7 9 9 0 0 1 14 0 9 9 0 0 1 13 7v8z',bridge:'M2 27h44v4H2zM4 27C12 6 36 6 44 27h-3C34 11 14 11 7 27z',wheel:'M24 3a14 14 0 1 0 0 28 14 14 0 0 0 0-28zm0 4a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM23 17l-7 19h3l5-14 5 14h3l-7-19z',
  cross:'M22 36V16h-7v-4h7V4h4v8h7v4h-7v20z',block:'M14 36V4h20v32z',arch:'M3 36C5 10 43 10 45 36h-4C38 18 10 18 7 36z'
}
const shapeOf=s=>({linnus:'castle',alatskivi:'castle',haapsalu:'castle',hermann:'tower',kiek:'tower',margareeta:'tower',voit:'cross',ristimagi:'cross',angla:'mill',leiger:'statue',alver:'statue',tudengid:'statue',lennusadam:'dome',kaarsild:'bridge',vaateratas:'wheel',viruhotell:'block',laulukaar:'arch',viru:'castle',raekoda:'church',tarturaekoda:'church'})[s.id]
  ||(/torn$/.test(s.name)?'tower':/kirik|katedraal|klooster|kabel|varemed|kammersaal/.test(s.name)?'church':'house')
const NS='http://www.w3.org/2000/svg'
function picture(s,big){
  const url=pictureOf(s.id),had=state().has.has(s.id),box=el('span','si-pic'+(big?' big':'')+(had?' had':''))
  if(url){const i=el('img');i.src=url;i.alt=big?s.name:'';box.append(i);return box}
  const g=document.createElementNS(NS,'svg'),d=document.createElementNS(NS,'path');g.setAttribute('viewBox','0 0 48 36');g.setAttribute('aria-hidden','true');d.setAttribute('d',shapes[shapeOf(s)]);g.append(d);box.append(g);return box
}
let box=null,county=null,place=null,from=null
const showing=()=>phoneApp.open&&phoneApp.app==='sight'
const many=c=>R.inCounty(c).filter(s=>state().has.has(s.id)).length
const tile=(key,cls,fn,...kids)=>keyed(press('si-tile '+cls,fn,...kids),key)
function counties(){
  const q=state(),next=R.nextStep(q.n)
  return [card(row({lead:'sight',title:q.n+'/'+q.of,sub:next?'€'+next[1]+', kui pildil on '+next[0]:'Kõik on pildil!'}),bar(q.n/(next?next[0]:q.of))),
    el('div','si-grid',...R.counties.map(c=>{const l=R.inCounty(c),n=many(c),s=l.find(s=>pictureOf(s.id))||l.find(s=>q.has.has(s.id))||l[0];return tile(c,n===l.length?'full':'',()=>go(c),picture(s),el('b','',c),el('small','',n+'/'+l.length))}))]
}
function places(){
  const q=state(),l=R.inCounty(county),whole=many(county)===l.length,title=titleOf('pilt:'+county)
  return [heading(many(county)+'/'+l.length),el('div','si-grid',...l.map(s=>tile(s.id,q.has.has(s.id)?'':'not',()=>go(county,s),picture(s),el('span','',s.name)))),
    whole&&(q.worn===county?button('Võta tiitel maha',()=>wear('')):button('Kanna tiitlit „'+title+'“',()=>wear(county),'go','star'))]
}
function one(){
  const q=state(),had=q.has.has(place.id),kinds=Object.keys(R.rare).filter(k=>q.rare.has(place.id+':'+k))
  return [picture(place,true),el('p','si-say',place.say),kinds.length>0&&el('div','si-rare',...kinds.map(k=>chip(R.rare[k]))),had&&!pictureOf(place.id)&&note('Pilt on teises seadmes. Uus pilt tuleb siia.'),
    button('Juhata mind',()=>{lead(place);phoneApp.close()},'go','route')]
}
function draw(){if(box&&showing())redraw(box,...(!state().known?[empty('sight','Laen…')]:place?one():county?places():counties()).filter(Boolean))}
function go(c,s=null){county=c;place=s;draw();phoneApp.refresh();box.closest('.screen')?.scrollTo?.(0,0);(s?box.querySelector('.ph-btn'):box.querySelector('.si-tile'))?.focus({preventScroll:true})}
function back(){
  if(!county)return false
  from=place?place.id:county;if(place)go(county);else go(null)
  box.querySelector('[data-key="'+from+'"]')?.focus();return true
}
onSetup(()=>{
  const m=mount('sight','Pildikogu');box=m.box;m.tile.hidden=true // a page of "Mina", not an app of its own
  phoneApp.addApp('sight',{title:'Pildikogu',el:box,up:'mina',page:()=>place?.name||county,back,show(on){if(on){county=place=null;ask();draw();pictures().then(draw)}}})
  // From the camera to the book.
  document.getElementById('cameraApp').append(button('Pildikogu',()=>phoneApp.use('sight'),'','sight'))
  onSight(draw)
})
testApi({sightBook:{go:(c,id)=>go(c,R.sightOf(id)),text:()=>box?.innerText||''}})
