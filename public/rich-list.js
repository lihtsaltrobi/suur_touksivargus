// B2227: Kuldkajakas, the list of the rich (rich-rules.js; made by server/rich.mjs): the front page with the sums and the first three, the whole
// list, and one's own place with the story one may write. Opens from a cash machine (bank.js) and from the paper (news.js).
// A face is the player's character drawn once and kept as a picture, one a frame and only while the window is open.
import {windowFrame,fact,note,heading,action,actions,writing} from './window-ui.js'
import {el} from './phone-ui.js'
import {paper,parts,euro,gain,percent,moved,away,long,page as many} from './rich-rules.js'
import {mirror} from './hair.js'
import {onSetup,onFrame,net,renderer,testApi} from './game.js'
import {words as playedWords} from './playtime-rules.js' // B2346
import {releaseMouse} from './input.js'

const SIZE=224,kept=200
const faces=new Map(),wanted=[]
let win=null,data=null,at=0,chosen=null,draft=null,said=''
const open=()=>!!win?.open
// The server hears a page no faster than this; of quick presses the last one counts.
let timer=0,next=0
function ask(o){
  clearTimeout(timer);const now=performance.now(),wait=Math.max(0,next-now);next=now+wait+200
  timer=setTimeout(()=>net.send({rikkad:o}),wait)
}

const keyOf=r=>r.k+JSON.stringify(r.face)
function face(r,cls){
  const e=el('span','rich-face '+cls),url=faces.get(keyOf(r)),i=el('img','')
  i.alt='';i.width=i.height=SIZE
  // Until there is a picture, and for one whose look nobody remembers, the first letter of the name.
  if(url)i.src=url
  else{i.hidden=true;e.append(el('b','',[...r.name][0]||'?'));if(url===undefined&&r.face?.profile&&!wanted.some(q=>keyOf(q.r)===keyOf(r)))wanted.push({r})}
  e.dataset.face=keyOf(r);e.append(i);return e
}
onFrame(620.8,()=>{
  if(!wanted.length)return
  if(!open()){wanted.length=0;return}
  const {r}=wanted.shift(),k=keyOf(r),c=document.createElement('canvas');c.width=c.height=SIZE
  let url='';try{mirror(c,r.face.look,r.face.profile,renderer,false,true);url=c.toDataURL('image/jpeg',.86)}catch(e){console.warn('No face:',e)}
  if(faces.size>=kept)faces.delete(faces.keys().next().value)
  faces.set(k,url);if(!url)return
  for(const e of win.querySelectorAll('.rich-face'))if(e.dataset.face===k){e.querySelector('b')?.remove();const i=e.querySelector('img');i.src=url;i.hidden=false}
})

const mark=r=>{const [way,text]=moved(r.n,r.was);return el('small','rich-way '+way,(way==='up'?'▲ ':way==='down'?'▼ ':'')+text)}
const change=r=>r.had===undefined?'':gain(r.sum-r.had)+(percent(r.sum-r.had,r.had)?' · '+percent(r.sum-r.had,r.had):'')
const tags=r=>[r.on&&'mängus',r.vip&&'kasiino VIP',r.cheat&&'rahakood'].filter(Boolean).join(' · ')
const capital=s=>s[0].toUpperCase()+s.slice(1)
const show=r=>{chosen=r;win.win.draw();win.win.body.scrollTop=0;win.win.first()}
// Somebody of the front page, with a face as large as the place is high.
function story(r,cls){
  const b=el('button','rich-lead '+cls,face(r,cls),el('span','rich-text',
    el('span','rich-head',el('b','rich-n',r.n+'.'),' '+(r.head||r.name)),el('span','rich-who',el('b','',r.name),' · '+euro(r.sum),change(r)&&el('small','',' '+change(r))),
    el('small','rich-field',capital(r.field)+'.'+(tags(r)?' '+capital(tags(r))+'.':'')),el('span','rich-story',cls==='first'?r.long:r.story)))
  b.type='button';b.onclick=()=>show(r);return b
}
function line(r){
  const b=el('button','rich-row'+(r.me?' me':''),el('span','rich-place',el('b','',r.away?'–':r.n+'.'),!r.away&&mark(r)),face(r,'small'),
    el('span','rich-text',el('span','rich-who',el('b','',r.name),r.me&&' · sina',tags(r)&&el('small','',' · '+tags(r))),el('small','rich-field',capital(r.field)+'.'),el('span','rich-story',r.story)),
    el('span','rich-sum',el('b','',euro(r.sum)),change(r)&&el('small','',change(r)),el('small','','sularaha '+euro(r.cash))))
  b.type='button';b.onclick=()=>show(r);return b
}
const sums=r=>[r.played!==undefined&&fact('Mängitud kokku',playedWords(r.played)),fact('Vara kokku',euro(r.sum)),r.had!==undefined&&fact('Muutus',change(r)||'sama'),...parts.filter(([k])=>r.v[k]||k==='cash').map(([k,name])=>fact(name,k==='loan'?'−'+euro(r.v[k]):euro(r.v[k])))]
const who=r=>el('div','rich-top',face(r,'first'),el('div','rich-text',el('b','rich-name',r.name),el('span','rich-who',r.away?'Üle '+away+' päeva eemal':r.n+'. koht · '+moved(r.n,r.was)[1]),
  el('small','rich-field',capital(r.field)+'.'+(tags(r)?' '+capital(tags(r))+'.':''))))
