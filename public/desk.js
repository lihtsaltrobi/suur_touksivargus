import {spot} from './venues.js'
import {deed} from './game.js'
import {earned} from './earn.js'
import {upstairs} from './office-rules.js'
import {tickets,check,passed,known,desks,levels,ai,flat} from './desk-rules.js'

// B867: the panel at the office computers. Tickets and rules are in desk-rules.js.
// B1566: the server hands out the tickets (the six hand-written ones first, then generated ones), judges the answers
// and pays (server/desk.mjs); this panel only shows them, sends the choice and shows what came back. Koodiabi 3000
// works on the server too: its news arrives here wherever the player is, and its 1–4 question is answered at a desk.
const chairs=desks.map(spot)
const el=(tag,text,parent,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;parent?.append(e);return e}
const euro=n=>'€'+n.toLocaleString('et-EE')

// host: w, toast, ui, sound, net, release() frees the mouse, gate(ui,toast,go) runs go only for an employee (B1479),
// play: [label, run] for the game on the same computer (B1492), open to anyone; apps: more [label, run] (B1589 Skoorike.ee).
export function desk({w,toast,ui,sound,release,net,gate=(ui,toast,go)=>go(),play,apps=[]}){
  const {p}=w
  let state=null,waiting=null
  // B867 kept finished tickets per name in this browser; a new identity's record starts after them (once, on the server).
  const legacy=()=>{try{return known(JSON.parse(localStorage.getItem('toolaud:'+(p.name||''))||'[]')).length}catch{return 0}}
  // One request at a time: the next desk message that is not the AI's news answers it (or nothing within 6 s).
  // The server drops desk packets closer than 250 ms, so quick clicks wait their turn.
  let sent=0
  function ask(o){
    if(!net?.online)return Promise.resolve(null)
    return new Promise(resolve=>{
      waiting?.(null);waiting=resolve
      const at=Math.max(Date.now(),sent+300);sent=at
      setTimeout(()=>{if(waiting===resolve)net.send({desk:o})},at-Date.now())
      setTimeout(()=>{if(waiting===resolve){waiting=null;resolve(null)}},at-Date.now()+6000)
    })
  }
  function receive(m){
    if(!m||typeof m!=='object')return
    state=m
    if(m.events?.length){
      toast(m.events.map(e=>e.text).slice(-3).join(' · '))
      m.events.some(e=>e.ask)?sound.ping():m.events.some(e=>!e.ok)&&sound.blip()
      return
    }
    if(waiting){const f=waiting;waiting=null;f(m)}
  }
  const offline=()=>ui.choose('Industry62 · tööpiletid','Tööpiletid tulevad serverist · ühendus puudub, proovi hetke pärast uuesti.',[['Sulge',()=>{}]])
  async function board(){
    const s=await ask({hello:true,done:legacy()})
    if(!s)return offline()
    const l=levels[s.level],a=s.ai,lines=[
      'Tase: '+l.name+' · lahendatud '+s.solved+' piletit'+(s.next!=null?' (järgmine tase '+s.next+' juures)':''),
      'Täna teenitud: '+euro(s.today)+' · pilet maksab nüüd '+euro(s.pay),
      'Luksuskorter ('+euro(flat)+') = '+Math.ceil(flat/s.pay)+' piletit sellel tasemel']
    if(s.boss)lines.push(s.boss) // B1908: they were missed in the morning ring
    if(s.cool)lines.push('Paus pärast vale vastust: veel '+Math.ceil(s.cool/1000)+' s')
    if(a.ask)lines.push(a.name+' ootab sinu vastust!')
    else if(a.on)lines.push(a.name+' töötab · '+a.done+' piletit, '+euro(a.paid)+(a.wrong?' · '+a.wrong+' korda vahele jäänud':'')+' · järgmine '+Math.ceil(a.next/1000)+' s pärast')
    ui.choose('Industry62 · tööpiletid',lines.join('\n'),[
      [s.ticket?'Jätka: '+s.ticket.id+' · '+s.ticket.title:'Võta järgmine pilet',next,s.cool>0&&!s.ticket],
      a.ask?[a.name+' küsib · vasta 1–4',()=>question(a)]:a.on?['Lõpeta delegeerimine',()=>bot('stop')]:['Delegeeri AI-le ('+a.name+')',()=>bot('start')],
    ])
  }
  async function next(){
    const s=await ask({next:true})
    if(!s)return offline()
    if(s.error||!s.ticket){toast(s.error||'Piletit ei tulnud');return board()}
    open(s.ticket)
  }
  async function bot(op){
    const s=await ask({ai:op})
    if(!s)return offline()
    toast(s.error||s.text||'');board()
  }
  function question(a){
    ui.choose(a.name+' küsib',a.ask.q+'\n\nVali 1, 2, 3 või 4.',a.ask.options.map((o,i)=>[(i+1)+' · '+o,async()=>{
      const s=await ask({ai:{pick:i+1}})
      if(!s)return offline()
      toast(s.error||s.text);sound.ping();board()
    }]))
  }
  function open(t){
    const body=el('div',null,null,'ticket'),many=t.many,local=tickets.find(x=>x.id===t.id)
    el('p',t.story,body).style.whiteSpace='pre-line'
    if(t.data)el('pre',t.data,body)
    const code=t.code?el('pre',t.code,body):null,form=el('fieldset',null,body)
    el('legend',t.legend,form)
    const inputs=(many?t.findings:t.options).map((text,i)=>{
      const label=el('label',null,form),input=el('input',null,label)
      input.type=many?'checkbox':'radio';input.name='vastus';input.value=i
      el(t.mono?'code':'span',text,label);return input
    })
    const choice=()=>{const list=inputs.flatMap((e,i)=>e.checked?[i]:[]);return many?list:list[0]}
    // The hand-written tickets still run their tests here first (B867); the server judges every answer again.
    const run=local?el('button',many?'Kontrolli analüüsi':'Käivita testid',body):null,results=el('ul',null,body)
    results.setAttribute('aria-live','polite')
    el('p','Tasu '+euro(t.pay)+' · vale vastus ei maksa midagi ja paneb lauale 20 s pausi',body).style.opacity='.75'
    const buttons=ui.choose(t.id+' · '+t.title,body,[['Anna üle',()=>handIn(t,choice()),true],['Tagasi',board]])
    const changed=()=>{
      const c=choice()
      if(code&&!many)code.textContent=c==null?t.code:t.code.replace('___',()=>t.options[c])
      buttons[0].disabled=!!local||(many?!c.length:c==null);results.replaceChildren()
    }
    for(const e of inputs)e.onchange=changed
    changed()
    if(run)run.onclick=()=>{
      const c=choice(),list=c==null?[]:check(local,c)
      results.replaceChildren();for(const r of list)el('li',(r.ok?'✓ ':'✗ ')+r.text,results,r.ok?'ok':'bad')
      if(!list.length)el('li',many?'Märgi vähemalt üks järeldus':'Vali rida',results,'bad')
      const ready=passed(list);buttons[0].disabled=!ready
      ready?sound.ping():sound.blip()
    }
  }
  async function handIn(t,c){
    const s=await ask({answer:{id:t.id,choice:c}})
    if(!s)return offline()
    if(s.error){toast(s.error);return s.ticket?open(s.ticket):board()}
    const r=s.result,body=el('div',null,null,'ticket'),list=el('ul',null,body)
    for(const x of r.results||[])el('li',(x.ok?'✓ ':'✗ ')+x.text,list,x.ok?'ok':'bad').style.whiteSpace='pre-line'
    let said
    if(r.ok){
      deed('desk');sound.ping();if(r.paid)earned(r.paid,'desk') // B1881
      said=t.id+' valmis · '+(r.paid?'+'+euro(r.paid):'tasu jäi teenistuse limiidi taha')
      if(r.up!=null)said+=' · Uus tase: '+levels[r.up].name+'! Pilet maksab nüüd '+euro(levels[r.up].pay)
    }else{sound.blip();said=t.id+' ei läbinud kontrolli · tasu pole · paus 20 s'}
    toast(said)
    el('p',said,body)
    el('p','Tase: '+levels[s.level].name+' · lahendatud '+s.solved+' · täna '+euro(s.today),body).style.opacity='.75'
    ui.choose(t.id+(r.ok?' · valmis':' · ei läbinud'),body,[...r.ok?[['Järgmine pilet',next]]:[],['Tagasi',board]])
  }
  return {
    receive,
    get state(){return state},
    prompt(){
      if(w.game||p.ride||p.carry||!upstairs(p.y)||!chairs.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<1.1))return false
      const more=[play,...apps].filter(Boolean)
      const label=state?.ai?.ask?'Arvuti · '+ai.name+' ootab vastust':'Arvuti · '+(more.length?'töö või mäng':'programmeerimistöö')
      if(!more.length){w.prompt('E',label,()=>{release();gate(ui,toast,board)});return true}
      w.prompt('E',label,()=>{release();ui.choose('Industry62 arvuti','Tööpiletid või väike paus?',[['Programmeerimistöö',()=>gate(ui,toast,board)],...more])})
      return true
    },
  }
}
