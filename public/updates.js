import {beforeReload} from './resume.js'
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
document.getElementById('refresh').onclick=async()=>{await beforeReload();location.reload()}
document.getElementById('later').onclick=()=>{dismissed=banner.dataset.revision;banner.hidden=true}
document.addEventListener('visibilitychange',check)
window.addEventListener('online',check)
window.addEventListener('touks-back',check) // B1374: back after a deploy, so the banner needn't wait 30 s
setInterval(check,30000)