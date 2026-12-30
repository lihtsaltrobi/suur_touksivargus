// B2272: the one way onto the game screen (docs/ui/hud.md). show(el,name) puts an element there under a name of screen-rules.js:
// it is seen only while it is not hidden, its wants() says yes, and it is among the four most important. over(el) is for what
// belongs to the world or to the thumbs: a frame round a target, a flash, the buttons of a room. Nothing else may be appended to
// the page (tests/screen-rules.test.mjs), and dev/hud-check.mjs counts what is really seen.
import {things,grant,fits,big,sizes} from './screen-rules.js'
import {onUi,testApi,G} from './game.js'
import {pad} from './rumble.js'
import {setting} from './settings-list.js'
import {strong} from './quality-rules.js'

// Rules that share a file with a panel are read in Node too (tests, server): there is no page.
const page=globalThis.document,list=[],out=[],body=page?.body,dialogs=page?.getElementsByTagName?.('dialog')||[],opts={modal:false}
// home: the id of the place it stands in (state, tasks, notes), or null when it is on the page already.
// as: the name of the moment, when one element is now this and now that.
export function show(el,name,{wants=null,home='',as=null}={}){
  const t=things[name];if(!t)throw Error('no such thing on the screen: '+name)
  el.dataset.hud=name
  if(home!==null)(home&&document.getElementById(home)||document.body).append(el)
  list.push({name,el,rank:t[0],family:t[1]||name,wants,as,want:false,on:false})
  return el
}
export const task=(el,name)=>show(el,name,{home:'tasks'})
export function over(el,parent=document.body){el.setAttribute?.('data-over','');parent.append(el);return el}
// Any open window, whoever made it.
const open={name:'window',el:null,rank:things.window[0],family:'window',wants:null,as:null,want:false,on:false}
list.push(open)
const NOTICE=things.notice
// Whether there is place for a message now, and whether somebody can be told of something of this name.
export const room=()=>fits(out,NOTICE[0],NOTICE[1])
export const shown=name=>{for(let i=0;i<out.length;i++)if(out[i].name===name)return true;return false}

let choice='auto';if(page)try{choice=localStorage.getItem('hudSize')||'auto'}catch{}
const xbox=strong('',globalThis.navigator?.userAgent||'')
setting({id:'hudSize',tab:'graafika',order:5,name:'Mänguekraani kirjad',help:'Suur on loetav ka diivanilt. Automaatne valib selle puldiga.',
  items:sizes,now:()=>choice,pick:v=>{choice=v;try{localStorage.setItem('hudSize',v)}catch{}},reset(){choice='auto';try{localStorage.removeItem('hudSize')}catch{}}})

const mark=(name,on)=>{if(body.classList.contains(name)!==on)body.classList.toggle(name,on)}
export function tick(){
  let any=false,modal=false
  for(let i=0;i<dialogs.length;i++)if(dialogs[i].open){any=true;if(dialogs[i].matches(':modal'))modal=true}
  open.want=any;opts.modal=modal
  for(let i=0;i<list.length;i++){
    const t=list[i];if(!t.el)continue
    if(!t.el.isConnected){list.splice(i--,1);continue}
    t.want=!t.el.hidden&&t.el.style.display!=='none'&&(!t.wants||!!t.wants())
    if(t.as){const n=t.as();if(n!==t.name){t.name=n;t.rank=things[n][0];t.family=things[n][1]||n;t.el.dataset.hud=n}}
  }
  grant(list,out,opts)
  let map=false,panel=false
  for(let i=0;i<list.length;i++){
    const t=list[i],on=out.includes(t)
    if(on){if(t.name==='map')map=true;if(t.family==='panel')panel=true}
    if(t.on!==on){t.on=on;t.el?.toggleAttribute('data-in',on)}
  }
  mark('no-map',!map);mark('has-panel',panel);mark('under-window',modal)
  mark('tv',big(choice,{pad:pad.on,xbox,touch:body.classList.contains('touch')}))
}
onUi(990,tick)
testApi({screen:{tick,room,get on(){return out.map(t=>t.name)},get asks(){return list.filter(t=>t.want).map(t=>t.name)},get names(){return [...new Set(list.map(t=>t.name))]},show,over}})
