// B2272: what a player really sees over the game now, counted from the page itself and not from what screen.js believes
// (docs/ui/hud.md). For dev/hud-check.mjs and dev/tour.mjs; the game itself never loads it.
import {MOST} from './screen-rules.js'
const seen=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&(()=>{const r=e.getBoundingClientRect();return r.width>=3&&r.height>=3&&r.right>1&&r.bottom>1&&r.left<innerWidth-1&&r.top<innerHeight-1})()
const says=e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||/^(svg|canvas|img|progress|input)$/i.test(e.tagName)
const box=e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom}}
const meet=(a,b,by=2)=>a.l<b.r-by&&b.l<a.r-by&&a.t<b.b-by&&b.t<a.b-by
const named=e=>'#'+(e.closest('[id]')?.id||e.className)+' „'+(e.textContent||'').replace(/\s+/g,' ').trim().slice(0,40)+'“'
// What is drawn over the whole picture and says nothing.
const under='#game,#vignette,#grade,#flare,script,style,noscript,dialog,[data-over],svg[height="0"]'
// For the tour, in its small window: only how much there is and whether each asked for its place.
export const full=()=>look().faults.filter(f=>/^(liiga palju|ei ole küsinud)/.test(f))
export function look({edge=0,least=12}={}){
  const body=document.body,touch=body.classList.contains('touch'),things=new Map(),strange=[],faults=[]
  const buttons=[...document.querySelectorAll('#pad button'),...touch?[document.getElementById('menuButton')]:[]].filter(e=>e&&seen(e))
  for(const e of body.querySelectorAll('*')){
    if(!says(e)||e.closest(under)||touch&&e.closest('#menuButton')||!seen(e))continue
    const top=e.closest('[data-hud]')
    if(!top){strange.push(named(e));continue}
    if(!things.has(top))things.set(top,{name:top.dataset.hud,what:named(top),box:null,small:99})
    const t=things.get(top),b=box(e),s=/^(svg|canvas|img|progress)$/i.test(e.tagName)?99:parseFloat(getComputedStyle(e).fontSize)*(e.currentCSSZoom||1)
    t.box=t.box?{l:Math.min(t.box.l,b.l),t:Math.min(t.box.t,b.t),r:Math.max(t.box.r,b.r),b:Math.max(t.box.b,b.b)}:b;if(s<t.small)t.small=s
  }
  const open=[...document.querySelectorAll('dialog[open]')],modal=open.some(d=>d.matches(':modal')),list=[...things.values()]
  const names=list.map(t=>t.name);if(open.length)names.push('window')
  if(names.length>MOST)faults.push('liiga palju: '+names.length+' asja, piir on '+MOST+': '+list.map(t=>t.what).join(', '))
  for(const s of strange)faults.push('ei ole küsinud kohta (screen.js show): '+s)
  // Under a window that stops the game nothing is played.
  if(!modal){
    for(let i=0;i<list.length;i++){
      const a=list[i]
      for(let j=i+1;j<list.length;j++)if(meet(a.box,list[j].box))faults.push('kattuvad: '+a.what+' ja '+list[j].what)
      for(const b of buttons)if(!things.has(b.closest('[data-hud]'))&&meet(a.box,box(b)))faults.push('kattuvad: '+a.what+' ja nupp '+named(b))
      const x=innerWidth*edge-(edge?3:1),y=innerHeight*edge-(edge?3:1)
      if(a.name!=='window'&&(a.box.l<x||a.box.t<y||a.box.r>innerWidth-x||a.box.b>innerHeight-y))faults.push('üle ääre: '+a.what+' '+Object.values(a.box).map(Math.round))
      if(a.small<least-.05)faults.push('liiga väike kiri: '+a.what+' '+a.small.toFixed(1)+' px, vähim '+least)
    }
    for(let i=0;i<buttons.length;i++){
      const a=box(buttons[i]);if(a.r-a.l<43.5||a.b-a.t<43.5)faults.push('liiga väike nupp: '+named(buttons[i])+' '+Math.round(a.r-a.l)+'×'+Math.round(a.b-a.t))
      if(a.l<0||a.t<0||a.r>innerWidth||a.b>innerHeight)faults.push('nupp üle ääre: '+named(buttons[i]))
      for(let j=i+1;j<buttons.length;j++)if(meet(a,box(buttons[j]),buttons[i].closest('.cluster')&&buttons[j].closest('.cluster')?9:2))faults.push('nupud kattuvad: '+named(buttons[i])+' ja '+named(buttons[j]))
    }
    // The figure or the car stands in the middle: no button there.
    const act=buttons.find(b=>b.matches('.act')),mid={l:innerWidth*.36,r:innerWidth*.62,t:innerHeight*.3,b:innerHeight*.9}
    if(act&&meet(box(act),mid))faults.push('tegevusnupp on tegelase ees: '+named(act))
  }
  return {n:names.length,names,what:list.map(t=>t.what),buttons:buttons.map(b=>b.textContent.trim()||b.id),faults}
}
