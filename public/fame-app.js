// B2120: the reputation in the phone ("Maine"): one picture of the five directions that says who one is, what made it so, the title worn under
// one's name and the others one has earned, and what the next step of each direction opens. The numbers are the server's (net.maine).
import {sides,acts} from './fame-rules.js'
import {effects} from './fame-effects.js'
import {titles,earned,worn,nearest,nextStep} from './fame-titles.js'
import {el,mount,card,text,note,heading,list,row,redraw,keyed,segmented,empty} from './phone-ui.js'
import {ties,onTies} from './ties.js' // B2121
import {toast} from './hud.js'
import {net,onSetup,phoneApp,testApi} from './game.js'

let box=null,on=false,page='mina',known=null,told=-Infinity
const signed=n=>(n>0?'+':n<0?'−':'')+Math.abs(n),NS='http://www.w3.org/2000/svg'
const svg=(tag,o,...kids)=>{const e=document.createElementNS(NS,tag);for(const k in o)e.setAttribute(k,o[k]);e.append(...kids);return e}
// The five as a shape: the middle is −100, the dashed ring nought, the edge 100; each corner has its name and its number.
export const corner=(i,v)=>{const a=-Math.PI/2+i*Math.PI*2/5,r=12+(v+100)/200*76;return [150+r*Math.cos(a),128+r*Math.sin(a)]}
const ring=v=>sides.map((_,i)=>corner(i,v).map(n=>n.toFixed(1)).join()).join(' ')
function shape(s){
  const g=svg('svg',{viewBox:'0 0 300 250',role:'img','aria-label':sides.map(([k,name])=>name+' '+signed(s[k]||0)).join(', '),class:'ph-shape'})
  g.append(svg('polygon',{points:ring(100),class:'edge'}),svg('polygon',{points:ring(0),class:'zero'}))
  sides.forEach((_,i)=>{const [x,y]=corner(i,100);g.append(svg('line',{x1:150,y1:128,x2:x,y2:y,class:'edge'}))})
  g.append(svg('polygon',{points:sides.map(([k],i)=>corner(i,s[k]||0).map(n=>n.toFixed(1)).join()).join(' '),class:'me'}))
  sides.forEach(([k,name],i)=>{
    const [x,y]=corner(i,s[k]||0),[tx,ty]=corner(i,136),at={x:tx.toFixed(1),y:ty.toFixed(1),'text-anchor':'middle'}
    g.append(svg('circle',{cx:x,cy:y,r:4.5,class:'me'}),svg('text',at,name),svg('text',{...at,y:(ty+16).toFixed(1),class:'n'},signed(s[k]||0)))
  })
  return g
}
const ago=t=>{const m=Math.max(0,(net.now()-t)/6e4);return m<2?'äsja':m<60?Math.round(m)+' min tagasi':m<1440?Math.round(m/60)+' h tagasi':Math.round(m/1440)+' p tagasi'}
const needs=q=>Object.entries(q.need).map(([k,v])=>sides.find(e=>e[0]===k)[1]+' '+signed(v)).join(', ')
function mine(m){
  const s=m.s,w=worn(s,m.title??-1),last=m.log?.[0]
  return [card(el('b','ph-big',titles[w].name),shape(s),last?text(sentence(acts[last.k]?.why)+' ('+ago(last.at)+'): '+sides.filter(([k])=>last.d?.[k]).map(([k,n])=>n+' '+signed(last.d[k])).join(', ')):text('Tee midagi ja linn hakkab sinust rääkima.')),
    m.near&&note('Siin ei teata sinu viimastest tegudest veel. Uudis on teel.'),
    heading('Mida see muudab'),...((l)=>l.length?[list(...l.map(([k,t,good])=>keyed(row({lead:good?'check':'alerts',title:sentence(t),sub:sides.find(e=>e[0]===k)[1]+(good?' · kasuks':' · kahjuks')}),'m'+k+t.slice(0,9))))]:[note('Praegu veel mitte midagi.')])(effects(m.near||s)),
    ...m.log?.length>1?[heading('Viimased teod'),list(...m.log.slice(0,5).map((e,i)=>keyed(row({lead:sides.reduce((n,[k])=>n+(e.d?.[k]||0),0)<0?'alerts':'check',title:sentence(acts[e.k]?.why),sub:sides.filter(([k])=>e.d?.[k]).map(([k,n])=>n+' '+signed(e.d[k])).join(' · ')}),'l'+i)))]:[],
    heading('Järgmine samm'),list(...sides.map(([k,name])=>{const n=nextStep(s,k);return keyed(row({title:name+' '+signed(s[k]||0),sub:n?sentence(n[1]):'Kõik on avatud',value:n?signed(n[0]):'✓'}),'s'+k)}))]
}
function names(m){
  const s=m.s,l=earned(s),w=worn(s,m.title??-1),auto=!(l.includes(m.title))
  return [text('Tiitel on sinu nime all kõigile näha.'),
    list(keyed(row({title:'Vali minu eest',sub:'Kannad alati kõige raskemat tiitlit',value:auto?'valitud':'',fn:()=>wear(-1)}),'auto'),
      ...l.map(i=>keyed(row({title:titles[i].name,sub:needs(titles[i])||'Igaühele',value:!auto&&i===w?'valitud':auto&&i===w?'kannad':'',fn:()=>wear(i)}),'t'+i))),
    heading('Peaaegu käes'),list(...nearest(s,4).map(i=>keyed(row({title:titles[i].name,sub:'Vaja: '+needs(titles[i])}),'n'+i)))]
}
const sentence=t=>t?t[0].toUpperCase()+t.slice(1):''
const wear=i=>net.send({maine:{title:i}})
function draw(){
  if(!on||!box)return
  const m=net.maine
  redraw(box,...(m?.s?[segmented([{id:'mina',text:'Mina'},{id:'tiitlid',text:'Tiitlid'},{id:'suhted',text:'Suhted'}],page,k=>{page=k;draw()}),...(page==='mina'?mine(m):page==='suhted'?ties():names(m)).filter(Boolean)]:[empty('friends','Sinust ei räägita veel','Mängi võrgus ja linn hakkab sind tundma.')]))
}
// A new title is told, but seldom: at most once in ten minutes, and never the first one of a visit.
function heard(m){
  const w=worn(m.s,m.title??-1),t=performance.now()
  if(known!==null&&w!==known&&w&&t-told>600e3){told=t;toast('Linn kutsub sind nüüd: '+titles[w].name)}
  known=w;draw()
}
onTies(()=>draw())
onSetup(()=>{
  ;({box}=mount('maine','Maine'));const was=net.onMaine;net.onMaine=m=>{was?.(m);heard(m)}
  phoneApp.addApp('maine',{title:'Maine',el:box,show:v=>{on=v;if(v){net.send({maine:{view:true}});draw()}}})
})
testApi({maineApp:{page:k=>{page=k;draw()}}})
