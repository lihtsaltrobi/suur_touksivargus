// B2160: the window of a railway station: its next trains, and the tickets that take you to another station at once. There
// are over fifty of them, so the towns are one tab and each commuter line, in the order its train calls, another. Opened by
// rides.js travel(), which also moves the player.
import {windowFrame,heading,note,entry,action,actions} from './window-ui.js'
import {stops,second} from './rail-stops.js'
import {trainsFrom,journey,trains,platformAt} from './station-rules.js'
import {fare,between} from './train-fare-rules.js'
import {cityTime,citySpan as span} from './clock.js'

// The lines that have a tab, by a train of theirs: its number and where it ends.
const own=[['T5','Turba','Turba suund'],['L1','Aegviidu','Aegviidu suund'],['T3','Viljandi','Viljandi suund']]
const every=15000 // ms between two looks at the clock
let open=null
// Where one goes to for a train: how it lies from where one stands, at a halt with a platform by each track.
export function side(from,r,i){
  const list=[...stops,...second].filter(s=>s.label===from.label);if(list.length<2)return ''
  return platformAt(list,r,i).name===from.name?'siit perroonilt':'teiselt perroonilt'
}
// from: the stop one stands at. now(): server seconds. routes: the network's. travel(stop): the ticket. go(r,i): to the
// platform, beside the doors of line r at its stop i. standing: a train that stands here now, {r,i}, or null.
export function stationWindow(from,{now,routes,travel,go,standing}){
  open?.win.shut()
  const lines=own.map(([ref,to,name])=>[ref,trains(routes).find(r=>r.ref===ref&&r.to===to),name]).filter(q=>q[1])
  const ticket=label=>{
    const dest=stops.find(s=>s.label===label),way=journey(routes,from.label,label,now())
    const help=!way?'':'Päris rongiga: '+way.map((q,n)=>q.r.ref+(n?' jaamast '+q.r.names[q.i]:'')+' kell '+cityTime(q.leaves)).join(', siis ')+', kohal kell '+cityTime(way.at(-1).comes)+'.'
    return entry(label,'€'+fare(between(from,dest)),()=>{d.win.shut();travel(dest)},{help})
  }
  const near=()=>{
    const t=now(),list=trainsFrom(routes,from.label,t),here=standing()
    return [here&&actions(action('Mine rongile · '+here.r.ref+' → '+here.r.to,()=>{d.win.shut();go(here.r,here.i)},'go')),
      heading('Järgmised rongid'),
      ...list.map(q=>{
        const where=side(from,q.r,q.i)
        return entry(q.r.ref+' → '+q.r.to,(q.at<=t?'uksed lahti':span(q.at-t))+' · '+cityTime(q.leaves),()=>{d.win.shut();go(q.r,q.i,q)},{help:(where?'Väljub '+where+'. ':'')+'Peatub: '+q.calls.join(', ')})
      }),
      note(list.length?'Rongi rida viib õigele perroonile. Kohe kohale saad piletiga teistelt lehtedelt.':'Siit ei lähe praegu ühtegi rongi. Kohe kohale saad piletiga teistelt lehtedelt.')]
  }
  const d=windowFrame({id:'jaam',title:from.label,tabs:[['rongid','Rongid'],['linnad','Linnad'],...lines.map(([ref,,name])=>[ref,name])],
    draw:tab=>{
      if(tab==='rongid')return near()
      const r=lines.find(q=>q[0]===tab)?.[1],list=r?r.names:stops.filter(s=>!s.halt||!lines.length).map(s=>s.label)
      return [note('Pilet viib kohe kohale. Hind on 2. klassi oma.'),...list.filter(name=>name!==from.label).map(ticket)]
    },
    onShut(){clearInterval(clock);open=null;d.remove()}})
  const clock=setInterval(()=>{if(d.win.at==='rongid')d.win.draw()},every)
  open=d;d.win.open()
  return d
}
