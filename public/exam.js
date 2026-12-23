// B1946: the exam's page in the school's panel (hud.js ui.school): ten questions with a clock each, the right answer and
// a line about it after every one, then a certificate and the comparison with the language models. Rules in exam-rules.js.
import {deal,size,seconds,percent,table,source,verdict,sit,revive,prize} from './exam-rules.js'
import {progress as saved} from './progress.js'
import {earn} from './earn.js'
import {toast} from './hud.js'
import {w,p} from './game.js'

const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
export const bookOf=()=>{try{return revive(saved.get('eksam',p.name))||null}catch{return null}}
// What the school's first page says about it.
export const invitation=()=>{
  const b=bookOf()
  return size+' küsimust · '+seconds+' s igaühele · '+(b?'sinu parim '+b.best+' %':'pool õigesti annab '+prize+' €')
}
export function exam(body){
  const list=deal();let n=0,right=0,timer
  const alive=()=>body.isConnected&&document.getElementById('panel').open
  const stop=()=>{clearInterval(timer);timer=0}
  function ask(){
    const q=list[n],until=performance.now()+seconds*1000
    const head=el('div',null,'exam-head'),left=el('b',seconds+' s'),bar=el('i')
    head.append(el('span',(n+1)+' / '+size+' · '+q.f),left)
    const clock=el('div',null,'exam-clock');clock.append(bar)
    const box=el('div',null,'exam-options'),buttons=q.options.map((text,i)=>{
      const b=el('button');b.append(el('kbd',i+1),el('span',text));b.onclick=()=>answer(i);box.append(b);return b
    })
    body.replaceChildren(head,clock,el('p',q.q,'exam-q'),box);buttons[0].focus({preventScroll:true})
    let done=false
    function answer(i){
      if(done)return
      done=true;stop()
      const ok=i===q.right;if(ok)right++
      buttons.forEach((b,k)=>{b.disabled=true;if(k===q.right)b.classList.add('right');else if(k===i)b.classList.add('wrong')})
      const note=el('p',null,'exam-why');note.append(el('b',ok?'Õige. ':i<0?'Aeg läbi. ':'Vale. '),q.why)
      const next=el('button',n+1<size?'Edasi':'Vaata tulemust','exam-next')
      next.onclick=()=>{n++;if(n<size)ask();else finish()}
      body.append(note,next);next.focus();next.scrollIntoView({block:'nearest'})
    }
    body.onkeydown=e=>{
      const k=Number(e.key)-1
      if(!done&&k>=0&&k<buttons.length){e.preventDefault();e.stopPropagation();answer(k)}
    }
    stop()
    timer=setInterval(()=>{
      if(!alive()||!box.isConnected)return stop() // closed: this sitting is given up
      const s=Math.max(0,(until-performance.now())/1000)
      left.textContent=Math.ceil(s)+' s';bar.style.width=s/seconds*100+'%';clock.classList.toggle('low',s<10)
      if(!s)answer(-1)
    },200)
  }
  function finish(){
    body.onkeydown=null
    const value=percent(right),{book,won}=sit(bookOf(),value)
    saved.set('eksam',p.name,book)
    if(value>0)w.score?.('eksam',value)
    if(won){earn(w.stats,prize,'exam');toast('Inimkonna viimane eksam sooritatud · +'+prize+' €')}
    const paper=el('section',null,'exam-paper')
    paper.append(el('small','Tunnistus'),el('strong',p.name||'Mängija'),el('b',value+' %'),el('span',right+' õiget vastust '+size+'-st · '+new Date().toLocaleDateString('et-EE',{timeZone:'Europe/Tallinn'})),el('span',verdict(value),'exam-verdict'))
    const board=el('div',null,'exam-table')
    for(const r of table(p.name||'Mängija',value)){
      const row=el('div',null,r.you?'you':''),track=el('div',null,'exam-track'),fill=el('div');fill.style.width=r.value+'%';track.append(fill)
      row.append(el('span',r.you?r.name+' (sina)':r.name),track,el('b',String(r.value).replace('.',',')+' %'));board.append(row)
    }
    const again=el('button','Proovi uuesti','exam-next');again.onclick=()=>exam(body)
    body.replaceChildren(paper,board,el('p','AI-mudelite tulemus on päris eksamilt „Humanity’s Last Exam“ (2500 küsimust, '+source.url+', '+source.date+'). Siinsed küsimused on meie omad ja valikvastustega, nii et võrdlus on nalja pärast.','exam-note'),again)
    again.focus({preventScroll:true});body.closest('dialog').scrollTop=0
  }
  ask()
}