function person(r){
  return [actions(action('Tagasi',()=>{chosen=null;win.win.draw();win.win.first()})),who(r),note(r.long),heading('Millest vara koosneb'),...sums(r)]
}
const total=()=>el('dl','rich-all',...[['Kõigi vara kokku',euro(data.all),data.had>0&&data.grew?gain(data.grew)+' · '+percent(data.grew,data.had):''],
  ['Suurim tõusja',data.up?data.up.name:'–',data.up?gain(data.up.d):'selgub homme'],['Suurim langeja',data.down?data.down.name:'–',data.down?gain(data.down.d):'']].map(([a,b,c])=>el('div','',el('dt','',a),el('dd','',b),c&&el('dd','rich-way',c))))
const day=t=>new Date(t).toLocaleDateString('et-EE',{weekday:'long',day:'numeric',month:'long'}),time=t=>new Date(t).toLocaleTimeString('et-EE',{hour:'2-digit',minute:'2-digit'})
const turn=n=>{at=n;ask({page:n})}

const pages={
  front(){
    if(data.page)return [note('Kajakas lehitseb …')]
    const top=data.rows.filter(r=>r.n&&r.n<4)
    return [el('p','rich-motto',paper.motto+' · '+day(data.at)+' · kell '+time(data.at)),total(),...top.map((r,i)=>story(r,i?'next':'first')),!top.length&&note('Edetabel on tühi. Teeni esimesed eurod ja ole esimene.'),
      top.length>0&&actions(action('Kogu edetabel',()=>win.win.go('all'),'go'))]
  },
  all(){
    const out=[],over=data.rows.findIndex(r=>r.away)
    data.rows.forEach((r,i)=>{if(i===over)out.push(heading('Üle '+away+' päeva eemal'));out.push(line(r))})
    return [el('p','rich-motto',data.count+' inimest kogu vara järgi'+(data.pages>1?' · leht '+(data.page+1)+'/'+data.pages:'')),...out,
      actions(data.page>0&&action('Eelmised '+many,()=>turn(data.page-1)),data.page<data.pages-1&&action('Järgmised '+many,()=>turn(data.page+1),'go'),data.mine&&data.mine.page!==data.page&&action('Minu koht',()=>turn(data.mine.page)))]
  },
  me(){
    const r=data.mine;if(!r)return [note('Sind ei ole veel edetabelis. Uus arvestus tehakse iga viie minuti järel.')]
    const t=writing(r.auto,v=>{draft=v},{long,rows:4});t.value=draft??(r.own?r.story:'');t.setAttribute('aria-label','Sinu lugu')
    return [who(r),heading('Sinu lugu'),note(r.own?'Lehes on sinu kirjutatud lugu.':'Praegu kirjutab sinust toimetus. Võid kirjutada ise, kuni '+long+' tähte.'),t,
      actions(action('Avalda',()=>{if(t.value.trim()){said='';ask({write:t.value,page:at})}},'go'),r.own&&action('Toimetuse lugu tagasi',()=>{draft=null;ask({write:'',page:at})})),said&&note(said),
      heading('Millest vara koosneb'),...sums(r),note('Asjad on arvestatud hinnaga, mille mäng nende eest praegu maksaks. Garaažid, krundid, relvad ja jõugu kassa ei loe, sest neid tagasi ei osteta.')]
  }
}
const draw=tab=>!net.online?[note('Edetabel tuleb serverist. Ühendust praegu ei ole.')]:!data?[note('Kajakas loeb raha üle …')]:!data.at?[note('Esimene number on trükis. Tule minuti pärast tagasi.')]:chosen?person(chosen):pages[tab]()
export function openRich(tab='front'){
  if(open())return
  chosen=draft=null;said='';at=0
  win=windowFrame({id:'rich',title:paper.name,tabs:[['front','Esikaas'],['all','Edetabel'],['me','Sina']],tab,draw,onTab:t=>{chosen=null;said='';turn(t==='front'?0:at);win.win.draw()},onShut:()=>win.remove()})
  releaseMouse();win.win.open();turn(0)
}
onSetup(()=>{
  net.onRich=o=>{
    if(o.error)said=o.error
    else{
      if(o.written){draft=null;said='Avaldatud.'}
      const moves=data?.page!==o.page;data=o;at=o.page;if(chosen)chosen=o.rows.find(r=>r.k===chosen.k)||chosen
      if(open()){win.win.draw();if(moves){win.win.body.scrollTop=0;win.win.first()}}
      return
    }
    if(open())win.win.draw()
  }
})
testApi({rich:{open:openRich,show:n=>show(data.rows[n]),get data(){return data},get win(){return win},faces}})
