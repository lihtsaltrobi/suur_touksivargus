// B2457: the pages of „Mida proovida“ (tried.js): how much one has tried, three things near by, the groups; a group's things; one thing with
// its steps and the way there. Comes with the list when the page is first opened.
import {card,row,facts,button,actions,note,heading,list,limit,steps,picks,icon,el,keyed,redraw} from './phone-ui.js'
import {parts} from './almanac.js'
import {next} from './tried-rules.js'
import {done,here,placesOf} from './tried.js'
import {distanceText,straight} from './distance-rules.js'
import {pad} from './rumble.js'
import {w,touch,phoneApp} from './game.js'
import {toast} from './hud.js'

export function page(box,{things,groups}){
  let group='',thing=null,sig=''
  const byGroup=new Map(groups.map(([id])=>[id,things.filter(t=>t.group===id)])),nameOf=id=>groups.find(g=>g[0]===id)[1]
  // The nearest of its places: {q, d}; no place: d is Infinity.
  const near=t=>{const me=here();let q=null,d=Infinity;for(const o of placesOf(t)){const k=straight(me,o);if(k<d){q=o;d=k}}return {t,q,d}}
  const far=r=>r.q?distanceText(r.d):''
  const device=()=>pad.on?'pad':touch?.on?'touch':'keys'
  // To a thing, a group or the first page; the focus goes to what one came from, else to the first button.
  function go(to,g,from=''){
    thing=to;group=g;draw();phoneApp.refresh?.();if(!from)box.scrollTop=0
    ;(from&&box.querySelector('[data-key="'+from+'"]')||box.querySelector('button'))?.focus({preventScroll:!from})
  }
  const line=(r,had,withGroup)=>keyed(row({lead:groups.find(g=>g[0]===r.t.group)[2],title:r.t.title,sub:[far(r),withGroup?'':r.t.needs&&'vaja '+r.t.needs].filter(Boolean).join(' · ')||r.t.line,
    value:had.has(r.t.id)?el('span','ph-done',icon('check')):null,fn:()=>go(r.t,group)}),'thing:'+r.t.id)
  // The keys stand as caps, so the brackets the text has round them go.
  const capped=(s,mode)=>parts(s.replace(/\((\{[^}]+\})\)/g,'$1'),mode,device(),pad.xbox)
  function show(r){
    phoneApp.close(false)
    if(w.trip?.choose){w.trip.load?.();w.trip.choose({kind:'place',name:r.q.label||r.t.title,x:r.q.x,z:r.q.z})}else w.destination={x:r.q.x,z:r.q.z,label:r.t.title}
    toast(r.t.title+' · '+far(r));document.getElementById('mapButton').click()
  }
  const one=(r,had)=>[
    card(row({title:r.t.title,sub:r.t.line,value:had.has(r.t.id)?el('span','ph-done',icon('check')):null,cls:'whole'}),
      steps(...r.t.steps.map(s=>capped(s,r.t.mode))),
      (r.q||r.t.needs)&&facts(r.q&&['Kaugus',far(r)],r.q?.label&&['Koht',r.q.label],r.t.needs&&['Vaja',r.t.needs]),
      r.q&&actions(keyed(button('Näita kaardil',()=>show(r),'go','route'),'show:'+r.t.id)))]
  const some=(l,had)=>[list(...l.map(near).sort((a,b)=>had.has(a.t.id)-had.has(b.t.id)||a.d-b.d).map(r=>line(r,had)))]
  const all=had=>{
    const l=next(things.map(near),had)
    return [card(limit('Proovitud',things.filter(t=>had.has(t.id)).length,things.length)),
      l.length?heading('Proovi järgmiseks'):note('Kõik on proovitud. Linn on sinu.'),l.length&&list(...l.map(r=>line(r,had,true))),
      heading('Kõik, mida teha saab'),
      picks(groups.map(([id,name,i])=>({id,icon:i,name,sub:byGroup.get(id).filter(t=>had.has(t.id)).length+' / '+byGroup.get(id).length})),id=>go(null,id)),
      keyed(button('Tahan raha teenida',()=>phoneApp.use('jobs'),'','jobs'),'jobs')]
  }
  // soft: once a second while it is open, only when a distance or a tick has changed.
  function draw(soft){
    const had=done(),now=[group,thing?.id,had.size,device(),pad.xbox,...(thing?[thing]:group?byGroup.get(group):next(things.map(near),had).map(r=>r.t)).map(t=>t.id+far(near(t)))].join('|')
    if(soft&&now===sig)return
    sig=now
    redraw(box,...thing?one(near(thing),had):group?some(byGroup.get(group),had):all(had))
  }
  return {draw,home(){thing=null;group=sig=''},title:()=>thing?nameOf(thing.group):group?nameOf(group):'',
    back(){if(thing)go(null,group,'thing:'+thing.id);else if(group)go(null,'','pick:'+group);else return false;return true},
    at:()=>({group,thing:thing?.id||null})}
}
