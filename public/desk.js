import {spot} from './venues.js'
import {deed} from './game.js'
import {upstairs} from './office-rules.js'
import {tickets,check,passed,submit,known,desks} from './desk-rules.js'

// B867: the panel at the office computers. Tickets and rules are in desk-rules.js.
const chairs=desks.map(spot)
const el=(tag,text,parent,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;parent?.append(e);return e}

// host: w, toast, stats, ui, sound, release() frees the mouse, gate(ui,toast,go) runs go only for an employee (B1479),
// play: [label, run] for the game on the same computer (B1492), open to anyone.
export function desk({w,toast,stats,ui,sound,release,gate=(ui,toast,go)=>go(),play}){
  const {p}=w,key=()=>'toolaud:'+(p.name||'')
  let done=[],owner
  // Finished tickets are remembered in this browser for each player name.
  function load(){if(owner===key())return;owner=key();try{done=known(JSON.parse(localStorage.getItem(owner)||'[]'))}catch{done=[]}}
  function board(){
    load()
    ui.choose('Industry62 · tööpiletid',done.length===tickets.length?'Kõik piletid on tehtud. Neid saab uuesti lahendada, aga tasu teist korda ei saa.':'Vali pilet. Tasu saad iga pileti eest ühe korra.',
      tickets.map(t=>[(done.includes(t.id)?'✓ ':'')+t.id+' · '+t.title+(done.includes(t.id)?'':' · €'+t.pay),()=>open(t)]))
  }
  function open(t){
    const body=el('div',null,null,'ticket'),many=!!t.findings
    el('p',t.story,body)
    const code=el('pre',many?t.log:'',body),form=el('fieldset',null,body)
    el('legend',many?'Mida logi näitab?':'Vali õige rida',form)
    const rows=many?t.findings:t.options,inputs=rows.map(([text],i)=>{
      const label=el('label',null,form),input=el('input',null,label)
      input.type=many?'checkbox':'radio';input.name='vastus';input.value=i;input.checked=!many&&i===0
      el(many?'span':'code',text,label);return input
    })
    const choice=()=>{const list=inputs.flatMap((e,i)=>e.checked?[i]:[]);return many?list:list[0]}
    const run=el('button',many?'Kontrolli analüüsi':'Käivita testid',body),results=el('ul',null,body)
    results.setAttribute('aria-live','polite')
    let ready=false,tries=0
    const handIn=()=>{
      const again=done.includes(t.id),pay=submit(t,choice(),done,stats)
      if(pay){deed('desk');try{localStorage.setItem(owner,JSON.stringify(done))}catch{}sound.ping()}
      toast(pay?t.id+' valmis · +€'+pay:again?t.id+' on juba tasustatud':t.id+' ei läbinud kontrolli')
      board()
    }
    const buttons=ui.choose(t.id+' · '+t.title,body,[['Anna üle',handIn,true],['Tagasi',board]])
    // A changed answer has to be tested again before it can be handed in.
    const changed=()=>{if(!many)code.textContent=t.code(t.options[choice()][0]);ready=false;buttons[0].disabled=true;results.replaceChildren();run.textContent=many?'Kontrolli analüüsi':tries?'Korda teste':'Käivita testid'}
    for(const e of inputs)e.onchange=changed
    changed()
    run.onclick=()=>{
      const list=check(t,choice());tries++
      results.replaceChildren();for(const r of list)el('li',(r.ok?'✓ ':'✗ ')+r.text,results,r.ok?'ok':'bad')
      if(!list.length)el('li','Märgi vähemalt üks järeldus',results,'bad')
      ready=passed(list);buttons[0].disabled=!ready;run.textContent=many?'Kontrolli uuesti':'Korda teste'
      ready?sound.ping():sound.blip()
    }
  }
  return {
    get done(){load();return done},
    prompt(){
      if(w.game||p.ride||p.carry||!upstairs(p.y)||!chairs.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<1.1))return false
      if(!play){w.prompt('E','Arvuti · programmeerimistöö',()=>{release();gate(ui,toast,board)});return true}
      w.prompt('E','Arvuti · töö või mäng',()=>{release();ui.choose('Industry62 arvuti','Tööpiletid või väike paus?',[['Programmeerimistöö',()=>gate(ui,toast,board)],play])})
      return true
    },
  }
}
