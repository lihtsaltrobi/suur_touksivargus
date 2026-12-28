import {q,el,tabs,settings,entries,places,kinds,goal,me,apps,state,isRange,text,change,keys,drawMap} from './mock.js'
import {icons} from '/phone-ui.js'
const ui=document.getElementById('ui'),phone=()=>innerWidth<=700
const stripes=()=>el('i','stripes'),keyline=(cls,...list)=>el('div',cls,...list.map(([k,t])=>{const s=el('span','',t),b=el('kbd','',k);s.prepend(b);return s}))
const button=(cls,fn,...kids)=>{const b=el('button',cls,...kids);b.onclick=fn;return b}
const view=v=>()=>{state.view=v;draw()}
let shown=''
const views={
  menu(){
    const nav=el('nav','')
    entries.forEach(([id,name,line],i)=>{
      const on=i===state.entry,b=button('big'+(on?' on':''),()=>{if(on)go(id);else{state.entry=i;draw()}},stripes(),name);b.style.setProperty('--i',i);b.onpointerenter=e=>{if(e.pointerType==='mouse'&&state.entry!==i){state.entry=i;draw()}}
      nav.append(b);if(on)nav.append(el('div','note',line))
    })
    return [el('div','now',el('b','big','€ 4 200'),el('span','','20:42 · Soo tänav')),nav,keyline('keys',['↑ ↓','vali'],['Enter','ava'],['Tab','tagasi mängu'])]
  },
  seaded(){
    const list=settings[state.tab],rows=el('div','rows')
    list.forEach((r,i)=>{
      const on=i===state.row,step=(way,mark)=>{const b=button('',e=>{e.stopPropagation();state.row=i;change(r,way);draw()},mark);b.setAttribute('aria-label',way>0?'Järgmine':'Eelmine');return b}
      const [,v,at]=r,bar=isRange(v)&&el('div','bar',el('i',''));if(bar)bar.firstChild.style.width=100*(at-v[0])/(v[1]-v[0])+'%'
      const single=!isRange(v)&&v.length<2,val=el('div','val',!single&&step(-1,'‹'),bar,el('b','',text(r)),!single&&step(1,'›'))
      const row=el('div','row'+(on?' on':''),el('span','',r[0]),val);row.style.setProperty('--cut',Math.round((phone()?0:.13)*innerHeight*((.26+i*.071)))+26+'px')
      row.onclick=()=>{state.row=i;draw()};rows.append(row)
    })
    const bar=el('div','tabs',...tabs.map(([id,name])=>button(id===state.tab?'on':'',()=>{state.tab=id;state.row=0;draw()},name)))
    return [el('section','slab',el('h1','','Seaded'),bar,el('div','',rows,el('p','why',list[state.row][3])),keyline('foot',['Q E','leht'],['↑ ↓','rida'],['← →','valik'],['Esc',state.login?'sisselogimine':'menüü'])),el('i','edge'),button('shut big',view('menu'),'×')]
  },
  kaart(){
    const c=el('canvas',''),dark={sea:'#0d4a70',land:'#1d293b',green:'#1f4038',shore:['#4d9cc4',4],house:['#2c3a52','#4a5b78'],fill:[['#39485f',1.4],['#7d90ae',3],['#c9d5e6',5.4]],way:[['#141d2d',15],['#ffca28',8]]}
    requestAnimationFrame(async()=>{
      const small=phone(),at=await drawMap(c,dark,{x:small?170:640,z:small?-240:-240,scale:small?.42:.62}),put=(cls,x,z,...k)=>{const e=el('div',cls,...k),[a,b]=at(x,z);e.style.left=a+'px';e.style.top=b+'px';c.after(e)}
      for(const [n,x,z,i] of places){const [a,b]=at(x,z);if(n!=='Kontor'&&a>60&&a<innerWidth-60&&b>150&&b<innerHeight-(small?230:120))put('place',x,z,el('i','',i),el('span','',n))}
      put('pin',goal.x,goal.z);put('place me',me.x,me.z,el('i',''));window.ready=true
    })
    return [c,el('div','dest',el('div','big',goal.name),el('div','note',goal.line)),el('div','find','Otsi linna, kohta või aadressi'),
      el('div','src','© OpenStreetMap · Maa- ja Ruumiamet'),el('div','band',...kinds.map(([n,i],k)=>button(k===state.kind?'on':'',()=>{state.kind=k;draw()},el('i','',i),n)),button('go',()=>{},'Takso siia · €10')),button('shut big',view('menu'),'×')]
  },
  telefon(){
    const icon=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 24 24');p.setAttribute('d',icons[n]);s.append(p);return s}
    const fresh=(t,s)=>button('new',()=>{},t,el('small','',s))
    const g=el('section','glass',el('div','time','20:42'),el('div','day','31. märts · € 4 200'),el('div','',fresh('Jasper','Mul on sulle üks auto silma peal.'),fresh('Tööots','Vii pakk Kalamajja, €35')),
      el('div','apps',...apps.map(([id,n,m])=>{const b=button(m?'has':'',()=>{},icon(id),n);if(m)b.dataset.n=m;return b})))
    fetch('img/a-telefon.json').then(r=>r.json()).then(p=>{ // where the glass lies in the picture, which covers the screen
      const k=Math.max(innerWidth/1440,innerHeight/900),dx=innerWidth-1440*k,dy=(innerHeight-900*k)/2
      Object.assign(g.style,{left:0,top:0,width:p.w+'px',height:p.h+'px',transform:`translate(${dx}px,${dy}px) scale(${k}) ${p.matrix}`});window.ready=true})
    return [g,button('shut big',view('menu'),'×')]
  }}
function draw(){
  document.body.className=state.view+(state.login?' login':'')+(shown===state.view?' still':'');shown=state.view
  ui.replaceChildren(...views[state.view]());if(state.view==='menu'||state.view==='seaded')window.ready=true
}
const go=keys(draw);addEventListener('resize',draw);draw()
