// B2160: the window of a railway station: its next trains, and the tickets that take you to another station at once. There
// are 120 of them (B2161), so the towns are one tab and all of them another: a search, and the lines as a row of words, the
// nearest first. Opened by rides.js travel(), which also moves the player.
import {windowFrame,heading,note,entry,action,actions,search,words} from './window-ui.js'
import {el} from './phone-ui.js'
import {stops,second} from './rail-stops.js'
import {trainsFrom,journey,platformAt,directions,places,callsText} from './station-rules.js'
import {fare,between} from './train-fare-rules.js'
import {cityTime,citySpan as span} from './clock.js'

const every=15000 // ms between two looks at the clock
let open=null
// Where one goes to for a train: how it lies from where one stands, at a halt with a platform by each track.
export function side(from,r,i){
  const list=[...stops,...second].filter(s=>s.label===from.label);if(list.length<2)return ''
  return platformAt(list,r,i).name===from.name?'siit perroonilt':'teiselt perroonilt'
}
// from: the stop one stands at. now(): server seconds, lead(): how many of them this page's trains run ahead of the clock on the screen. routes: the network's. travel(stop): the ticket. go(r,i): to the
// platform, beside the doors of line r at its stop i. wait(): the wait for the next train skipped.
// standing: a train that stands here now, {r,i}, or null.
export function stationWindow(from,{now,lead,routes,travel,go,standing,wait}){
  open?.win.shut()
  let line='',typed=''
  // The way by real trains is looked for when the line gets the focus: a page has up to thirty of them.
  const wayText=label=>{
    const way=journey(routes,from.label,label,now())
    return !way?'Päris rongiga tuleb mitu korda ümber istuda.':'Päris rongiga: '+way.map((q,n)=>q.r.ref+(n?' jaamast '+q.r.names[q.i]:'')+' kell '+cityTime(q.leaves-lead())).join(', siis ')+', kohal kell '+cityTime(way.at(-1).comes-lead())+'.'
  }
  const ticket=dest=>{
    const e=entry(dest.label,'€'+fare(between(from,dest)),()=>{d.win.shut();travel(dest)})
    e.addEventListener('focusin',()=>{e.dataset.help=wayText(dest.label)})
    return e
  }
  // What was found, made anew while one types: the field stays as it is.
  const found=el('div','')
  const again=()=>{
    const list=places(stops,routes,from,{line,typed})
    found.replaceChildren(...list.length?list.map(ticket):[note('Sellist jaama ei ole. Proovi nime algust või vali liin.')])
  }
  const near=()=>{
    const t=now(),list=trainsFrom(routes,from.label,t),here=standing()
    return [here&&actions(action('Mine rongile · '+here.r.ref+' → '+here.r.to,()=>{d.win.shut();go(here.r,here.i)},'go')),
      // B2161: at once to the moment the next one stands here (rail-wait.js).
      !here&&list.length>0&&actions(action('Oota rongini · '+list[0].r.ref+' → '+list[0].r.to,()=>{d.win.shut();wait()},'go')),
      heading('Järgmised rongid'),
      ...list.map(q=>{
        const where=side(from,q.r,q.i)
        return entry(q.r.ref+' → '+q.r.to,(q.at<=t?'uksed lahti':span(q.at-t))+' · '+cityTime(q.leaves-lead()),()=>{d.win.shut();go(q.r,q.i,q)},{help:(where?'Väljub '+where+'. ':'')+callsText(q.calls)})
      }),
      note(list.length?'Rongi rida viib õigele perroonile. Kohe kohale saad piletiga teistelt lehtedelt.':'Siit ei lähe praegu ühtegi rongi. Kohe kohale saad piletiga teistelt lehtedelt.')]
  }
  const d=windowFrame({id:'jaam',title:from.label,tabs:[['rongid','Rongid'],['linnad','Linnad'],['koik','Kõik jaamad']],
    draw:tab=>{
      if(tab==='rongid')return near()
      if(tab==='linnad')return [note('Pilet viib kohe kohale. Hind on 2. klassi oma.'),...stops.filter(s=>!s.halt&&s.label!==from.label).map(ticket)]
      again()
      return [search('Otsi jaama või peatust',typed,v=>{typed=v;if(line){line='';d.win.body.querySelectorAll('.win-words button').forEach((b,i)=>b.setAttribute('aria-pressed',String(!i)))}again()}), // all of them are searched
        words([['','Lähimad'],...directions.map(([name])=>[name,name])],line,v=>{line=v;typed='';const i=d.win.body.querySelector('.win-search');if(i)i.value='';again();d.win.body.scrollTop=0}),found]
    },
    onShut(){clearInterval(clock);open=null;d.remove()}})
  const clock=setInterval(()=>{if(d.win.at==='rongid')d.win.draw()},every)
  open=d;d.win.open()
  return d
}
