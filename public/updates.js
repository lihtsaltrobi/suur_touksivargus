import {beforeReload} from './resume.js'
import {mayReload} from './protocol.js'
const build=document.body.dataset.build
const banner=document.getElementById('update')
let dismissed='',pending=false
async function check(){
  if(document.hidden||pending)return
  pending=true
  try{
    const response=await fetch('/healthz',{cache:'no-store',signal:AbortSignal.timeout(6000)})
    if(!response.ok)return
    const revision=(await response.text()).trim()
    if(!/^[a-f0-9]{40}$/.test(revision))return
    banner.dataset.revision=revision
    banner.hidden=revision===build||revision===dismissed
  }catch{
    // A disconnected tab should not mistake a network failure for an update.
  }finally{pending=false}
}
// Save the session first so the reloaded game continues from the same spot (resume.js).
document.getElementById('refresh').onclick=async()=>{await beforeReload();window.stop();location.reload()}
document.getElementById('later').onclick=()=>{dismissed=banner.dataset.revision;banner.hidden=true}
document.addEventListener('visibilitychange',check)
window.addEventListener('online',check)
window.addEventListener('touks-back',check) // B1374: back after a deploy, so the banner needn't wait 30 s
setInterval(check,30000)
// B1621: the server speaks a newer protocol than this tab's code (net.js). Save the spot and reload at once, before the
// old code can send anything wrong; resume.js puts the player back. One automatic reload per server version a minute,
// remembered for this tab: a page that comes back still old (or a browser without sessionStorage) asks the player.
const GUARD_KEY='protoReload'
let reloading=false
addEventListener('touks-outdated',async({detail})=>{
  if(reloading)return
  const to=Number.isSafeInteger(detail?.to)?detail.to:0,say=detail?.notice||(()=>{})
  let last=null,stored=false
  try{last=JSON.parse(sessionStorage.getItem(GUARD_KEY)||'null')}catch{}
  if(mayReload(last,to))try{
    const mark=JSON.stringify({to,at:Date.now()})
    sessionStorage.setItem(GUARD_KEY,mark)
    stored=sessionStorage.getItem(GUARD_KEY)===mark
  }catch{}
  if(!stored){
    say('Mäng uuenes · vajuta „Laadi uuesti“')
    banner.hidden=false
    return
  }
  reloading=true
  say('Mäng uuenes, laen uuesti…')
  await beforeReload()
  window.stop() // B2007: six slow map requests fill every connection to an HTTP/1.1 server, and the new page waited behind them
  location.reload()
})
