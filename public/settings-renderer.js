// B2040: the line "Joonistaja" of the settings. What is drawn with, the reason why there is no choice, and the change itself
// come from renderer.js, renderer-rules.js and renderer-row.js choose(), which also takes away the waiting time after a failed
// start (B1674). The line always stays. A change loads the page again, so it waits for the button under the line.
import {setting,leaving} from './settings-list.js'
import {choice as line,action,actions,note} from './window-ui.js'
import {choice} from './renderer.js'
import {faultKey,faultLine,platformOf,rendererFor} from './renderer-rules.js'

const names={webgpu:'WebGPU',webgl:'WebGL'}
// Why WebGPU cannot be had here; '' when it can, null while the browser is still asked. An Xbox is not asked at all: its
// browser breaks down with WebGPU (renderer.js).
let why=null,asked=null
function ask(){
  return asked??=(async()=>{
    if(choice.use==='webgpu')return ''
    if(rendererFor(platformOf(location.search,navigator.userAgent))==='webgl')return 'Xboxi brauseris töötab mäng ainult WebGL-iga.'
    if(!navigator.gpu)return 'See brauser ei tunne WebGPU-d. Arvutis proovi uut Chrome’i või Edge’i.'
    const a=await navigator.gpu.requestAdapter({powerPreference:'high-performance'}).catch(()=>null)
    return a?'':'Brauser ei anna mängule praegu WebGPU-d. Kui see varem töötas, sulge brauser täiesti ja ava uuesti.'
  })()
}
const fault=()=>{try{return faultLine(JSON.parse(localStorage.getItem(faultKey)||'null'))}catch{return ''}}
setting({id:'renderer',tab:'graafika',order:20,kept:'Joonistaja jäi samaks.',lines(win){
  if(why===null)ask().then(t=>{why=t;if(win.body.contains(e))win.draw()})
  const go=actions();go.hidden=true
  const e=line('Joonistaja',Object.entries(names),choice.use,mode=>{
    go.hidden=mode===choice.use
    go.replaceChildren(action('Laadi mäng uuesti',async()=>{
      for(const fn of leaving)fn()
      ;(await import('./renderer-row.js')).choose(mode)
    },'go'))
  },{help:'Kui pilt on vigane või mäng hakib, proovi teist. Mäng laeb siis uuesti ja jätkab samast kohast.',off:why||''})
  e.dataset.setting='renderer'
  const said=fault(),last=said&&note(said);if(last)last.classList.add('win-pick')
  return [e,go,last]
}})
